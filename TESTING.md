# Guide de Test - Library Management System

## Tests Locaux (Docker Compose)

### 1. Démarrer l'application en local

```bash
cd library-management-k8s
docker-compose up -d
```

### 2. Vérifier que tous les services sont running

```bash
docker-compose ps
```

Tous les services doivent être "Up" et "healthy".

### 3. Tester les APIs

#### A. User Service (Port 3001)

**Inscription:**
```bash
curl -X POST http://localhost:3001/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123",
    "firstName": "Test",
    "lastName": "User",
    "role": "member"
  }'
```

**Connexion:**
```bash
curl -X POST http://localhost:3001/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

Copier le `token` retourné pour les requêtes suivantes.

**Profil utilisateur:**
```bash
curl -X GET http://localhost:3001/api/users/profile/<USER_ID> \
  -H "Authorization: Bearer <TOKEN>"
```

#### B. Book Service (Port 3002)

**Ajouter un livre:**
```bash
curl -X POST http://localhost:3002/api/books \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Le Petit Prince",
    "author": "Antoine de Saint-Exupéry",
    "isbn": "978-2070612758",
    "category": "Fiction",
    "publisher": "Gallimard",
    "publication_year": 1943,
    "language": "French",
    "pages": 96,
    "description": "Un conte philosophique et poétique",
    "quantity": 5
  }'
```

**Lister les livres:**
```bash
curl http://localhost:3002/api/books
```

**Chercher un livre:**
```bash
curl "http://localhost:3002/api/books?search=Prince"
```

**Filtrer par catégorie:**
```bash
curl "http://localhost:3002/api/books?category=Fiction"
```

**Obtenir les catégories:**
```bash
curl http://localhost:3002/api/categories
```

**Statistiques:**
```bash
curl http://localhost:3002/api/books/stats/summary
```

#### C. Loan Service (Port 3003)

**Emprunter un livre:**
```bash
curl -X POST http://localhost:3003/api/loans \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{
    "userId": "<USER_ID>",
    "bookId": 1,
    "notes": "Premier emprunt"
  }'
```

**Voir mes emprunts:**
```bash
curl "http://localhost:3003/api/loans/user/<USER_ID>?status=active"
```

**Retourner un livre:**
```bash
curl -X PATCH http://localhost:3003/api/loans/<LOAN_ID>/return \
  -H "Authorization: Bearer <TOKEN>"
```

**Prolonger un emprunt:**
```bash
curl -X PATCH http://localhost:3003/api/loans/<LOAN_ID>/extend \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"days": 7}'
```

**Statistiques des emprunts:**
```bash
curl http://localhost:3003/api/loans/stats/summary
```

**Emprunts en retard:**
```bash
curl http://localhost:3003/api/loans/status/overdue
```

### 4. Tester le Frontend

Ouvrir votre navigateur et aller à: http://localhost:3000

#### Scénario de test complet:

1. **Inscription**
   - Cliquer sur "S'inscrire"
   - Remplir le formulaire
   - Soumettre

2. **Connexion**
   - Se connecter avec les identifiants créés

3. **Explorer les livres**
   - Aller dans "Livres"
   - Utiliser la recherche
   - Filtrer par catégorie

4. **Emprunter un livre**
   - Cliquer sur un livre
   - Cliquer sur "Emprunter ce livre"

5. **Voir mes emprunts**
   - Aller dans "Mes Emprunts"
   - Vérifier que le livre apparaît
   - Tester "Prolonger"
   - Tester "Retourner"

6. **Dashboard Admin** (si role = admin)
   - Aller dans "Dashboard"
   - Vérifier les statistiques

### 5. Arrêter les services

```bash
docker-compose down
```

Pour supprimer aussi les données:
```bash
docker-compose down -v
```

## Tests sur K3S

### 1. Vérifier le déploiement

```bash
# Obtenir l'IP du node
kubectl get nodes -o wide

# Vérifier tous les pods
kubectl get pods -n library

# Tous les pods doivent être "Running" et "Ready 1/1"
```

### 2. Tester les APIs sur K3S

Remplacer `localhost` par `<NODE_IP>` et les ports par les NodePorts:
- User Service: `<NODE_IP>:30001`
- Book Service: `<NODE_IP>:30002`
- Loan Service: `<NODE_IP>:30003`
- Frontend: `<NODE_IP>:30080`

Exemple:
```bash
curl -X POST http://192.168.1.100:30001/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "k8suser",
    "email": "k8s@example.com",
    "password": "password123"
  }'
```

### 3. Tester la persistance des données

```bash
# Supprimer un pod
kubectl delete pod <user-service-pod-name> -n library

# Vérifier qu'un nouveau pod est créé
kubectl get pods -n library -w

# Les données doivent persister (tester en se connectant avec le même utilisateur)
```

### 4. Tester le scaling

```bash
# Scaler un service
kubectl scale deployment user-service --replicas=3 -n library

# Vérifier
kubectl get pods -n library | grep user-service

# Faire plusieurs requêtes et vérifier la répartition de charge
for i in {1..10}; do
  curl http://<NODE_IP>:30001/health
done
```

### 5. Tester le rolling update

```bash
# Modifier l'image (simuler une mise à jour)
kubectl set image deployment/user-service user-service=library-user-service:1.1 -n library

# Observer le rolling update
kubectl rollout status deployment/user-service -n library

# L'application doit rester accessible pendant la mise à jour
```

## Scénarios de Test Complets

### Scénario 1: Workflow Utilisateur Complet

1. Créer un compte membre
2. Se connecter
3. Parcourir les livres
4. Emprunter 2 livres
5. Voir la liste de ses emprunts
6. Prolonger un emprunt
7. Retourner un livre
8. Vérifier l'historique

### Scénario 2: Workflow Administrateur

1. Créer un compte admin
2. Se connecter
3. Consulter le dashboard
4. Voir les statistiques
5. Consulter les emprunts en retard
6. Vérifier les amendes

### Scénario 3: Test de Charge

```bash
# Installer Apache Bench (ab) si nécessaire
# Ubuntu: sudo apt install apache2-utils
# Mac: déjà installé

# Test sur l'endpoint de santé
ab -n 1000 -c 10 http://<NODE_IP>:30001/health

# Test sur la liste des livres
ab -n 500 -c 5 http://<NODE_IP>:30002/api/books
```

### Scénario 4: Test de Résilience

```bash
# Supprimer un pod de base de données
kubectl delete pod <postgres-pod> -n library

# Vérifier que:
# 1. Un nouveau pod est créé automatiquement
# 2. Les services redémarrent et se reconnectent
# 3. Les données sont toujours là

# Supprimer plusieurs pods de services
kubectl delete pod -l app=user-service -n library

# Vérifier que de nouveaux pods sont créés et que le service continue
```

## Résultats Attendus

### ✅ Tous les tests doivent réussir avec:

1. **Disponibilité**: Tous les services répondent
2. **Fonctionnalité**: Toutes les opérations CRUD fonctionnent
3. **Persistance**: Les données survivent aux redémarrages
4. **Scalabilité**: Le scaling horizontal fonctionne
5. **Résilience**: Les pods se recréent automatiquement
6. **Performance**: Temps de réponse < 200ms pour la plupart des requêtes

## Logs de Débogage

```bash
# Logs d'un service spécifique
kubectl logs -f deployment/user-service -n library

# Logs de toutes les instances d'un service
kubectl logs -f -l app=user-service -n library --all-containers=true

# Events du namespace
kubectl get events -n library --sort-by='.lastTimestamp'

# Décrire un pod problématique
kubectl describe pod <pod-name> -n library
```

## Checklist de Test

- [ ] Inscription d'utilisateur fonctionne
- [ ] Connexion fonctionne
- [ ] CRUD des livres fonctionne
- [ ] Recherche et filtrage fonctionnent
- [ ] Emprunt de livre fonctionne
- [ ] Retour de livre fonctionne
- [ ] Prolongation d'emprunt fonctionne
- [ ] Calcul des amendes fonctionne
- [ ] Dashboard affiche les statistiques
- [ ] Frontend est accessible
- [ ] Les données persistent après redémarrage
- [ ] Le scaling fonctionne
- [ ] Les health checks fonctionnent
- [ ] Les ressources sont dans les limites définies
