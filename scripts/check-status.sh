#!/usr/bin/env bash
# Show the state of every resource of the application
# On a K3S node the kubeconfig is root-only, so fall back to sudo when needed
KUBECTL="kubectl"
if ! kubectl get ns >/dev/null 2>&1; then KUBECTL="sudo k3s kubectl"; fi
echo "== Nodes";             $KUBECTL get nodes -o wide
echo; echo "== Pods (and the node each one runs on)"; $KUBECTL -n library get pods -o wide
echo; echo "== Deployments / StatefulSets"; $KUBECTL -n library get deploy,sts
echo; echo "== Services / Ingress"; $KUBECTL -n library get svc,ingress
echo; echo "== Autoscaling / Disruption budgets"; $KUBECTL -n library get hpa,pdb
echo; echo "== Storage";         $KUBECTL -n library get pvc
echo; echo "== Network policies"; $KUBECTL -n library get networkpolicy
echo; echo "== Quota";           $KUBECTL -n library describe resourcequota library-quota | tail -n +4
echo; echo "== Last events";     $KUBECTL -n library get events --sort-by=.lastTimestamp | tail -n 10
