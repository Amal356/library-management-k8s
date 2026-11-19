# Deploy the library management system to K3S cluster

Write-Host "?? Deploying Library Management System to K3S..." -ForegroundColor Cyan

# Create namespace
Write-Host "
?? Creating namespace..." -ForegroundColor Yellow
kubectl apply -f k8s/namespace.yaml

# Create secrets and configmaps
Write-Host "
?? Creating secrets and configmaps..." -ForegroundColor Yellow
kubectl apply -f k8s/secrets/
kubectl apply -f k8s/configmaps/

# Deploy databases
Write-Host "
?? Deploying databases..." -ForegroundColor Yellow
kubectl apply -f k8s/postgres/
kubectl apply -f k8s/mongodb/

# Wait for databases to be ready
Write-Host "
? Waiting for databases to be ready..." -ForegroundColor Yellow
kubectl wait --for=condition=ready pod -l app=postgres -n library --timeout=300s
kubectl wait --for=condition=ready pod -l app=mongodb -n library --timeout=300s

# Deploy microservices
Write-Host "
?? Deploying microservices..." -ForegroundColor Yellow
kubectl apply -f k8s/services/

# Wait for services to be ready
Write-Host "
? Waiting for services to be ready..." -ForegroundColor Yellow
kubectl wait --for=condition=ready pod -l app=user-service -n library --timeout=120s
kubectl wait --for=condition=ready pod -l app=book-service -n library --timeout=120s
kubectl wait --for=condition=ready pod -l app=loan-service -n library --timeout=120s
kubectl wait --for=condition=ready pod -l app=frontend -n library --timeout=120s

Write-Host "
? Deployment completed successfully!" -ForegroundColor Green
Write-Host "
?? Status check:"
kubectl get pods -n library
Write-Host ""
kubectl get svc -n library
Write-Host "
?? Access the application:"
Write-Host "   Frontend: http://<node-ip>:30080"
Write-Host "   User Service: http://<node-ip>:30001"
Write-Host "   Book Service: http://<node-ip>:30002"
Write-Host "   Loan Service: http://<node-ip>:30003"
Write-Host "
?? Get node IP with: kubectl get nodes -o wide"
