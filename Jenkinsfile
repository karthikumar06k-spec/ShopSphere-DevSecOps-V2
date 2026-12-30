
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

