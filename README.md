# Task Manager with AI Suggestions

A web-based task management application with local LLM integration (Ollama) for intelligent task suggestions including task breakdown, priority scheduling, and smart categorization.

## Prerequisites

- Node.js 18+
- Ollama installed with a model (e.g., `ollama pull llama3.2`)

## Project Structure

```
task-manager/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # UI components
│   │   ├── hooks/          # Custom hooks
│   │   ├── services/       # API calls
│   │   └── App.jsx
│   └── package.json
├── server/                 # Express backend
│   ├── src/
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   ├── ai/             # Ollama integration
│   │   └── index.js
│   ├── prisma/
│   │   └── schema.prisma
│   └── package.json
└── README.md
```

## Setup

### 1. Install Dependencies

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Initialize Database

```bash
cd server
npx prisma generate
npx prisma db push
```

### 3. Start Ollama (for AI features)

```bash
ollama serve
```

Make sure you have a model installed:
```bash
ollama pull llama3.2
```

### 4. Start the Application

In one terminal:
```bash
cd server
npm run dev
```

In another terminal:
```bash
cd client
npm run dev
```

The application will be available at `http://localhost:5173`

## Features

### Task Management
- Create, edit, and delete tasks
- Set priority (Low, Medium, High, Urgent)
- Track status (To Do, In Progress, Completed)
- Organize with categories
- Set due dates
- Create subtasks

### AI Features (requires Ollama)
- **Task Breakdown**: Automatically suggests subtasks for complex tasks
- **Priority Suggestion**: AI analyzes task content and workload to suggest priority and due date
- **Smart Categories**: Auto-categorizes tasks based on content

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/tasks | List all tasks |
| POST | /api/tasks | Create task |
| PUT | /api/tasks/:id | Update task |
| DELETE | /api/tasks/:id | Delete task |
| GET | /api/tasks/categories | Get all categories |
| GET | /api/ai/health | Check Ollama connection |
| POST | /api/ai/breakdown | Get subtask suggestions |
| POST | /api/ai/prioritize | Get priority/date suggestion |
| POST | /api/ai/categorize | Get category suggestion |

## Environment Variables

### Server
- `PORT`: Server port (default: 3001)
- `OLLAMA_URL`: Ollama API URL (default: http://localhost:11434)
- `OLLAMA_MODEL`: Model to use (default: llama3.2)

## Tech Stack

### Frontend
- React 18 with Vite
- Tailwind CSS
- React Query (TanStack Query)

### Backend
- Node.js with Express.js
- Prisma ORM
- SQLite database

### AI Integration
- Ollama (local LLM)
