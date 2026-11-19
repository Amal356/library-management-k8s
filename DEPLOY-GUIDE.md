# Guide de Déploiement - Library Management System

## Prérequis

### 1. Installation de K3S

#### Sur le Master Node (VM1):
```bash
# Installer K3S
curl -sfL https://get.k3s.io | sh -

# Vérifier l'installation
sudo kubectl get nodes

# Récupérer le token pour les workers
sudo cat /var/lib/rancher/k3s/server/node-token

# Récupérer l'IP du master
ip addr show
```

#### Sur les Worker Nodes (VM2 & VM3):
```bash
# Remplacer <MASTER_IP> par l'IP de VM1 et <TOKEN> par le token récupéré
curl -sfL https://get.k3s.io | K3S_URL=https://<MASTER_IP>:6443 K3S_TOKEN=<TOKEN> sh -

# Vérifier que le node a rejoint le cluster (depuis le master)
sudo kubectl get nodes
```

### 2. Installation de Docker (pour construire les images)

```bash
# Sur une machine avec Docker (peut être votre PC)
# Installer Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
sudo usermod -aG docker $USER
```

## Déploiement

### Étape 1: Construire les Images Docker

#### Option A: Sur votre PC Windows (avec PowerShell)
```powershell
cd library-management-k8s
.\scripts\build-images.ps1
```

#### Option B: Sur Linux/Mac
```bash
cd library-management-k8s
chmod +x scripts/build-images.sh
./scripts/build-images.sh
```

### Étape 2: Sauvegarder et Transférer les Images

#### Sauvegarder les images:
```bash
docker save -o library-images.tar \
  library-user-service:1.0 \
  library-book-service:1.0 \
  library-loan-service:1.0 \
  library-frontend:1.0
```

#### Transférer vers le cluster K3S:
```bash
# Depuis votre PC vers le master node
scp library-images.tar user@<MASTER_IP>:/home/user/

# Sur le master node, charger les images
sudo k3s ctr images import /home/user/library-images.tar
```

Ou utilisez un registry Docker privé:
```bash
# Tag et push vers votre registry
docker tag library-user-service:1.0 <your-registry>/library-user-service:1.0
docker push <your-registry>/library-user-service:1.0
# Répéter pour tous les services

# Modifier les manifests K8S pour utiliser votre registry
# Dans k8s/services/*.yaml, remplacer:
# image: library-user-service:1.0
# par:
# image: <your-registry>/library-user-service:1.0
```

### Étape 3: Créer les Répertoires pour Persistent Volumes

```bash
# Sur chaque node du cluster
sudo mkdir -p /mnt/data/postgres
sudo mkdir -p /mnt/data/mongodb
sudo chmod -R 777 /mnt/data
```

### Étape 4: Transférer les Manifests K8S

```bash
# Depuis votre PC vers le master node
scp -r library-management-k8s user@<MASTER_IP>:/home/user/
```

### Étape 5: Déployer sur K3S

#### Sur Windows (PowerShell):
```powershell
# Se connecter au master node via SSH ou copier les fichiers
ssh user@<MASTER_IP>
cd library-management-k8s
chmod +x scripts/deploy-k8s.sh
./scripts/deploy-k8s.sh
```

Ou manuellement:
```bash
# Sur le master node
cd library-management-k8s

# Créer le namespace
kubectl apply -f k8s/namespace.yaml

# Créer secrets et configmaps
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

# Vérifier le statut
kubectl get pods -n library
kubectl get svc -n library
```

### Étape 6: Vérifier le Déploiement

```bash
# Vérifier tous les pods
kubectl get pods -n library -o wide

# Vérifier les services
kubectl get svc -n library

# Vérifier les logs d'un pod
kubectl logs <pod-name> -n library

# Décrire un pod en cas de problème
kubectl describe pod <pod-name> -n library

# Vérifier les events
kubectl get events -n library --sort-by='.lastTimestamp'
```

### Étape 7: Accéder à l'Application

```bash
# Récupérer l'IP d'un node
kubectl get nodes -o wide
```

Accéder à:
- **Frontend**: `http://<NODE_IP>:30080`
- **User Service**: `http://<NODE_IP>:30001`
- **Book Service**: `http://<NODE_IP>:30002`
- **Loan Service**: `http://<NODE_IP>:30003`

## Test de l'Application

### 1. Créer un utilisateur
```bash
curl -X POST http://<NODE_IP>:30001/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "email": "admin@library.com",
    "password": "admin123",
    "role": "admin",
    "firstName": "Admin",
    "lastName": "User"
  }'
```

### 2. Ajouter un livre
```bash
# Utiliser le token reçu lors de l'inscription
curl -X POST http://<NODE_IP>:30002/api/books \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{
    "title": "1984",
    "author": "George Orwell",
    "isbn": "978-0451524935",
    "category": "Fiction",
    "quantity": 5,
    "description": "A dystopian social science fiction novel"
  }'
```

### 3. Emprunter un livre
```bash
curl -X POST http://<NODE_IP>:30003/api/loans \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{
    "userId": "<USER_ID>",
    "bookId": 1
  }'
```

## Dépannage

### Les pods ne démarrent pas

```bash
# Vérifier les logs
kubectl logs <pod-name> -n library

# Vérifier les events
kubectl describe pod <pod-name> -n library

# Vérifier les images
sudo k3s crictl images
```

### Problème de connexion aux bases de données

```bash
# Vérifier que les pods de BDD sont running
kubectl get pods -n library | grep -E 'postgres|mongodb'

# Tester la connexion
kubectl exec -it <postgres-pod> -n library -- psql -U postgres -d librarydb
kubectl exec -it <mongodb-pod> -n library -- mongosh -u root -p mongopassword
```

### Persistent Volumes ne se créent pas

```bash
# Vérifier les PV et PVC
kubectl get pv
kubectl get pvc -n library

# S'assurer que les répertoires existent
sudo ls -la /mnt/data/
```

### Les services ne sont pas accessibles

```bash
# Vérifier les services
kubectl get svc -n library

# Vérifier les endpoints
kubectl get endpoints -n library

# Vérifier les règles de firewall
sudo firewall-cmd --list-all  # CentOS/RHEL
sudo ufw status               # Ubuntu
```

## Nettoyage

### Supprimer l'application

```bash
# Supprimer tout le namespace
kubectl delete namespace library

# Supprimer les persistent volumes
kubectl delete pv postgres-pv mongodb-pv
```

### Nettoyer les données

```bash
# Sur chaque node
sudo rm -rf /mnt/data/postgres
sudo rm -rf /mnt/data/mongodb
```

## Maintenance

### Mettre à jour une image

```bash
# Reconstruire l'image avec un nouveau tag
docker build -t library-user-service:1.1 ./user-service

# Sauvegarder et transférer
docker save library-user-service:1.1 | sudo k3s ctr images import -

# Mettre à jour le deployment
kubectl set image deployment/user-service user-service=library-user-service:1.1 -n library

# Ou modifier le fichier yaml et réappliquer
kubectl apply -f k8s/services/user-service-deployment.yaml
```

### Scaler les services

```bash
# Augmenter le nombre de replicas
kubectl scale deployment user-service --replicas=3 -n library

# Vérifier
kubectl get pods -n library
```

### Voir les logs en temps réel

```bash
# Logs d'un pod spécifique
kubectl logs -f <pod-name> -n library

# Logs de tous les pods d'un service
kubectl logs -f -l app=user-service -n library
```

## Monitoring

### Vérifier l'utilisation des ressources

```bash
# Par node
kubectl top nodes

# Par pod
kubectl top pods -n library

# Détails d'un pod
kubectl describe pod <pod-name> -n library
```

## Bonnes Pratiques Appliquées

1. ✅ **Namespaces**: Isolation des ressources
2. ✅ **Resource Limits**: CPU et mémoire limités
3. ✅ **Health Checks**: Liveness et Readiness probes
4. ✅ **ConfigMaps & Secrets**: Configuration externalisée
5. ✅ **Persistent Volumes**: Persistance des données
6. ✅ **Multiple Replicas**: Haute disponibilité
7. ✅ **NodePort Services**: Accès externe
8. ✅ **Labels & Selectors**: Organisation des ressources
9. ✅ **Security**: Secrets pour les mots de passe
10. ✅ **Rolling Updates**: Déploiement sans interruption

## Support

Pour toute question ou problème:
1. Vérifier les logs des pods
2. Vérifier les events du namespace
3. Consulter la documentation K3S: https://docs.k3s.io/
