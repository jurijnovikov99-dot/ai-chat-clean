#!/bin/bash

# 🔧 FRONTEND INITIALIZATION SCRIPT

echo "🚀 Starting AI Chat Frontend..."

cd frontend

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing frontend dependencies..."
    npm install
fi

# Start frontend server
echo "🚀 Starting frontend server on port 3001..."
npm run dev &

# Wait for frontend to be ready
echo "⏳ Waiting for frontend to be ready..."
for i in {1..30}; do
    if curl -s http://localhost:3001 > /dev/null 2>&1; then
        echo "✅ Frontend is ready!"
        break
    fi
    sleep 2
done

echo "✅ Frontend initialization complete!"