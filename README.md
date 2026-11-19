# Library Management System - Full Stack K8S Application

## Architecture

Application de gestion de bibliothèque basée sur une architecture microservices déployée sur un cluster K3S.

### Components:
- **Frontend**: React.js application (Interface utilisateur)
- **User Service**: Authentification et gestion des utilisateurs (MongoDB)
- **Book Service**: Gestion des livres et du catalogue (PostgreSQL)
- **Loan Service**: Gestion des emprunts et retours (PostgreSQL)

### Databases:
- **PostgreSQL**: Base de données SQL pour les livres et les emprunts
- **MongoDB**: Base de données NoSQL pour les utilisateurs et les avis

### Technologies:
- Frontend: React, Axios, React Router
- Backend: Node.js, Express
- Databases: PostgreSQL, MongoDB
- Containerization: Docker
- Orchestration: Kubernetes (K3S)

## Project Structure

```
library-management-k8s/
├── frontend/                 # React frontend application
├── user-service/            # User authentication microservice (MongoDB)
├── book-service/            # Book management microservice (PostgreSQL)
├── loan-service/            # Loan management microservice (PostgreSQL)
├── k8s/                     # Kubernetes manifests
│   ├── namespace.yaml
│   ├── secrets/
│   ├── configmaps/
│   ├── postgres/
│   ├── mongodb/
│   ├── services/
│   └── ingress/
└── docker-compose.yml       # Local development setup
```

## Features

### User Service (MongoDB)
- Inscription et authentification des utilisateurs
- Gestion des profils utilisateurs
- JWT token authentication
- Rôles: Admin, Librarian, Member

### Book Service (PostgreSQL)
- CRUD des livres
- Recherche et filtrage de livres
- Gestion des catégories
- Gestion du stock
- Avis et notes des livres

### Loan Service (PostgreSQL)
- Emprunter des livres
- Retourner des livres
- Historique des emprunts
- Calcul des amendes pour retard
- Prolongation d'emprunt

## Prerequisites

- Docker et Docker Compose
- K3S cluster installé (ou accès à 3 VMs)
- kubectl configuré

## Installation Locale (Développement)

```bash
# Cloner le projet
git clone <repository-url>
cd library-management-k8s

# Lancer tous les services avec Docker Compose
docker-compose up -d

# Accéder à l'application
# Frontend: http://localhost:3000
# User Service: http://localhost:3001
# Book Service: http://localhost:3002
# Loan Service: http://localhost:3003
```

## Déploiement sur K3S

### 1. Construire les images Docker

```bash
# User Service
cd user-service
docker build -t library-user-service:1.0 .

# Book Service
cd ../book-service
docker build -t library-book-service:1.0 .

# Loan Service
cd ../loan-service
docker build -t library-loan-service:1.0 .

# Frontend
cd ../frontend
docker build -t library-frontend:1.0 .
```

### 2. Pousser les images vers un registry (optionnel)

```bash
# Si vous utilisez Docker Hub
docker tag library-user-service:1.0 <your-dockerhub>/library-user-service:1.0
docker push <your-dockerhub>/library-user-service:1.0
# Répéter pour les autres services
```

### 3. Déployer sur K3S

```bash
# Créer le namespace
kubectl apply -f k8s/namespace.yaml

# Déployer les secrets et configmaps
kubectl apply -f k8s/secrets/
kubectl apply -f k8s/configmaps/

# Déployer les bases de données
kubectl apply -f k8s/postgres/
kubectl apply -f k8s/mongodb/

# Attendre que les bases de données soient prêtes
kubectl wait --for=condition=ready pod -l app=postgres -n library --timeout=300s
kubectl wait --for=condition=ready pod -l app=mongodb -n library --timeout=300s

# Déployer les microservices
kubectl apply -f k8s/services/

# Déployer l'ingress
kubectl apply -f k8s/ingress/
```

### 4. Vérifier le déploiement

```bash
# Vérifier tous les pods
kubectl get pods -n library

# Vérifier les services
kubectl get svc -n library

# Vérifier l'ingress
kubectl get ingress -n library
```

## Accès à l'Application

Après le déploiement sur K3S:

- **Frontend**: http://<k3s-node-ip>:30080
- **User Service**: http://<k3s-node-ip>:30001
- **Book Service**: http://<k3s-node-ip>:30002
- **Loan Service**: http://<k3s-node-ip>:30003

## Configuration des VMs K3S

Si vous utilisez 3 VMs:

### VM1 (Master Node)
```bash
curl -sfL https://get.k3s.io | sh -
# Récupérer le token
sudo cat /var/lib/rancher/k3s/server/node-token
```

### VM2 & VM3 (Worker Nodes)
```bash
curl -sfL https://get.k3s.io | K3S_URL=https://<master-ip>:6443 K3S_TOKEN=<node-token> sh -
```

## Kubernetes Best Practices Appliquées

1. **Namespaces**: Isolation des ressources
2. **Resource Limits**: CPU et mémoire limités
3. **Liveness & Readiness Probes**: Health checks
4. **ConfigMaps & Secrets**: Configuration externalisée
5. **Persistent Volumes**: Persistance des données
6. **Services**: LoadBalancer et NodePort
7. **Labels & Selectors**: Organisation des ressources
8. **Rolling Updates**: Déploiement sans interruption
9. **Security Context**: Utilisateurs non-root
10. **Network Policies**: Sécurité réseau (optionnel)

## Tests

### Tester les APIs

```bash
# Register user
curl -X POST http://localhost:3001/api/users/register \
  -H "Content-Type: application/json" \
  -d '{"username":"john","email":"john@example.com","password":"password123","role":"member"}'

# Login
curl -X POST http://localhost:3001/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"password123"}'

# Add book (requires admin token)
curl -X POST http://localhost:3002/api/books \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"title":"1984","author":"George Orwell","isbn":"978-0451524935","category":"Fiction","quantity":5}'

# Borrow book
curl -X POST http://localhost:3003/api/loans \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"userId":"<user-id>","bookId":1}'
```

## Monitoring

```bash
# Logs des pods
kubectl logs -f <pod-name> -n library

# Événements
kubectl get events -n library --sort-by='.lastTimestamp'

# Utilisation des ressources
kubectl top pods -n library
kubectl top nodes
```

## Troubleshooting

```bash
# Décrire un pod
kubectl describe pod <pod-name> -n library

# Redémarrer un déploiement
kubectl rollout restart deployment <deployment-name> -n library

# Supprimer et recréer
kubectl delete -f k8s/services/<service>.yaml
kubectl apply -f k8s/services/<service>.yaml
```

## Nettoyage

```bash
# Supprimer tous les ressources
kubectl delete namespace library

# Ou supprimer individuellement
kubectl delete -f k8s/
```

## Auteur

Créé pour l'examen final K8S

## License

MIT
