#!/bin/bash

# Check the status of all resources

echo "📊 Library Management System Status"
echo "===================================="
echo ""

echo "📦 Pods:"
kubectl get pods -n library
echo ""

echo "🌐 Services:"
kubectl get svc -n library
echo ""

echo "💾 Persistent Volumes:"
kubectl get pv
echo ""

echo "📁 Persistent Volume Claims:"
kubectl get pvc -n library
echo ""

echo "⚙️  ConfigMaps:"
kubectl get configmaps -n library
echo ""

echo "🔐 Secrets:"
kubectl get secrets -n library
echo ""

echo "🔍 Events (Last 10):"
kubectl get events -n library --sort-by='.lastTimestamp' | tail -n 10
