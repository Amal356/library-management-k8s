#!/bin/bash

# Deploy the library management system to K3S cluster

echo "🚀 Deploying Library Management System to K3S..."

# Create namespace
echo "📁 Creating namespace..."
kubectl apply -f k8s/namespace.yaml

# Create secrets and configmaps
echo "🔐 Creating secrets and configmaps..."
kubectl apply -f k8s/secrets/
kubectl apply -f k8s/configmaps/

# Deploy databases
echo "💾 Deploying databases..."
kubectl apply -f k8s/postgres/
kubectl apply -f k8s/mongodb/

# Wait for databases to be ready
echo "⏳ Waiting for databases to be ready..."
kubectl wait --for=condition=ready pod -l app=postgres -n library --timeout=300s
kubectl wait --for=condition=ready pod -l app=mongodb -n library --timeout=300s

# Deploy microservices
echo "🔧 Deploying microservices..."
kubectl apply -f k8s/services/

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
kubectl wait --for=condition=ready pod -l app=user-service -n library --timeout=120s
kubectl wait --for=condition=ready pod -l app=book-service -n library --timeout=120s
kubectl wait --for=condition=ready pod -l app=loan-service -n library --timeout=120s
kubectl wait --for=condition=ready pod -l app=frontend -n library --timeout=120s

echo ""
echo "✅ Deployment completed successfully!"
echo ""
echo "📊 Status check:"
kubectl get pods -n library
echo ""
kubectl get svc -n library
echo ""
echo "🌐 Access the application:"
echo "   Frontend: http://<node-ip>:30080"
echo "   User Service: http://<node-ip>:30001"
echo "   Book Service: http://<node-ip>:30002"
echo "   Loan Service: http://<node-ip>:30003"
echo ""
echo "💡 Get node IP with: kubectl get nodes -o wide"
