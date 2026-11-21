#!/usr/bin/env bash
# Delete the whole application (namespace + its volumes)
# On a K3S node the kubeconfig is root-only, so fall back to sudo when needed
KUBECTL="kubectl"
if ! kubectl get ns >/dev/null 2>&1; then KUBECTL="sudo k3s kubectl"; fi
$KUBECTL delete namespace library --ignore-not-found=true
echo "✅ Cleanup completed (PVCs are deleted with the namespace; local-path removes the data)."
