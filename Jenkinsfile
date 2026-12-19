pipeline {
    agent any

    options {
        disableConcurrentBuilds()
        timestamps()
    }

    environment {
        TAG = "${env.BUILD_NUMBER}"
    }

    stages {
        stage('CI/CD') {
            when { not { changelog '.*\\[skip ci\\].*' } }
            stages {
                stage('Test backend') {
                    steps {
                        sh '''
                            docker build --target test -t immo-atlas-backend:test-$TAG backend
                            docker run --rm -e APP_KEY="base64:$(openssl rand -base64 32)" immo-atlas-backend:test-$TAG php artisan test
                        '''
                    }
                }

                stage('Build images') {
                    steps {
                        sh '''
                            docker build --target production -t immo-atlas-backend:$TAG backend
                            docker build -t immo-atlas-frontend:$TAG frontend
                        '''
                    }
                }

                stage('Push images') {
                    steps {
                        withCredentials([usernamePassword(credentialsId: 'dockerhub', usernameVariable: 'DH_USER', passwordVariable: 'DH_TOKEN')]) {
                            sh '''
                                echo "$DH_TOKEN" | docker login -u "$DH_USER" --password-stdin
                                for app in backend frontend; do
                                    docker tag immo-atlas-$app:$TAG $DH_USER/immo-atlas-$app:$TAG
                                    docker push $DH_USER/immo-atlas-$app:$TAG
                                done
                            '''
                        }
                    }
                }

                stage('Update manifests') {
                    steps {
                        withCredentials([
                            usernamePassword(credentialsId: 'dockerhub', usernameVariable: 'DH_USER', passwordVariable: 'DH_TOKEN'),
                            usernamePassword(credentialsId: 'github', usernameVariable: 'GH_USER', passwordVariable: 'GH_TOKEN')
                        ]) {
                            sh '''
                                sed -i -E "s#newName: .*/(immo-atlas-(backend|frontend))#newName: $DH_USER/\\1#; s#newTag: .*#newTag: \\"$TAG\\"#" k8s/kustomization.yaml
                                git config user.name jenkins
                                git config user.email jenkins@localhost
                                git add k8s/kustomization.yaml
                                git commit -m "deploy: images $TAG [skip ci]"
                                git push "https://$GH_USER:$GH_TOKEN@${GIT_URL#https://}" HEAD:main
                            '''
                        }
                    }
                }
            }
        }
    }

    post {
        always {
            sh 'docker logout || true'
            sh 'docker image rm immo-atlas-backend:test-$TAG || true'
        }
    }
}
