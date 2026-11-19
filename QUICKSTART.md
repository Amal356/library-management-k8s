# 🚀 Quick Start Guide

## Démarrage Rapide Local (5 minutes)

### Prérequis
- Docker et Docker Compose installés
- 4GB de RAM disponible

### Étapes

1. **Cloner le projet**
```bash
git clone <repository-url>
cd library-management-k8s
```

2. **Lancer l'application**
```bash
docker-compose up -d
```

3. **Attendre que les services démarrent** (30-60 secondes)
```bash
docker-compose ps
```

4. **Accéder à l'application**
- Frontend: http://localhost:3000
- User Service: http://localhost:3001
- Book Service: http://localhost:3002
- Loan Service: http://localhost:3003

5. **Se connecter**
- Cliquer sur "S'inscrire" pour créer un compte
- Ou utiliser: admin@library.com / admin123 (si vous avez initialisé les données)

6. **Arrêter l'application**
```bash
docker-compose down
```

---

## Déploiement sur K3S (10-15 minutes)

### Prérequis
- Cluster K3S installé (1 master + 2 workers recommandé)
- kubectl configuré
- Docker installé pour construire les images

### Étapes Rapides

1. **Construire les images**
```bash
cd library-management-k8s

# Sur Windows
.\scripts\build-images.ps1

# Sur Linux/Mac
chmod +x scripts/build-images.sh
./scripts/build-images.sh
```

2. **Transférer les images vers le cluster**
```bash
# Sauvegarder les images
docker save -o library-images.tar library-user-service:1.0 library-book-service:1.0 library-loan-service:1.0 library-frontend:1.0

# Transférer vers le master node
scp library-images.tar user@<MASTER_IP>:/home/user/

# Sur le master node, charger les images
sudo k3s ctr images import /home/user/library-images.tar
```

3. **Créer les répertoires pour volumes persistants**
```bash
# Sur chaque node du cluster
sudo mkdir -p /mnt/data/postgres /mnt/data/mongodb
sudo chmod -R 777 /mnt/data
```

4. **Déployer l'application**
```bash
# Sur le master node
cd library-management-k8s

# Déploiement automatique
chmod +x scripts/deploy-k8s.sh
./scripts/deploy-k8s.sh

# Ou manuellement
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/secrets/
kubectl apply -f k8s/configmaps/
kubectl apply -f k8s/postgres/
kubectl apply -f k8s/mongodb/
sleep 60  # Attendre que les BDD démarrent
kubectl apply -f k8s/services/
```

5. **Vérifier le déploiement**
```bash
# Vérifier les pods
kubectl get pods -n library

# Vérifier les services
kubectl get svc -n library

# Obtenir l'IP du node
kubectl get nodes -o wide
```

6. **Accéder à l'application**
- Frontend: http://<NODE_IP>:30080
- User Service: http://<NODE_IP>:30001
- Book Service: http://<NODE_IP>:30002
- Loan Service: http://<NODE_IP>:30003

7. **Initialiser les données de test (Optionnel)**
```bash
chmod +x scripts/init-sample-data.sh
./scripts/init-sample-data.sh <NODE_IP>
```

---

## Premiers Pas

### 1. Créer un compte
- Aller sur le frontend
- Cliquer sur "S'inscrire"
- Remplir le formulaire
- Se connecter

### 2. Explorer les livres
- Cliquer sur "Livres" dans le menu
- Utiliser la recherche et les filtres
- Cliquer sur un livre pour voir les détails

### 3. Emprunter un livre
- Sur la page de détail d'un livre
- Cliquer sur "Emprunter ce livre"
- Le livre apparaît dans "Mes Emprunts"

### 4. Gérer ses emprunts
- Aller dans "Mes Emprunts"
- Voir les dates de retour
- Prolonger ou retourner un livre

### 5. Dashboard Admin (role admin seulement)
- Aller dans "Dashboard"
- Voir les statistiques
- Consulter les emprunts en retard

---

## Commandes Utiles

### Docker Compose

```bash
# Voir les logs
docker-compose logs -f

# Logs d'un service spécifique
docker-compose logs -f user-service

# Redémarrer un service
docker-compose restart user-service

# Reconstruire et redémarrer
docker-compose up -d --build

# Arrêter et supprimer les volumes
docker-compose down -v
```

### Kubernetes

```bash
# Voir tous les pods
kubectl get pods -n library

# Logs d'un pod
kubectl logs -f <pod-name> -n library

# Décrire un pod
kubectl describe pod <pod-name> -n library

# Redémarrer un deployment
kubectl rollout restart deployment/<name> -n library

# Scaler un service
kubectl scale deployment user-service --replicas=3 -n library

# Supprimer tout
kubectl delete namespace library
```

---

## Résolution Rapide de Problèmes

### Local (Docker Compose)

**Problème**: Service ne démarre pas
```bash
# Voir les logs
docker-compose logs <service-name>

# Reconstruire
docker-compose up -d --build <service-name>
```

**Problème**: Base de données inaccessible
```bash
# Vérifier que les conteneurs sont "healthy"
docker-compose ps

# Redémarrer les BDD
docker-compose restart postgres mongodb
```

### K3S

**Problème**: Pods en CrashLoopBackOff
```bash
# Voir les logs
kubectl logs <pod-name> -n library

# Vérifier la description
kubectl describe pod <pod-name> -n library
```

**Problème**: Image non trouvée
```bash
# Vérifier que l'image est chargée
sudo k3s crictl images | grep library

# Recharger l'image
sudo k3s ctr images import library-images.tar
```

**Problème**: Service inaccessible
```bash
# Vérifier les services
kubectl get svc -n library

# Vérifier les endpoints
kubectl get endpoints -n library

# Tester depuis un pod
kubectl run -it --rm debug --image=busybox -n library -- sh
wget -O- http://user-service:3001/health
```

---

## Architecture Rapide

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React)                      │
│                   Port: 80 / 30080                       │
└────────────────────┬────────────────────────────────────┘
                     │
        ┌────────────┼────────────┬────────────────┐
        │            │            │                │
┌───────▼─────┐ ┌───▼──────┐ ┌──▼────────┐      │
│User Service │ │Book      │ │Loan       │      │
│(Auth)       │ │Service   │ │Service    │      │
│Port: 3001   │ │Port: 3002│ │Port: 3003 │      │
│             │ │          │ │           │      │
│  MongoDB    │ │PostgreSQL│ │PostgreSQL │      │
└─────────────┘ └──────────┘ └───────────┘      │
```

**3 Microservices**:
1. User Service (MongoDB) - Authentification
2. Book Service (PostgreSQL) - Gestion des livres
3. Loan Service (PostgreSQL) - Gestion des emprunts

**2 Bases de données**:
1. PostgreSQL (SQL) - Livres et emprunts
2. MongoDB (NoSQL) - Utilisateurs et avis

---

## Prochaines Étapes

📖 **Documentation complète**: Voir [README.md](README.md)
🚀 **Guide de déploiement**: Voir [DEPLOY-GUIDE.md](DEPLOY-GUIDE.md)
🧪 **Guide de test**: Voir [TESTING.md](TESTING.md)

---

## Support

Pour toute question:
1. Consulter les guides détaillés
2. Vérifier les logs des services
3. Vérifier la configuration K3S

Bon déploiement ! 🎉
