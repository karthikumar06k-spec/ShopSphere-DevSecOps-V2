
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
    }



        stage('Trivy Docker Image Security Scan') {
            steps {
                sh '''
                    set -eu

                    trivy image \
                        --severity HIGH,CRITICAL \
                        --ignore-unfixed \
                        --exit-code 1 \
                        shopsphere-frontend:${BUILD_NUMBER}

                    trivy image \
                        --severity HIGH,CRITICAL \
                        --ignore-unfixed \
                        --exit-code 1 \
                        shopsphere-gateway:${BUILD_NUMBER}

                    trivy image \
                        --severity HIGH,CRITICAL \
                        --ignore-unfixed \
                        --exit-code 1 \
                        shopsphere-product:${BUILD_NUMBER}

                    trivy image \
                        --severity HIGH,CRITICAL \
                        --ignore-unfixed \
                        --exit-code 1 \
                        shopsphere-order:${BUILD_NUMBER}
                '''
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

