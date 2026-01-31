import { Router } from 'express';
import * as boardService from '../services/boardService.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

// GET /api/boards - List all boards
router.get('/', async (req, res) => {
  try {
    const boards = await boardService.getAllBoards(req.user.id);
    res.json(boards);
  } catch (error) {
    console.error('Error fetching boards:', error);
    res.status(500).json({ error: 'Failed to fetch boards' });
  }
});

// GET /api/boards/:id - Get board with lists and cards
router.get('/:id', async (req, res) => {
  try {
    const board = await boardService.getBoardById(req.params.id, req.user.id);
    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }
    res.json(board);
  } catch (error) {
    console.error('Error fetching board:', error);
    res.status(500).json({ error: 'Failed to fetch board' });
  }
});

// POST /api/boards - Create board (with default lists)
router.post('/', async (req, res) => {
  try {
    const board = await boardService.createBoard(req.body, req.user.id);
    res.status(201).json(board);
  } catch (error) {
    console.error('Error creating board:', error);
    res.status(500).json({ error: 'Failed to create board' });
  }
});

// PUT /api/boards/:id - Update board
router.put('/:id', async (req, res) => {
  try {
    const board = await boardService.updateBoard(req.params.id, req.body, req.user.id);
    res.json(board);
  } catch (error) {
    console.error('Error updating board:', error);
    if (error.message === 'Board not found') {
      return res.status(404).json({ error: 'Board not found' });
    }
    res.status(500).json({ error: 'Failed to update board' });
  }
});

// DELETE /api/boards/:id - Delete board
router.delete('/:id', async (req, res) => {
  try {
    await boardService.deleteBoard(req.params.id, req.user.id);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting board:', error);
    if (error.message === 'Board not found') {
      return res.status(404).json({ error: 'Board not found' });
    }
    res.status(500).json({ error: 'Failed to delete board' });
  }
});

export default router;
