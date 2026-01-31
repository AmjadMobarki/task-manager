import { Router } from 'express';
import * as taskService from '../services/taskService.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

// GET /api/tasks/categories - Get all categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await taskService.getCategories(req.user.id);
    res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// PUT /api/tasks/reorder - Reorder cards in list
router.put('/reorder', async (req, res) => {
  try {
    const { listId, taskIds } = req.body;
    const tasks = await taskService.reorderTasks(listId, taskIds, req.user.id);
    res.json(tasks);
  } catch (error) {
    console.error('Error reordering tasks:', error);
    if (error.message === 'List not found') {
      return res.status(404).json({ error: 'List not found' });
    }
    res.status(500).json({ error: 'Failed to reorder tasks' });
  }
});

// GET /api/tasks/:id - Get single task
router.get('/:id', async (req, res) => {
  try {
    const task = await taskService.getTaskById(req.params.id, req.user.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json(task);
  } catch (error) {
    console.error('Error fetching task:', error);
    res.status(500).json({ error: 'Failed to fetch task' });
  }
});

// POST /api/tasks - Create task
router.post('/', async (req, res) => {
  try {
    if (!req.body.listId) {
      return res.status(400).json({ error: 'listId is required' });
    }
    const task = await taskService.createTask(req.body, req.user.id);
    res.status(201).json(task);
  } catch (error) {
    console.error('Error creating task:', error);
    if (error.message === 'List not found') {
      return res.status(404).json({ error: 'List not found' });
    }
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// PUT /api/tasks/:id/move - Move card to another list
router.put('/:id/move', async (req, res) => {
  try {
    const { listId, position } = req.body;
    if (!listId || position === undefined) {
      return res.status(400).json({ error: 'listId and position are required' });
    }
    const task = await taskService.moveTask(req.params.id, listId, position, req.user.id);
    res.json(task);
  } catch (error) {
    console.error('Error moving task:', error);
    if (error.message === 'Task not found' || error.message === 'Target list not found') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to move task' });
  }
});

// PUT /api/tasks/:id - Update task
router.put('/:id', async (req, res) => {
  try {
    const task = await taskService.updateTask(req.params.id, req.body, req.user.id);
    res.json(task);
  } catch (error) {
    console.error('Error updating task:', error);
    if (error.message === 'Task not found') {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// DELETE /api/tasks/:id - Delete task
router.delete('/:id', async (req, res) => {
  try {
    await taskService.deleteTask(req.params.id, req.user.id);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting task:', error);
    if (error.message === 'Task not found') {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

export default router;
