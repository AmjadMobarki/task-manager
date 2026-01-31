import { Router } from 'express';
import * as memberService from '../services/memberService.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

// GET /api/boards/:boardId/members - Get board members
router.get('/boards/:boardId/members', async (req, res) => {
  try {
    const members = await memberService.getBoardMembers(req.params.boardId, req.user.id);
    res.json(members);
  } catch (error) {
    console.error('Error fetching members:', error);
    if (error.message === 'Board not found') {
      return res.status(404).json({ error: 'Board not found' });
    }
    res.status(500).json({ error: 'Failed to fetch members' });
  }
});

// POST /api/boards/:boardId/members - Add board member
router.post('/boards/:boardId/members', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    const member = await memberService.addBoardMember(req.params.boardId, email, req.user.id);
    res.status(201).json(member);
  } catch (error) {
    console.error('Error adding member:', error);
    if (error.message.includes('not found') || error.message.includes('not the owner')) {
      return res.status(404).json({ error: error.message });
    }
    if (error.message.includes('already')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to add member' });
  }
});

// DELETE /api/boards/:boardId/members/:userId - Remove board member
router.delete('/boards/:boardId/members/:userId', async (req, res) => {
  try {
    await memberService.removeBoardMember(req.params.boardId, req.params.userId, req.user.id);
    res.status(204).send();
  } catch (error) {
    console.error('Error removing member:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to remove member' });
  }
});

// POST /api/tasks/:taskId/assignees - Assign user to task
router.post('/tasks/:taskId/assignees', async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }
    const assignment = await memberService.assignTask(req.params.taskId, userId, req.user.id);
    res.status(201).json(assignment);
  } catch (error) {
    console.error('Error assigning task:', error);
    if (error.message.includes('not found') || error.message === 'Access denied') {
      return res.status(404).json({ error: error.message });
    }
    if (error.message.includes('already') || error.message.includes('not a board member')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to assign task' });
  }
});

// DELETE /api/tasks/:taskId/assignees/:userId - Unassign user from task
router.delete('/tasks/:taskId/assignees/:userId', async (req, res) => {
  try {
    await memberService.unassignTask(req.params.taskId, req.params.userId, req.user.id);
    res.status(204).send();
  } catch (error) {
    console.error('Error unassigning task:', error);
    if (error.message.includes('not found') || error.message === 'Access denied') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to unassign task' });
  }
});

// GET /api/tasks/:taskId/assignees - Get task assignees
router.get('/tasks/:taskId/assignees', async (req, res) => {
  try {
    const assignees = await memberService.getTaskAssignees(req.params.taskId, req.user.id);
    res.json(assignees);
  } catch (error) {
    console.error('Error fetching assignees:', error);
    if (error.message.includes('not found') || error.message === 'Access denied') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to fetch assignees' });
  }
});

export default router;
