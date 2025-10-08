#!/bin/bash

# RAG Application Setup Script
# This script helps prevent common setup issues

echo "🚀 RAG Application Setup Script"
echo "================================"

# Check prerequisites
echo "📋 Checking prerequisites..."

# Check Node.js version
if command -v node >/dev/null 2>&1; then
    NODE_VERSION=$(node --version)
    echo "✅ Node.js: $NODE_VERSION"
    
    # Extract major version number
    MAJOR_VERSION=$(echo $NODE_VERSION | cut -d'.' -f1 | sed 's/v//')
    if [ "$MAJOR_VERSION" -lt 18 ]; then
        echo "⚠️  Warning: Node.js 18+ recommended (current: $NODE_VERSION)"
    fi
else
    echo "❌ Node.js not found. Please install Node.js 18+"
    exit 1
fi

# Check Docker
if command -v docker >/dev/null 2>&1; then
    DOCKER_VERSION=$(docker --version)
    echo "✅ Docker: $DOCKER_VERSION"
else
    echo "❌ Docker not found. Please install Docker"
    exit 1
fi

# Check Docker Compose
if command -v docker-compose >/dev/null 2>&1; then
    COMPOSE_VERSION=$(docker-compose --version)
    echo "✅ Docker Compose: $COMPOSE_VERSION"
else
    echo "❌ Docker Compose not found. Please install Docker Compose"
    exit 1
fi

echo ""
echo "🔧 Setting up Docker permissions..."

# Check if user is in docker group
if groups $USER | grep -q '\bdocker\b'; then
    echo "✅ User already in docker group"
else
    echo "📝 Adding user to docker group..."
    sudo usermod -aG docker $USER
    echo "✅ User added to docker group"
    echo "⚠️  Please logout and login again, or run: newgrp docker"
fi

echo ""
echo "📦 Installing dependencies..."
npm install

echo ""
echo "🐳 Starting Qdrant vector database..."

# Try docker-compose without sudo first
if docker-compose up -d >/dev/null 2>&1; then
    echo "✅ Qdrant started successfully"
elif sudo docker-compose up -d >/dev/null 2>&1; then
    echo "✅ Qdrant started successfully (with sudo)"
    echo "⚠️  Note: You may need to logout/login to use docker without sudo"
else
    echo "❌ Failed to start Qdrant"
    exit 1
fi

# Wait for Qdrant to be ready
echo "⏳ Waiting for Qdrant to be ready..."
sleep 5

# Test Qdrant connection
if curl -s http://localhost:6333/collections >/dev/null; then
    echo "✅ Qdrant is accessible"
else
    echo "❌ Qdrant connection failed"
    exit 1
fi

echo ""
echo "📝 Checking environment file..."

if [ -f ".env" ]; then
    echo "✅ .env file exists"
    
    # Check for Google API key
    if grep -q "GOOGLE_API_KEY=AIza" .env; then
        echo "✅ Gemini API key configured"
    elif grep -q "GOOGLE_API_KEY=" .env; then
        echo "⚠️  Gemini API key found but may be invalid (should start with 'AIza')"
    else
        echo "❌ Gemini API key not configured"
        echo "📋 Please add: GOOGLE_API_KEY=AIzaSy...your_key_here"
    fi
else
    echo "⚠️  .env file not found"
    echo "📝 Creating .env template..."
    cat > .env << EOF
# Gemini AI Configuration (REQUIRED)
GOOGLE_API_KEY=

# Qdrant Vector Database Configuration
QDRANT_URL=http://localhost:6333
QDRANT_API_KEY=

# Development Settings
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
EOF
    echo "✅ .env template created"
    echo "📋 Please edit .env and add your Gemini API key"
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Edit .env and add your Gemini API key: https://makersuite.google.com/app/apikey"
echo "2. Run: npm run dev"
echo "3. Open: http://localhost:3000"
echo ""
echo "🔍 Troubleshooting:"
echo "- If you get Docker permission errors, logout and login again"
echo "- Check logs with: docker-compose logs qdrant-rag"
echo "- Test Qdrant: curl http://localhost:6333/collections"