#!/bin/bash

# Build all Docker images for the library management system

echo "🔨 Building Docker images..."

# Build User Service
echo "📦 Building User Service..."
cd user-service
docker build -t library-user-service:1.0 .
cd ..

# Build Book Service
echo "📦 Building Book Service..."
cd book-service
docker build -t library-book-service:1.0 .
cd ..

# Build Loan Service
echo "📦 Building Loan Service..."
cd loan-service
docker build -t library-loan-service:1.0 .
cd ..

# Build Frontend
echo "📦 Building Frontend..."
cd frontend
docker build -t library-frontend:1.0 .
cd ..

echo "✅ All images built successfully!"
echo ""
echo "Images created:"
echo "  - library-user-service:1.0"
echo "  - library-book-service:1.0"
echo "  - library-loan-service:1.0"
echo "  - library-frontend:1.0"
