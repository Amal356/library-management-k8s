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
│       └── network-policies.yaml   # Zero-trust entre les pods
├── .github/workflows/     # CI : build & push des images vers ghcr.io
├── scripts/               # deploy / status / cleanup / données de test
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
| **Un seul point d'entrée** (Ingress Traefik) ; microservices et bases en `ClusterIP` (non exposés) | `ingress.yaml`, Services |
| **Labels standard** `app.kubernetes.io/*` | tous les manifests |
| **Images versionnées** (pas de `latest`), construites par CI et stockées dans un registry (GHCR) | `.github/workflows/`, `kustomization.yaml` |
| **Dockerfiles multi-stage**, images Alpine légères, utilisateur non-root, `HEALTHCHECK` | `*/Dockerfile` |

## Déploiement rapide

> Le guide complet (création du cluster sur 3 VMs, captures à faire, dépannage) est dans **[DEPLOY-GUIDE.md](DEPLOY-GUIDE.md)**.

1. **Images** : chaque `git push` sur `main` déclenche GitHub Actions qui construit les 4 images et les pousse sur `ghcr.io/<github-user>/library-*:1.0.0`. Rendre les 4 packages **publics** (GitHub → Packages → Package settings → Change visibility).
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
