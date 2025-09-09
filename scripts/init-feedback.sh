#!/bin/bash

# 🔧 FEEDBACK SYSTEM INITIALIZATION SCRIPT

echo "🧠 Initializing Feedback Learning System..."

# Wait for backend to be ready
echo "⏳ Waiting for backend to be available..."
for i in {1..30}; do
    if curl -s http://localhost:3000/health > /dev/null 2>&1; then
        echo "✅ Backend is available!"
        break
    fi
    sleep 2
done

# Initialize feedback system
echo "🚀 Initializing feedback system..."
curl -X POST "http://localhost:3000/api/feedback-system/initialize" \
    -H "Content-Type: application/json" \
    -d '{"enableDebug": true}' \
    -s > /dev/null

# Check system health
echo "🔍 Checking feedback system health..."
HEALTH_RESPONSE=$(curl -s "http://localhost:3000/api/feedback-system/health")

if echo "$HEALTH_RESPONSE" | grep -q '"success":true'; then
    echo "✅ Feedback system is healthy!"
else
    echo "⚠️ Feedback system may have issues, but continuing..."
fi

# Get current stats
echo "📊 Current learning statistics:"
curl -s "http://localhost:3000/api/feedback-system/stats" | \
    jq -r '.systemStats.learningStats | "Total Feedback: \(.totalFeedback), Average Rating: \(.averageRating)"' 2>/dev/null || \
    echo "Stats not available yet"

echo "✅ Feedback system initialization complete!"