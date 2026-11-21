#!/usr/bin/env bash
# Deploy the Library Management System on a K3S cluster.
# Run it on the K3S master (or any machine with kubectl access to the cluster).
#   ./scripts/deploy-k8s.sh <github-username>
set -euo pipefail
cd "$(dirname "$0")/.."

GH_USER="${1:-}"
if [ -z "$GH_USER" ]; then
  echo "Usage: $0 <github-username>   (owner of the ghcr.io images)"; exit 1
fi
GH_USER="$(echo "$GH_USER" | tr '[:upper:]' '[:lower:]')"

# On a K3S node the kubeconfig is root-only, so fall back to sudo when needed
KUBECTL="kubectl"
if ! kubectl get ns >/dev/null 2>&1; then KUBECTL="sudo k3s kubectl"; fi

# 1. Secrets file (never committed to git)
if [ ! -f k8s/base/config/secrets.env ]; then
  echo "🔐 Generating k8s/base/config/secrets.env with random passwords..."
  rand() { head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24; }
  cat > k8s/base/config/secrets.env <<SECRETS
postgres-user=library
postgres-password=$(rand)
mongo-root-user=library
mongo-root-password=$(rand)
jwt-secret=$(rand)$(rand)
SECRETS
fi

# 2. Point the image names to your GHCR namespace
sed -i "s#ghcr.io/[^/]*/library-#ghcr.io/${GH_USER}/library-#g" k8s/kustomization.yaml

# 3. Apply everything (namespace, config, secret, databases, apps, ingress, network policies)
echo "🚀 Applying manifests..."
$KUBECTL apply -k k8s/

# 4. Wait for databases, then apps
echo "⏳ Waiting for databases..."
$KUBECTL -n library rollout status statefulset/postgres --timeout=300s
$KUBECTL -n library rollout status statefulset/mongodb  --timeout=300s
echo "⏳ Waiting for microservices and frontend..."
for d in user-service book-service loan-service frontend; do
  $KUBECTL -n library rollout status deployment/$d --timeout=300s
done

echo
$KUBECTL -n library get pods -o wide
echo
$KUBECTL -n library get svc,ingress,hpa,pvc
echo
IP=$($KUBECTL get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
echo "✅ Done. Open http://${IP}/  (port 80 on any node, via Traefik)"
