# KiloCode Project Map

## Core Idea

KiloCode is a self-improving AI system that learns from every interaction. It uses a sophisticated feedback loop and a unified memory system to continuously enhance its problem-solving capabilities.

## Key Systems

### 1. Unified Memory System (`UnifiedMemorySystem.ts`)

- **Purpose**: A centralized system for storing and retrieving memories from PostgreSQL and Qdrant.
- **Key Features**:
  - `save`: Stores new memories.
  - `search`: Finds relevant memories.
  - `retrieveContext`: Gathers context for new tasks.

### 2. Plan/Act/Supervise Architecture

- **`Orchestrator.ts`**: Manages the entire task execution flow.
- **`Planner.ts`**: Creates a step-by-step plan to solve a task.
- **`Worker.ts`**: Executes the plan using a registry of tools.
- **`Supervisor.ts`**: Evaluates the outcome and provides feedback for replanning if necessary.

### 3. Tool Registry (`ToolRegistry.ts` & `ToolExecutor.ts`)

- **Purpose**: A flexible system for adding and executing tools.
- **Key Tools**:
  - `FileSystemTool`: For file operations.
  - *More tools can be added as needed.*

### 4. Feedback System (`FeedbackService.ts`)

- **Purpose**: Gathers and analyzes user feedback to improve the system.
- **Key Features**:
  - `processFeedback`: Analyzes feedback and stores it in memory.
  - `getStatistics`: Provides insights into system performance.

## Frontend

- **`ChatInterface.tsx`**: The main user interface for interacting with the AI.
- **`Toolbar.tsx`**: Provides controls for switching modes (Plan/Act), selecting models, and other actions.
- **`use-api.ts`**: A custom hook for making API calls to the backend.

## Data Flow

1.  **User Input**: The user sends a message through the `ChatInterface`.
2.  **Mode Selection**: The user selects a mode (e.g., 'Act').
3.  **API Call**: The frontend sends the request to the backend.
4.  **Orchestration**: The `Orchestrator` receives the task and starts the Plan/Act/Supervise cycle.
5.  **Memory Retrieval**: The `Planner` retrieves context from the `UnifiedMemorySystem`.
6.  **Plan Creation**: The `Planner` creates a plan.
7.  **Execution**: The `Worker` executes the plan using the `ToolRegistry`.
8.  **Supervision**: The `Supervisor` evaluates the result.
9.  **Feedback Loop**: If the task fails, the `Orchestrator` uses the feedback to create a new plan.
10. **Memory Storage**: The final result is stored in the `UnifiedMemorySystem`.
11. **Response**: The final answer is sent back to the user.
