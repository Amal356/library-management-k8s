#!/bin/bash

# Clean up all resources

echo "🧹 Cleaning up Library Management System..."

# Delete all resources in namespace
kubectl delete namespace library --ignore-not-found=true

# Delete persistent volumes
kubectl delete pv postgres-pv mongodb-pv --ignore-not-found=true

echo "✅ Cleanup completed!"
