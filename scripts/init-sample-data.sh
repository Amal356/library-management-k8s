#!/bin/bash

# Initialize sample data for the library management system
# Usage: ./init-sample-data.sh <NODE_IP>

if [ -z "$1" ]; then
    echo "Usage: $0 <NODE_IP>   (IP of any K3S node; traffic goes through the Traefik ingress)"
    echo "Example: $0 192.168.1.100"
    exit 1
fi

NODE_IP=$1
USER_SERVICE="http://$NODE_IP"
BOOK_SERVICE="http://$NODE_IP"

echo "🎯 Initializing sample data for Library Management System"
echo "=================================================="

# Create admin user
echo ""
echo "📝 Creating admin user..."
ADMIN_RESPONSE=$(curl -s -X POST "$USER_SERVICE/api/users/register" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "email": "admin@library.com",
    "password": "admin123",
    "role": "admin",
    "firstName": "Admin",
    "lastName": "User"
  }')

ADMIN_TOKEN=$(echo $ADMIN_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
echo "✅ Admin user created"
echo "   Email: admin@library.com"
echo "   Password: admin123"

# Create regular users
echo ""
echo "📝 Creating regular users..."
curl -s -X POST "$USER_SERVICE/api/users/register" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "john",
    "email": "john@example.com",
    "password": "password123",
    "role": "member",
    "firstName": "John",
    "lastName": "Doe"
  }' > /dev/null

curl -s -X POST "$USER_SERVICE/api/users/register" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "jane",
    "email": "jane@example.com",
    "password": "password123",
    "role": "member",
    "firstName": "Jane",
    "lastName": "Smith"
  }' > /dev/null

echo "✅ Regular users created"
echo "   User 1: john@example.com / password123"
echo "   User 2: jane@example.com / password123"

# Add books
echo ""
echo "📚 Adding sample books..."

# Fiction Books
curl -s -X POST "$BOOK_SERVICE/api/books" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "1984",
    "author": "George Orwell",
    "isbn": "978-0451524935",
    "category": "Fiction",
    "publisher": "Signet Classic",
    "publication_year": 1949,
    "language": "English",
    "pages": 328,
    "description": "A dystopian social science fiction novel and cautionary tale",
    "quantity": 5
  }' > /dev/null

curl -s -X POST "$BOOK_SERVICE/api/books" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Le Petit Prince",
    "author": "Antoine de Saint-Exupéry",
    "isbn": "978-2070612758",
    "category": "Fiction",
    "publisher": "Gallimard",
    "publication_year": 1943,
    "language": "French",
    "pages": 96,
    "description": "Un conte philosophique et poétique sous lapparence dun conte pour enfants",
    "quantity": 8
  }' > /dev/null

curl -s -X POST "$BOOK_SERVICE/api/books" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "To Kill a Mockingbird",
    "author": "Harper Lee",
    "isbn": "978-0060935467",
    "category": "Fiction",
    "publisher": "Harper Perennial",
    "publication_year": 1960,
    "language": "English",
    "pages": 324,
    "description": "A gripping tale of racial injustice and childhood innocence",
    "quantity": 6
  }' > /dev/null

# Science Books
curl -s -X POST "$BOOK_SERVICE/api/books" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "A Brief History of Time",
    "author": "Stephen Hawking",
    "isbn": "978-0553380163",
    "category": "Science",
    "publisher": "Bantam",
    "publication_year": 1988,
    "language": "English",
    "pages": 212,
    "description": "From the Big Bang to black holes",
    "quantity": 4
  }' > /dev/null

curl -s -X POST "$BOOK_SERVICE/api/books" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Sapiens: A Brief History of Humankind",
    "author": "Yuval Noah Harari",
    "isbn": "978-0062316097",
    "category": "History",
    "publisher": "Harper",
    "publication_year": 2015,
    "language": "English",
    "pages": 443,
    "description": "An exploration of how Homo sapiens came to dominate the world",
    "quantity": 7
  }' > /dev/null

# Technology Books
curl -s -X POST "$BOOK_SERVICE/api/books" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Clean Code",
    "author": "Robert C. Martin",
    "isbn": "978-0132350884",
    "category": "Technology",
    "publisher": "Prentice Hall",
    "publication_year": 2008,
    "language": "English",
    "pages": 464,
    "description": "A Handbook of Agile Software Craftsmanship",
    "quantity": 10
  }' > /dev/null

curl -s -X POST "$BOOK_SERVICE/api/books" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "The Pragmatic Programmer",
    "author": "Andrew Hunt, David Thomas",
    "isbn": "978-0135957059",
    "category": "Technology",
    "publisher": "Addison-Wesley",
    "publication_year": 2019,
    "language": "English",
    "pages": 352,
    "description": "Your Journey to Mastery, 20th Anniversary Edition",
    "quantity": 8
  }' > /dev/null

# Philosophy Books
curl -s -X POST "$BOOK_SERVICE/api/books" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Meditations",
    "author": "Marcus Aurelius",
    "isbn": "978-0812968255",
    "category": "Philosophy",
    "publisher": "Modern Library",
    "publication_year": 180,
    "language": "English",
    "pages": 304,
    "description": "Ancient wisdom for modern times",
    "quantity": 5
  }' > /dev/null

curl -s -X POST "$BOOK_SERVICE/api/books" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Being and Time",
    "author": "Martin Heidegger",
    "isbn": "978-0061575594",
    "category": "Philosophy",
    "publisher": "Harper Perennial",
    "publication_year": 1927,
    "language": "English",
    "pages": 589,
    "description": "A translation of Sein und Zeit",
    "quantity": 3
  }' > /dev/null

# Children Books
curl -s -X POST "$BOOK_SERVICE/api/books" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Harry Potter and the Philosophers Stone",
    "author": "J.K. Rowling",
    "isbn": "978-0439708180",
    "category": "Children",
    "publisher": "Scholastic",
    "publication_year": 1997,
    "language": "English",
    "pages": 309,
    "description": "The first book in the Harry Potter series",
    "quantity": 12
  }' > /dev/null

echo "✅ 10 sample books added"

echo ""
echo "=================================================="
echo "✅ Sample data initialization completed!"
echo ""
echo "📊 Summary:"
echo "   - 3 users created (1 admin, 2 members)"
echo "   - 10 books added across various categories"
echo ""
echo "🌐 Access the application:"
echo "   Frontend: http://$NODE_IP/"
echo ""
echo "🔑 Login credentials:"
echo "   Admin: admin@library.com / admin123"
echo "   User 1: john@example.com / password123"
echo "   User 2: jane@example.com / password123"
