import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
const prisma = new PrismaClient();

// Get dashboard statistics
router.get('/stats', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get all boards for user
    const boards = await prisma.board.findMany({
      where: {
        OR: [
          { userId },
          { members: { some: { userId } } }
        ]
      },
      include: {
        lists: {
          include: {
            tasks: {
              include: {
                checklists: {
                  include: {
                    items: true
                  }
                }
              }
            }
          }
        }
      }
    });

    // Calculate statistics
    const totalBoards = boards.length;
    let totalLists = 0;
    let totalTasks = 0;
    let tasksByPriority = { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 };
    let overdueTasks = 0;
    let completedChecklistItems = 0;
    let totalChecklistItems = 0;
    let tasksCreatedByDay = {};
    let tasksByCategory = {};

    const now = new Date();

    boards.forEach(board => {
      totalLists += board.lists.length;

      board.lists.forEach(list => {
        totalTasks += list.tasks.length;

        list.tasks.forEach(task => {
          // Count by priority
          if (task.priority && tasksByPriority[task.priority] !== undefined) {
            tasksByPriority[task.priority]++;
          }

          // Count overdue tasks
          if (task.dueDate && new Date(task.dueDate) < now) {
            overdueTasks++;
          }

          // Count checklist items
          task.checklists?.forEach(checklist => {
            checklist.items?.forEach(item => {
              totalChecklistItems++;
              if (item.isCompleted) {
                completedChecklistItems++;
              }
            });
          });

          // Tasks by creation date (last 7 days)
          const createdDate = new Date(task.createdAt).toISOString().split('T')[0];
          tasksCreatedByDay[createdDate] = (tasksCreatedByDay[createdDate] || 0) + 1;

          // Tasks by category
          if (task.category) {
            tasksByCategory[task.category] = (tasksByCategory[task.category] || 0) + 1;
          }
        });
      });
    });

    // Get last 7 days for chart
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      last7Days.push({
        date: dateStr,
        count: tasksCreatedByDay[dateStr] || 0
      });
    }

    // Convert tasksByCategory to array
    const categoryData = Object.entries(tasksByCategory).map(([name, count]) => ({
      name,
      count
    }));

    res.json({
      overview: {
        totalBoards,
        totalLists,
        totalTasks,
        overdueTasks,
        checklistProgress: {
          completed: completedChecklistItems,
          total: totalChecklistItems,
          percentage: totalChecklistItems > 0
            ? Math.round((completedChecklistItems / totalChecklistItems) * 100)
            : 0
        }
      },
      tasksByPriority: [
        { name: 'Low', value: tasksByPriority.LOW, color: '#22c55e' },
        { name: 'Medium', value: tasksByPriority.MEDIUM, color: '#eab308' },
        { name: 'High', value: tasksByPriority.HIGH, color: '#f97316' },
        { name: 'Urgent', value: tasksByPriority.URGENT, color: '#ef4444' }
      ],
      tasksOverTime: last7Days,
      tasksByCategory: categoryData
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
});

export default router;
