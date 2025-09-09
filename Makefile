# 🚀 AI CHAT CLEAN - MAKEFILE
# Автоматизация запуска всех сервисов

.PHONY: help up down status logs clean install test

# Default target
help:
	@echo "🚀 AI Chat Clean - Available Commands:"
	@echo ""
	@echo "  make up      - Start all services (Qdrant + Backend + Frontend + Feedback)"
	@echo "  make down    - Stop all services"
	@echo "  make status  - Check status of all services"
	@echo "  make logs    - Show logs from all services"
	@echo "  make clean   - Clean all data and containers"
	@echo "  make install - Install all dependencies"
	@echo "  make test    - Run system tests"
	@echo ""

# Start all services
up:
	@echo "🚀 Starting AI Chat Clean system..."
	@chmod +x scripts/*.sh
	@./scripts/init-qdrant.sh
	@sleep 3
	@./scripts/init-backend.sh
	@sleep 5
	@./scripts/init-frontend.sh
	@sleep 3
	@./scripts/init-feedback.sh
	@echo ""
	@echo "🎉 System is ready!"
	@echo "📱 Frontend: http://localhost:3001"
	@echo "🔧 Backend:  http://localhost:3000"
	@echo "🗂️ Qdrant:   http://localhost:6333"
	@echo ""

# Stop all services
down:
	@echo "🛑 Stopping AI Chat Clean system..."
	@chmod +x scripts/stop-all.sh
	@./scripts/stop-all.sh

# Check status of all services
status:
	@echo "📊 AI Chat Clean - System Status:"
	@echo ""
	@echo -n "🗂️ Qdrant (6333):  "
	@curl -s http://localhost:6333/health > /dev/null 2>&1 && echo "✅ Running" || echo "❌ Stopped"
	@echo -n "🔧 Backend (3000): "
	@curl -s http://localhost:3000/health > /dev/null 2>&1 && echo "✅ Running" || echo "❌ Stopped"
	@echo -n "📱 Frontend (3001): "
	@curl -s http://localhost:3001 > /dev/null 2>&1 && echo "✅ Running" || echo "❌ Stopped"
	@echo ""
	@echo "📈 Learning Statistics:"
	@curl -s "http://localhost:3000/api/feedback-system/stats" 2>/dev/null | \
		jq -r '.systemStats.learningStats | "   Total Feedback: \(.totalFeedback), Average Rating: \(.averageRating)"' 2>/dev/null || \
		echo "   Stats not available"
	@echo ""

# Show logs (simplified - just check processes)
logs:
	@echo "📋 Active AI Chat processes:"
	@ps aux | grep -E "(node|qdrant)" | grep -v grep || echo "No processes found"

# Clean all data
clean: down
	@echo "🧹 Cleaning AI Chat Clean system..."
	@docker volume rm qdrant-slavik-data 2>/dev/null || true
	@rm -rf qdrant_storage 2>/dev/null || true
	@rm -rf backend/node_modules 2>/dev/null || true
	@rm -rf frontend/node_modules 2>/dev/null || true
	@echo "✅ Cleanup complete!"

# Install dependencies
install:
	@echo "📦 Installing AI Chat Clean dependencies..."
	@cd backend && npm install
	@cd frontend && npm install
	@echo "✅ Dependencies installed!"

# Run system tests
test:
	@echo "🧪 Running AI Chat Clean tests..."
	@echo ""
	@echo "Testing backend health..."
	@curl -s http://localhost:3000/health | jq '.' || echo "Backend not responding"
	@echo ""
	@echo "Testing feedback system..."
	@curl -X POST "http://localhost:3000/api/feedback-system/test/chat" \
		-H "Content-Type: application/json" \
		-d '{"query": "Test message"}' \
		-s | jq '.success' || echo "Feedback test failed"
	@echo ""
	@echo "Testing Qdrant..."
	@curl -s http://localhost:6333/collections/slavik_memory | jq '.result.status' || echo "Qdrant test failed"
	@echo ""
	@echo "✅ Tests complete!"

# Quick restart
restart: down
	@sleep 2
	@make up