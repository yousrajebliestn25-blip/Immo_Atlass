pipeline {
  agent any
  environment {
    PATH = "D:/Xampp/php;${env.PATH}"
  }
  stages {
    stage('Laravel') {
      steps {
        dir('backend') {
          bat 'composer install --no-interaction'
          bat 'if not exist .env copy .env.example .env'
          bat 'php artisan key:generate'
          bat 'php artisan test'
        }
      }
    }
    stage('React') {
      steps {
        dir('frontend') {
          bat 'npm ci'
          bat 'npm run build'
        }
      }
    }
  }
}