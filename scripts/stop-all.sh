#!/bin/bash

# 🛑 STOP ALL SERVICES SCRIPT

echo "🛑 Stopping all AI Chat services..."

# Stop Node.js processes
echo "🔴 Stopping Node.js processes..."
pkill -f "node.*backend" 2>/dev/null || true
pkill -f "node.*frontend" 2>/dev/null || true
pkill -f "ts-node" 2>/dev/null || true
pkill -f "next dev" 2>/dev/null || true
pkill -f "nodemon" 2>/dev/null || true

# Stop Qdrant container
echo "🔴 Stopping Qdrant container..."
docker stop qdrant-slavik 2>/dev/null || true
docker rm qdrant-slavik 2>/dev/null || true

# Wait a moment for processes to stop
sleep 2

# Check if ports are free
echo "🔍 Checking if ports are free..."
if lsof -i :3000 > /dev/null 2>&1; then
    echo "⚠️ Port 3000 still in use"
    lsof -i :3000
else
    echo "✅ Port 3000 is free"
fi

if lsof -i :3001 > /dev/null 2>&1; then
    echo "⚠️ Port 3001 still in use"
    lsof -i :3001
else
    echo "✅ Port 3001 is free"
fi

if lsof -i :6333 > /dev/null 2>&1; then
    echo "⚠️ Port 6333 still in use"
    lsof -i :6333
else
    echo "✅ Port 6333 is free"
fi

echo "✅ All services stopped!"