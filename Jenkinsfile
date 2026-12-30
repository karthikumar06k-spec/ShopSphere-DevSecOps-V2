
pipeline {

    agent any

    options {
        timestamps()
        timeout(time: 30, unit: 'MINUTES')
    }

    stages {

        stage('Install Dependencies') {
            steps {
                sh '''
                    set -eu
                    npm ci
                '''
            }
        }

        stage('Unit Tests') {
            steps {
                sh '''
                    set -eu
                    npm test
                '''
            }
        }

        stage('SonarQube Code Analysis') {
            steps {
                script {
                    def scannerHome = tool 'SonarScanner-V2'

                    withSonarQubeEnv('SonarQube-V2') {
                        sh """
                            ${scannerHome}/bin/sonar-scanner
                        """
                    }
                }
            }
        }

        stage('SonarQube Quality Gate') {
            steps {
                timeout(time: 5, unit: 'MINUTES') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        stage('Trivy Filesystem Security Scan') {
            steps {
                sh '''
                    set -eu

                    trivy fs \
                        --scanners vuln,misconfig,secret \
                        --severity HIGH,CRITICAL \
                        --ignore-unfixed \
                        --exit-code 1 \
                        .
                '''
            }
        }

        stage('Frontend Build') {
            steps {
                sh '''
                    set -eu
                    npm run build --workspace=frontend
                '''
            }
        }

        stage('Docker Build') {
            steps {
                sh '''
                    set -eu

                    docker build -f frontend/Dockerfile \
                        -t shopsphere-frontend:${BUILD_NUMBER} .

                    docker build -f api-gateway/Dockerfile \
                        -t shopsphere-gateway:${BUILD_NUMBER} .

                    docker build -f product-service/Dockerfile \
                        -t shopsphere-product:${BUILD_NUMBER} .

                    docker build -f order-service/Dockerfile \
                        -t shopsphere-order:${BUILD_NUMBER} .

                    docker images | grep shopsphere
                '''
            }
        }

        stage('Trivy Docker Image Security Scan') {
            steps {
                sh '''
                    set +e

                    scan_status=0

                    for image in \
                        shopsphere-frontend:${BUILD_NUMBER} \
                        shopsphere-gateway:${BUILD_NUMBER} \
                        shopsphere-product:${BUILD_NUMBER} \
                        shopsphere-order:${BUILD_NUMBER}
                    do
                        echo "========================================"
                        echo "Scanning image: $image"
                        echo "========================================"

                        trivy image \
                            --severity HIGH,CRITICAL \
                            --ignore-unfixed \
                            --exit-code 1 \
                            "$image"

                        result=$?

                        if [ "$result" -ne 0 ]; then
                            echo "FAILED: Security scan for $image"
                            scan_status=1
                        else
                            echo "PASSED: Security scan for $image"
                        fi
                    done

                    exit "$scan_status"
                '''
            }


        }




        stage('Amazon ECR Push') {
            steps {
                sh '''
                    set -eu

                    echo "Authenticating with Amazon ECR..."

                    aws ecr get-login-password \
                        --region ap-south-1 | \
                    docker login \
                        --username AWS \
                        --password-stdin \
                        791925957182.dkr.ecr.ap-south-1.amazonaws.com

                    echo "Tagging Docker images for ECR..."

                    docker tag shopsphere-frontend:${BUILD_NUMBER} \
                        791925957182.dkr.ecr.ap-south-1.amazonaws.com/shopsphere-v2-frontend:${BUILD_NUMBER}

                    docker tag shopsphere-gateway:${BUILD_NUMBER} \
                        791925957182.dkr.ecr.ap-south-1.amazonaws.com/shopsphere-v2-gateway:${BUILD_NUMBER}

                    docker tag shopsphere-product:${BUILD_NUMBER} \
                        791925957182.dkr.ecr.ap-south-1.amazonaws.com/shopsphere-v2-product:${BUILD_NUMBER}

                    docker tag shopsphere-order:${BUILD_NUMBER} \
                        791925957182.dkr.ecr.ap-south-1.amazonaws.com/shopsphere-v2-order:${BUILD_NUMBER}

                    echo "Pushing images to Amazon ECR..."

                    docker push 791925957182.dkr.ecr.ap-south-1.amazonaws.com/shopsphere-v2-frontend:${BUILD_NUMBER}

                    docker push 791925957182.dkr.ecr.ap-south-1.amazonaws.com/shopsphere-v2-gateway:${BUILD_NUMBER}

                    docker push 791925957182.dkr.ecr.ap-south-1.amazonaws.com/shopsphere-v2-product:${BUILD_NUMBER}

                    docker push 791925957182.dkr.ecr.ap-south-1.amazonaws.com/shopsphere-v2-order:${BUILD_NUMBER}

                    echo "All four images pushed successfully to ECR."
                '''
            }
        }

        stage('Kubernetes Connectivity Test') {
            steps {
                withCredentials([string(credentialsId: 'kubernetes-token-v2', variable: 'K8S_TOKEN')]) {
                    sh '''
                        set +x
                        set -eu

                        KUBECONFIG_FILE="$(mktemp)"
                        trap 'rm -f "$KUBECONFIG_FILE"' EXIT

                        cp /var/lib/jenkins/kubeconfig-template "$KUBECONFIG_FILE"
                        chmod 600 "$KUBECONFIG_FILE"

                        kubectl config set-credentials jenkins-deployer \
                            --token="$K8S_TOKEN" \
                            --kubeconfig="$KUBECONFIG_FILE" >/dev/null

                        export KUBECONFIG="$KUBECONFIG_FILE"

                        echo "Checking Kubernetes API authentication..."
                        kubectl auth can-i get deployments -n shopsphere

                        echo "Checking ECR secret permissions..."
                        kubectl auth can-i patch secrets/ecr-registry -n shopsphere

                        echo "Checking ShopSphere namespace..."
                        kubectl get deployments -n shopsphere
                    '''
                }
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                withCredentials([string(credentialsId: 'kubernetes-token-v2', variable: 'K8S_TOKEN')]) {
                    sh '''
                        set +x
                        set -eu
                        umask 077

                        KUBECONFIG_FILE="$(mktemp)"
                        ECR_SECRET_FILE="$(mktemp)"
                        APP_MANIFEST="$(mktemp)"
                        trap 'rm -f "$KUBECONFIG_FILE" "$ECR_SECRET_FILE" "$APP_MANIFEST"' EXIT

                        cp /var/lib/jenkins/kubeconfig-template "$KUBECONFIG_FILE"
                        chmod 600 "$KUBECONFIG_FILE"

                        kubectl config set-credentials jenkins-deployer \
                            --token="$K8S_TOKEN" \
                            --kubeconfig="$KUBECONFIG_FILE" >/dev/null

                        export KUBECONFIG="$KUBECONFIG_FILE"

                        echo "Refreshing ECR image pull secret..."
                        ECR_PASSWORD="$(aws ecr get-login-password --region ap-south-1)"

                        kubectl create secret docker-registry ecr-registry \
                            --docker-server=791925957182.dkr.ecr.ap-south-1.amazonaws.com \
                            --docker-username=AWS \
                            --docker-password="$ECR_PASSWORD" \
                            --namespace=shopsphere \
                            --dry-run=client -o yaml > "$ECR_SECRET_FILE"

                        unset ECR_PASSWORD
                        kubectl apply -f "$ECR_SECRET_FILE"

                        echo "Preparing application manifests..."
                        sed "s/IMAGE_TAG/${BUILD_NUMBER}/g" k8s/applications.yaml > "$APP_MANIFEST"

                        if grep -q 'IMAGE_TAG' "$APP_MANIFEST"; then
                            echo "ERROR: Image tag placeholder remains."
                            exit 1
                        fi

                        echo "Deploying applications..."
                        kubectl apply -f "$APP_MANIFEST"

                        echo "Synchronizing HTTPS certificate..."
                        sudo --preserve-env=K8S_TOKEN /usr/local/sbin/shopsphere-sync-tls
                        echo "Applying Traefik Ingress..."
                        kubectl apply -f k8s/40-ingress.yaml

                        echo "Checking application rollouts..."
                        kubectl rollout status deployment/frontend -n shopsphere --timeout=180s
                        kubectl rollout status deployment/api-gateway -n shopsphere --timeout=180s
                        kubectl rollout status deployment/product-service -n shopsphere --timeout=180s
                        kubectl rollout status deployment/order-service -n shopsphere --timeout=180s

                        echo "ShopSphere deployment completed."
                        kubectl get deployments,services,ingress -n shopsphere
                    '''
                }
            }
        }

    }
    post {

        success {
            echo 'ShopSphere CI build completed successfully.'
        }

        failure {
            echo 'ShopSphere CI build failed. Check the stage logs.'
        }

        always {
            echo 'ShopSphere pipeline execution finished.'
        }

    }
}

