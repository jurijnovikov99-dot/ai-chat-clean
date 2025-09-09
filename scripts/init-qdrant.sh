#!/bin/bash

# 🔧 QDRANT INITIALIZATION SCRIPT

echo "🚀 Starting Qdrant vector database..."

# Check if Qdrant is already running
if curl -s http://localhost:6333/health > /dev/null 2>&1; then
    echo "✅ Qdrant is already running on port 6333"
else
    echo "📦 Starting Qdrant container..."
    
    # Start Qdrant using Docker
    docker run -d \
        --name qdrant-slavik \
        -p 6333:6333 \
        -p 6334:6334 \
        -v $(pwd)/qdrant_storage:/qdrant/storage:z \
        qdrant/qdrant:latest
    
    # Wait for Qdrant to be ready
    echo "⏳ Waiting for Qdrant to be ready..."
    for i in {1..30}; do
        if curl -s http://localhost:6333/health > /dev/null 2>&1; then
            echo "✅ Qdrant is ready!"
            break
        fi
        sleep 2
    done
fi

# Create collection if it doesn't exist
echo "🗂️ Creating slavik_memory collection..."
curl -X PUT "http://localhost:6333/collections/slavik_memory" \
    -H "Content-Type: application/json" \
    -d '{
        "vectors": {
            "size": 1536,
            "distance": "Cosine"
        }
    }' > /dev/null 2>&1

echo "✅ Qdrant initialization complete!"