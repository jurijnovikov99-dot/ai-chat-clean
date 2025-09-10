.PHONY: help install up down status logs clean restart test build
.DEFAULT_GOAL := help

# Colors for output
GREEN := \033[32m
YELLOW := \033[33m
RED := \033[31m
BLUE := \033[34m
NC := \033[0m # No Color

help: ## Show this help message
	@echo "$(GREEN)AI Chat Clean - Available Commands:$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "$(BLUE)%-15s$(NC) %s\n", $$1, $$2}'
	@echo ""
	@echo "$(YELLOW)Service URLs:$(NC)"
	@echo "  Frontend:    http://localhost:3001"
	@echo "  Backend:     http://localhost:3000"
	@echo "  Chat UI:     http://localhost:3002"
	@echo "  Qdrant:      http://localhost:6333"
	@echo "  MeiliSearch: http://localhost:7700"
	@echo "  MongoDB:     mongodb://localhost:27017"

install: ## Install all dependencies (frontend + backend)
	@echo "$(GREEN)Installing dependencies...$(NC)"
	@cd backend && npm install
	@cd frontend && npm install
	@echo "$(GREEN)✓ All dependencies installed$(NC)"

build: ## Build all services
	@echo "$(GREEN)Building services...$(NC)"
	@cd backend && npm run build
	@cd frontend && npm run build
	@echo "$(GREEN)✓ All services built$(NC)"

up: ## Start all services with Docker Compose
	@echo "$(GREEN)Starting AI Chat services...$(NC)"
	@docker-compose up -d --build
	@echo "$(GREEN)✓ Services started$(NC)"
	@echo ""
	@echo "$(YELLOW)Services are starting up...$(NC)"
	@echo "Frontend:    http://localhost:3001"
	@echo "Backend:     http://localhost:3000"
	@echo "Chat UI:     http://localhost:3002"
	@echo "MeiliSearch: http://localhost:7700"

up-logs: ## Start all services and show logs
	@echo "$(GREEN)Starting AI Chat services with logs...$(NC)"
	@docker-compose up --build

down: ## Stop all services
	@echo "$(YELLOW)Stopping AI Chat services...$(NC)"
	@docker-compose down
	@echo "$(GREEN)✓ Services stopped$(NC)"

status: ## Check service status
	@echo "$(GREEN)AI Chat Services Status:$(NC)"
	@docker-compose ps

logs: ## Show logs for all services
	@docker-compose logs -f

logs-backend: ## Show backend logs only
	@docker-compose logs -f backend

logs-frontend: ## Show frontend logs only
	@docker-compose logs -f frontend

logs-chat: ## Show chat-ui logs only
	@docker-compose logs -f chat-ui

logs-search: ## Show MeiliSearch logs only
	@docker-compose logs -f meilisearch

restart: ## Restart all services
	@echo "$(YELLOW)Restarting AI Chat services...$(NC)"
	@make down
	@make up
	@echo "$(GREEN)✓ Services restarted$(NC)"

restart-backend: ## Restart only backend service
	@echo "$(YELLOW)Restarting backend...$(NC)"
	@docker-compose restart backend
	@echo "$(GREEN)✓ Backend restarted$(NC)"

restart-frontend: ## Restart only frontend service
	@echo "$(YELLOW)Restarting frontend...$(NC)"
	@docker-compose restart frontend
	@echo "$(GREEN)✓ Frontend restarted$(NC)"

clean: ## Stop services and remove containers, volumes, and node_modules
	@echo "$(RED)Cleaning up AI Chat environment...$(NC)"
	@docker-compose down -v --remove-orphans
	@docker system prune -f
	@if [ -d "backend/node_modules" ]; then rm -rf backend/node_modules; fi
	@if [ -d "frontend/node_modules" ]; then rm -rf frontend/node_modules; fi
	@echo "$(GREEN)✓ Environment cleaned$(NC)"

clean-volumes: ## Remove Docker volumes only (keeps containers)
	@echo "$(YELLOW)Removing Docker volumes...$(NC)"
	@docker-compose down -v
	@echo "$(GREEN)✓ Volumes removed$(NC)"

reset-db: ## Reset MeiliSearch database
	@echo "$(YELLOW)Resetting MeiliSearch database...$(NC)"
	@docker-compose stop meilisearch
	@docker volume rm ai-chat-clean_meili-data 2>/dev/null || true
	@docker-compose start meilisearch
	@echo "$(GREEN)✓ MeiliSearch database reset$(NC)"

test: ## Run basic system tests
	@echo "$(GREEN)Running basic tests...$(NC)"
	@echo "Testing backend health..."
	@timeout 10 bash -c 'until curl -s http://localhost:3000/health >/dev/null; do sleep 1; done' || echo "$(RED)Backend not responding$(NC)"
	@echo "Testing MeiliSearch health..."
	@timeout 10 bash -c 'until curl -s http://localhost:7700/health >/dev/null; do sleep 1; done' || echo "$(RED)MeiliSearch not responding$(NC)"
	@echo "$(GREEN)✓ Basic tests completed$(NC)"

dev-backend: ## Start backend in development mode
	@echo "$(GREEN)Starting backend in development mode...$(NC)"
	@cd backend && npm run dev

dev-frontend: ## Start frontend in development mode
	@echo "$(GREEN)Starting frontend in development mode...$(NC)"
	@cd frontend && npm run dev

shell-backend: ## Open shell in backend container
	@docker-compose exec backend /bin/bash

shell-mongo: ## Open MongoDB shell
	@docker-compose exec chat-mongo mongo

backup-mongo: ## Backup MongoDB data
	@echo "$(GREEN)Backing up MongoDB...$(NC)"
	@mkdir -p ./backups
	@docker-compose exec -T chat-mongo mongodump --archive --gzip | cat > ./backups/mongo-backup-$(shell date +%Y%m%d-%H%M%S).gz
	@echo "$(GREEN)✓ MongoDB backup created$(NC)"

backup-meili: ## Backup MeiliSearch data
	@echo "$(GREEN)Creating MeiliSearch dump...$(NC)"
	@mkdir -p ./dumps
	@curl -X POST 'http://localhost:7700/dumps' -H 'Authorization: Bearer fancy_master_key'
	@echo "$(GREEN)✓ MeiliSearch dump initiated$(NC)"

update: ## Update all Docker images
	@echo "$(GREEN)Updating Docker images...$(NC)"
	@docker-compose pull
	@echo "$(GREEN)✓ Images updated$(NC)"

check-env: ## Check environment variables
	@echo "$(GREEN)Checking environment variables...$(NC)"
	@if [ -f backend/.env ]; then echo "✓ Backend .env exists"; else echo "$(RED)✗ Backend .env missing$(NC)"; fi
	@if [ -f frontend/.env.local ]; then echo "✓ Frontend .env.local exists"; else echo "$(RED)✗ Frontend .env.local missing$(NC)"; fi
	@if [ -f env/.env.local ]; then echo "✓ Chat UI .env.local exists"; else echo "$(RED)✗ Chat UI .env.local missing$(NC)"; fi