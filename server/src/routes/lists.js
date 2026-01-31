import { Router } from 'express';
import * as listService from '../services/listService.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

// POST /api/lists - Create list
router.post('/', async (req, res) => {
  try {
    const list = await listService.createList(req.body, req.user.id);
    res.status(201).json(list);
  } catch (error) {
    console.error('Error creating list:', error);
    if (error.message === 'Board not found') {
      return res.status(404).json({ error: 'Board not found' });
    }
    res.status(500).json({ error: 'Failed to create list' });
  }
});

// PUT /api/lists/reorder - Reorder lists
router.put('/reorder', async (req, res) => {
  try {
    const { boardId, listIds } = req.body;
    const lists = await listService.reorderLists(boardId, listIds, req.user.id);
    res.json(lists);
  } catch (error) {
    console.error('Error reordering lists:', error);
    if (error.message === 'Board not found') {
      return res.status(404).json({ error: 'Board not found' });
    }
    res.status(500).json({ error: 'Failed to reorder lists' });
  }
});

// PUT /api/lists/:id - Update list
router.put('/:id', async (req, res) => {
  try {
    const list = await listService.updateList(req.params.id, req.body, req.user.id);
    res.json(list);
  } catch (error) {
    console.error('Error updating list:', error);
    if (error.message === 'List not found') {
      return res.status(404).json({ error: 'List not found' });
    }
    res.status(500).json({ error: 'Failed to update list' });
  }
});

// DELETE /api/lists/:id - Delete list
router.delete('/:id', async (req, res) => {
  try {
    await listService.deleteList(req.params.id, req.user.id);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting list:', error);
    if (error.message === 'List not found') {
      return res.status(404).json({ error: 'List not found' });
    }
    res.status(500).json({ error: 'Failed to delete list' });
  }
});

export default router;
