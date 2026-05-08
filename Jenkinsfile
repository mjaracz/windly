pipeline {
  agent any

  tools {
    nodejs 'node-22'
  }

  stages {
    stage('Install') {
      steps {
        sh 'corepack enable'
        sh 'pnpm install --frozen-lockfile=false'
      }
    }

    stage('Quality Gates') {
      steps {
        sh 'pnpm lint'
        sh 'pnpm typecheck'
        sh 'pnpm test:e2e'
      }
    }

    stage('Build') {
      steps {
        sh 'pnpm build'
      }
    }

    stage('Docker Image') {
      when {
        branch 'main'
      }
      steps {
        sh 'docker build -t productiv-windsurfing-platform:${BUILD_NUMBER} .'
      }
    }
  }
}
