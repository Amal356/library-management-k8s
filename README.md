# 📚 Library Management System — Microservices on K3S

Application full stack de gestion de bibliothèque : **1 frontend + 3 microservices + 2 types de bases de données (SQL & NoSQL)**, conteneurisée avec Docker et déployée sur un **cluster K3S de 3 nœuds** (1 master + 2 agents) en appliquant les bonnes pratiques Kubernetes.

## Architecture

```mermaid
flowchart LR
    U[👤 Navigateur] -->|HTTP :80| T[Traefik Ingress<br/>intégré à K3S]
    T --> F[frontend<br/>React + nginx]
    F -->|/api/users, /api/reviews| US[user-service<br/>Node.js :3001]
    F -->|/api/books, /api/categories| BS[book-service<br/>Node.js :3002]
    F -->|/api/loans| LS[loan-service<br/>Node.js :3003]
    LS -->|REST| BS
    LS -->|REST| US
    US --> M[(MongoDB<br/>NoSQL · usersdb)]
    BS --> P[(PostgreSQL<br/>SQL · booksdb)]
    LS --> P2[(PostgreSQL<br/>SQL · loansdb)]
```

| Composant | Rôle | Techno | Base de données |
|---|---|---|---|
| **frontend** | Interface web (catalogue, emprunts, tableau de bord) + reverse proxy `/api/*` | React 18, nginx (non-root) | — |
| **user-service** | Inscription, connexion JWT, profils, rôles, avis | Node.js / Express | **MongoDB** (NoSQL) |
| **book-service** | CRUD livres, catégories, recherche, stock | Node.js / Express | **PostgreSQL** (SQL) – `booksdb` |
| **loan-service** | Emprunts, retours, prolongations, amendes | Node.js / Express | **PostgreSQL** (SQL) – `loansdb` |

Chaque microservice possède **sa propre base** (pattern *database per service*) : le loan-service ne lit jamais la base des livres, il passe par l'API REST du book-service.

## Captures d'écran

Application déployée sur le cluster K3S, version `2.0.1` du frontend.

**Connexion** : les titres du catalogue s'affichent sous le formulaire

![Page de connexion](captures/01-connexion.png)

**Aujourd'hui** : calendrier des retours, recherche et derniers livres arrivés

![Page d'accueil](captures/06-accueil.png)

**Catalogue** : chaque livre a sa cote (catégorie, auteur, année) et son stock

![Catalogue](captures/05-catalogue.png)

**Fiche d'un livre emprunté** : la date de retour est tamponnée sur la cote

![Fiche d'un livre](captures/07-livre.png)

**Mes emprunts** : rendre ou prolonger un livre, et historique avec les amendes

![Liste des emprunts](captures/02-mes-emprunts.png)

**Gestion** : page réservée aux rôles `admin` et `librarian`

![Page de gestion](captures/09-gestion.png)

**CI GitHub Actions** : construction et publication des 4 images

![GitHub Actions](captures/04-github-actions.png)

**Cluster K3S : 3 nœuds `Ready`**

```text
NAME         STATUS   ROLES           AGE   VERSION        INTERNAL-IP
k3s-agent1   Ready    <none>          88d   v1.36.4+k3s1   192.168.56.11
k3s-agent2   Ready    <none>          88d   v1.36.4+k3s1   192.168.56.12
k3s-master   Ready    control-plane   88d   v1.36.4+k3s1   192.168.56.10
```

**Pods répartis sur les nœuds**

```text
NAME                            READY   STATUS    NODE
book-service-774dbf44b5-r7f99   1/1     Running   k3s-agent1
book-service-774dbf44b5-w65t4   1/1     Running   k3s-agent2
frontend-674fcc4848-zmdc7       1/1     Running   k3s-agent2
frontend-674fcc4848-zslzz       1/1     Running   k3s-master
loan-service-74b9947858-cv594   1/1     Running   k3s-agent1
loan-service-74b9947858-fxn2t   1/1     Running   k3s-agent2
mongodb-0                       1/1     Running   k3s-agent1
postgres-0                      1/1     Running   k3s-agent2
user-service-8488477c75-pps8l   1/1     Running   k3s-agent1
user-service-8488477c75-vz8lh   1/1     Running   k3s-master
```

**Un avis dans MongoDB** : `userId` vient de MongoDB, `bookId` désigne un livre de PostgreSQL

```text
{
  _id: ObjectId('6b2ea56f28f59d7f5c87c050'),
  userId: ObjectId('6b01c27ca3d38f01f6216aa5'),
  bookId: 10,
  rating: 5,
  comment: 'excellent',
  createdAt: ISODate('2026-12-25T17:18:39.823Z')
}
```

**Restauration de la sauvegarde PostgreSQL**

```text
Restoring /backup/loansdb-20261224-203706.sql into restore_test
Loans in the real database: 6
Loans in the restored copy: 6
RESTORE OK
```

## Structure du dépôt

```
.
├── frontend/              # React + nginx (Dockerfile multi-stage)
├── user-service/          # Microservice utilisateurs  -> MongoDB
├── book-service/          # Microservice livres        -> PostgreSQL
├── loan-service/          # Microservice emprunts      -> PostgreSQL
├── k8s/
│   ├── kustomization.yaml # point d'entrée : kubectl apply -k k8s/
│   └── base/
│       ├── namespace.yaml          # Namespace + ResourceQuota + LimitRange
│       ├── config/                 # ConfigMaps + modèle de Secret
│       ├── databases/              # StatefulSets PostgreSQL & MongoDB
│       ├── apps/                   # Deployment + Service + HPA + PDB par service
│       ├── ingress.yaml            # Ingress Traefik
│       ├── network-policies.yaml   # Zero-trust entre les pods
│       ├── rbac.yaml               # Compte dev-viewer en lecture seule
│       └── backup.yaml             # Sauvegarde PostgreSQL + test de restauration
├── .github/workflows/     # CI : build & push des images vers ghcr.io
├── scripts/               # deploy / status / cleanup / données de test
├── captures/              # Captures d'écran du README
├── docker-compose.yml     # Lancement local sans Kubernetes
└── DEPLOY-GUIDE.md        # Guide pas à pas sur 3 VMs
```

## Bonnes pratiques Kubernetes appliquées

| Bonne pratique | Où |
|---|---|
| **Namespace dédié** + Pod Security Admission (`baseline`) | `k8s/base/namespace.yaml` |
| **ResourceQuota** & **LimitRange** sur le namespace | `k8s/base/namespace.yaml` |
| **Requests / limits** CPU & mémoire sur chaque conteneur | tous les manifests |
| **Configuration externalisée** : ConfigMap (non sensible) / Secret (sensible) | `k8s/base/config/` |
| **Secrets jamais commités** : générés par Kustomize depuis un fichier ignoré par git ; nom suffixé par un hash → redémarrage automatique si un secret change | `kustomization.yaml`, `.gitignore` |
| **StatefulSets** + **PersistentVolumeClaims** dynamiques (`local-path` de K3S) pour les bases | `k8s/base/databases/` |
| **Startup, liveness & readiness probes** — la readiness vérifie réellement la connexion à la base (`/ready`) | `k8s/base/apps/` |
| **initContainers** qui attendent la base avant de démarrer l'app | `k8s/base/apps/` |
| **Haute disponibilité** : ≥ 2 réplicas, **topologySpreadConstraints** pour répartir les pods sur les 3 nœuds | `k8s/base/apps/` |
| **HorizontalPodAutoscaler** (2 → 5 pods sur 70 % CPU, metrics-server inclus dans K3S) | `k8s/base/apps/` |
| **PodDisruptionBudget** (au moins 1 pod disponible pendant un drain) | `k8s/base/apps/` |
| **Rolling updates sans coupure** (`maxUnavailable: 0`) + arrêt propre sur `SIGTERM` | manifests + `server.js` |
| **Sécurité des conteneurs** : non-root, `readOnlyRootFilesystem`, `allowPrivilegeEscalation: false`, `capabilities: drop ALL`, `seccompProfile: RuntimeDefault`, pas de token de ServiceAccount monté | tous les manifests |
| **NetworkPolicies** : tout est refusé par défaut, seuls les flux nécessaires sont ouverts | `k8s/base/network-policies.yaml` |
| **RBAC** : compte `dev-viewer` en lecture seule (pods, logs, services), limité au namespace, sans accès aux Secrets | `k8s/base/rbac.yaml` |
| **Sauvegarde automatique** : CronJob `pg_dump` toutes les heures vers un volume dédié (7 jours conservés), restauration testée | `k8s/base/backup.yaml` |
| **Un seul point d'entrée** (Ingress Traefik) ; microservices et bases en `ClusterIP` (non exposés) | `ingress.yaml`, Services |
| **Labels standard** `app.kubernetes.io/*` | tous les manifests |
| **Images versionnées** (pas de `latest`), construites par CI et stockées dans un registry (GHCR) | `.github/workflows/`, `kustomization.yaml` |
| **Dockerfiles multi-stage**, images Alpine légères, utilisateur non-root, `HEALTHCHECK` | `*/Dockerfile` |

## Déploiement rapide

> Le guide complet (création du cluster sur 3 VMs, captures à faire, dépannage) est dans **[DEPLOY-GUIDE.md](DEPLOY-GUIDE.md)**.

1. **Images** : chaque `git push` sur `main` déclenche GitHub Actions qui construit les 4 images et les pousse sur `ghcr.io/<github-user>/library-*` avec la version définie dans `build-images.yml`. Rendre les 4 packages **publics** (GitHub → Packages → Package settings → Change visibility).
2. **Sur le master K3S** :

```bash
git clone https://github.com/<github-user>/library-management-k8s.git
cd library-management-k8s
./scripts/deploy-k8s.sh <github-user>
```

Le script génère des mots de passe aléatoires (`k8s/base/config/secrets.env`), règle le nom des images, applique `kubectl apply -k k8s/` et attend que tout soit prêt.

3. **Accès** : `http://<IP-de-n'importe-quel-nœud>/`

```bash
./scripts/check-status.sh                 # état complet (pods par nœud, HPA, PVC, policies…)
./scripts/init-sample-data.sh <IP-nœud>   # crée des utilisateurs et des livres de démo
./scripts/cleanup.sh                      # supprime tout
```

## Lancement local (sans Kubernetes)

```bash
docker compose up -d --build
# Frontend : http://localhost:3000
```

## API (via l'ingress : `http://<IP-nœud>`)

```bash
# Inscription / connexion
curl -X POST http://<IP>/api/users/register -H "Content-Type: application/json" \
  -d '{"username":"john","email":"john@example.com","password":"password123"}'
curl -X POST http://<IP>/api/users/login -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"password123"}'

# Livres
curl http://<IP>/api/books
curl -X POST http://<IP>/api/books -H "Content-Type: application/json" \
  -d '{"title":"1984","author":"George Orwell","isbn":"978-0451524935","category":"Fiction","quantity":5}'

# Emprunt
curl -X POST http://<IP>/api/loans -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" -d '{"userId":"<user-id>","bookId":1}'
```

## Sauvegarde et restauration (PostgreSQL)

Le CronJob `postgres-backup` sauvegarde `booksdb` et `loansdb` toutes les heures sur le volume `backup-pvc`.
Le test de restauration recharge la dernière sauvegarde de `loansdb` dans une base temporaire, sans toucher aux données réelles.

```bash
# Supprimer les jobs d'un test précédent
kubectl -n library delete job backup-test restore-test --ignore-not-found

# Lancer une sauvegarde
kubectl -n library create job backup-test --from=cronjob/postgres-backup
kubectl -n library wait --for=condition=complete job/backup-test --timeout=120s
kubectl -n library logs job/backup-test

# Tester la restauration
kubectl -n library create job restore-test --from=cronjob/postgres-restore-test
kubectl -n library wait --for=condition=complete job/restore-test --timeout=120s
kubectl -n library logs job/restore-test          # doit finir par RESTORE OK
```

Limites : MongoDB n'est pas sauvegardé, et le volume reste sur un nœud du cluster (en production : stockage externe).

## Vérifier le RBAC

```bash
kubectl auth can-i list pods   -n library --as=system:serviceaccount:library:dev-viewer   # yes
kubectl auth can-i delete pods -n library --as=system:serviceaccount:library:dev-viewer   # no
kubectl auth can-i get secrets -n library --as=system:serviceaccount:library:dev-viewer   # no
```

## Démonstrations utiles pour la soutenance

```bash
kubectl -n library get pods -o wide                       # pods répartis sur master / agent1 / agent2
kubectl -n library delete pod -l app.kubernetes.io/name=book-service --wait=false
kubectl -n library get pods -w                            # self-healing : recréés automatiquement
kubectl -n library rollout restart deploy/frontend        # rolling update sans coupure
kubectl -n library get hpa                                # autoscaling
kubectl drain k3s-agent1 --ignore-daemonsets --delete-emptydir-data  # PDB respecté
kubectl uncordon k3s-agent1
```

## License

MIT
