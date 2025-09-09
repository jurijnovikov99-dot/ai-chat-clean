#!/bin/bash

# 🔧 BACKEND INITIALIZATION SCRIPT

echo "🚀 Starting AI Chat Backend..."

cd backend

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing backend dependencies..."
    npm install
fi

# Check if .env exists
if [ ! -f ".env" ]; then
    echo "⚠️ Warning: .env file not found in backend/"
    echo "Please create .env with required variables:"
    echo "- SUPABASE_URL"
    echo "- SUPABASE_API_KEY" 
    echo "- OPENAI_API_KEY"
    echo "- OPENROUTER_API_KEY"
    echo "- QDRANT_HOST=localhost"
    echo "- QDRANT_PORT=6333"
fi

# Start backend server
echo "🚀 Starting backend server on port 3000..."
npm run dev &

# Wait for backend to be ready
echo "⏳ Waiting for backend to be ready..."
for i in {1..30}; do
    if curl -s http://localhost:3000/health > /dev/null 2>&1; then
        echo "✅ Backend is ready!"
        break
    fi
    sleep 2
done

echo "✅ Backend initialization complete!"