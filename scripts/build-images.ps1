# Build all Docker images for the library management system

Write-Host "?? Building Docker images..." -ForegroundColor Cyan

# Build User Service
Write-Host "
?? Building User Service..." -ForegroundColor Yellow
Set-Location user-service
docker build -t library-user-service:1.0 .
Set-Location ..

# Build Book Service
Write-Host "
?? Building Book Service..." -ForegroundColor Yellow
Set-Location book-service
docker build -t library-book-service:1.0 .
Set-Location ..

# Build Loan Service
Write-Host "
?? Building Loan Service..." -ForegroundColor Yellow
Set-Location loan-service
docker build -t library-loan-service:1.0 .
Set-Location ..

# Build Frontend
Write-Host "
?? Building Frontend..." -ForegroundColor Yellow
Set-Location frontend
docker build -t library-frontend:1.0 .
Set-Location ..

Write-Host "
? All images built successfully!" -ForegroundColor Green
Write-Host "
Images created:"
Write-Host "  - library-user-service:1.0"
Write-Host "  - library-book-service:1.0"
Write-Host "  - library-loan-service:1.0"
Write-Host "  - library-frontend:1.0"
