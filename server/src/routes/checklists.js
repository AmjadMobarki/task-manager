import { Router } from 'express';
import * as checklistService from '../services/checklistService.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

// GET /api/tasks/:taskId/checklists - Get task checklists
router.get('/tasks/:taskId/checklists', async (req, res) => {
  try {
    const checklists = await checklistService.getChecklists(req.params.taskId, req.user.id);
    res.json(checklists);
  } catch (error) {
    console.error('Error fetching checklists:', error);
    if (error.message.includes('not found') || error.message === 'Access denied') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to fetch checklists' });
  }
});

// POST /api/tasks/:taskId/checklists - Create checklist
router.post('/tasks/:taskId/checklists', async (req, res) => {
  try {
    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }
    const checklist = await checklistService.createChecklist(req.params.taskId, title, req.user.id);
    res.status(201).json(checklist);
  } catch (error) {
    console.error('Error creating checklist:', error);
    if (error.message.includes('not found') || error.message === 'Access denied') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to create checklist' });
  }
});

// PUT /api/checklists/:id - Update checklist
router.put('/checklists/:id', async (req, res) => {
  try {
    const checklist = await checklistService.updateChecklist(req.params.id, req.body, req.user.id);
    res.json(checklist);
  } catch (error) {
    console.error('Error updating checklist:', error);
    if (error.message.includes('not found') || error.message === 'Access denied') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to update checklist' });
  }
});

// DELETE /api/checklists/:id - Delete checklist
router.delete('/checklists/:id', async (req, res) => {
  try {
    await checklistService.deleteChecklist(req.params.id, req.user.id);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting checklist:', error);
    if (error.message.includes('not found') || error.message === 'Access denied') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to delete checklist' });
  }
});

// POST /api/checklists/:id/items - Add checklist item
router.post('/checklists/:id/items', async (req, res) => {
  try {
    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }
    const item = await checklistService.addChecklistItem(req.params.id, title, req.user.id);
    res.status(201).json(item);
  } catch (error) {
    console.error('Error adding checklist item:', error);
    if (error.message.includes('not found') || error.message === 'Access denied') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to add checklist item' });
  }
});

// PUT /api/checklist-items/:id - Update checklist item
router.put('/checklist-items/:id', async (req, res) => {
  try {
    const item = await checklistService.updateChecklistItem(req.params.id, req.body, req.user.id);
    res.json(item);
  } catch (error) {
    console.error('Error updating checklist item:', error);
    if (error.message.includes('not found') || error.message === 'Access denied') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to update checklist item' });
  }
});

// PUT /api/checklist-items/:id/toggle - Toggle checklist item
router.put('/checklist-items/:id/toggle', async (req, res) => {
  try {
    const item = await checklistService.toggleChecklistItem(req.params.id, req.user.id);
    res.json(item);
  } catch (error) {
    console.error('Error toggling checklist item:', error);
    if (error.message.includes('not found') || error.message === 'Access denied') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to toggle checklist item' });
  }
});

// DELETE /api/checklist-items/:id - Delete checklist item
router.delete('/checklist-items/:id', async (req, res) => {
  try {
    await checklistService.deleteChecklistItem(req.params.id, req.user.id);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting checklist item:', error);
    if (error.message.includes('not found') || error.message === 'Access denied') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to delete checklist item' });
  }
});

export default router;
