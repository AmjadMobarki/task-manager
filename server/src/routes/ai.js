import { Router } from 'express';
import * as ollama from '../ai/ollama.js';
import * as taskService from '../services/taskService.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// GET /api/ai/health - Check Ollama connection (public)
router.get('/health', async (req, res) => {
  const isHealthy = await ollama.checkOllamaHealth();
  res.json({
    status: isHealthy ? 'connected' : 'disconnected',
    message: isHealthy
      ? 'Ollama is running'
      : 'Ollama is not running. Please start it with: ollama serve'
  });
});

// Protected routes
router.use(authenticate);

// POST /api/ai/breakdown - Get subtask suggestions
router.post('/breakdown', async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Task title is required' });
    }

    const subtasks = await ollama.breakdownTask(title, description);
    res.json({ subtasks });
  } catch (error) {
    console.error('Error breaking down task:', error);
    res.status(500).json({
      error: 'Failed to generate subtask suggestions',
      details: error.message
    });
  }
});

// POST /api/ai/prioritize - Get priority and scheduling suggestion
router.post('/prioritize', async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Task title is required' });
    }

    const existingTasks = await taskService.getTasksForContext(req.user.id);
    const suggestion = await ollama.suggestPriority(title, description, existingTasks);
    res.json(suggestion);
  } catch (error) {
    console.error('Error suggesting priority:', error);
    res.status(500).json({
      error: 'Failed to generate priority suggestion',
      details: error.message
    });
  }
});

// POST /api/ai/categorize - Get category suggestion
router.post('/categorize', async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Task title is required' });
    }

    const existingCategories = await taskService.getCategories(req.user.id);
    const suggestion = await ollama.suggestCategory(title, description, existingCategories);
    res.json(suggestion);
  } catch (error) {
    console.error('Error suggesting category:', error);
    res.status(500).json({
      error: 'Failed to generate category suggestion',
      details: error.message
    });
  }
});

export default router;
