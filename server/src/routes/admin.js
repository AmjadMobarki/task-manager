import express from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();
const prisma = new PrismaClient();

// All admin routes require authentication AND admin role
router.use(authenticate);
router.use(requireAdmin);

// Helper to log activity
async function logActivity(action, entity, entityId, userId, userEmail, details, ipAddress) {
  try {
    await prisma.activityLog.create({
      data: { action, entity, entityId, userId, userEmail, details, ipAddress }
    });
  } catch (error) {
    console.error('Failed to log activity:', error);
  }
}

// ==================== SETTINGS ====================

// Get all settings
router.get('/settings', async (req, res) => {
  try {
    const settings = await prisma.appSettings.findMany({
      orderBy: { category: 'asc' }
    });

    // Group by category
    const grouped = settings.reduce((acc, setting) => {
      if (!acc[setting.category]) acc[setting.category] = {};
      acc[setting.category][setting.key] = setting.value;
      return acc;
    }, {});

    res.json(grouped);
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// Update settings
router.put('/settings', async (req, res) => {
  try {
    const { settings } = req.body;

    for (const [category, values] of Object.entries(settings)) {
      for (const [key, value] of Object.entries(values)) {
        await prisma.appSettings.upsert({
          where: { key },
          update: { value: String(value), category },
          create: { key, value: String(value), category }
        });
      }
    }

    await logActivity('UPDATE', 'settings', null, req.user.id, req.user.email, 'Settings updated', req.ip);
    res.json({ message: 'Settings updated successfully' });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// Get Active Directory settings
router.get('/settings/ad', async (req, res) => {
  try {
    const adSettings = await prisma.appSettings.findMany({
      where: { category: 'active_directory' }
    });

    const settings = adSettings.reduce((acc, s) => {
      acc[s.key] = s.value;
      return acc;
    }, {});

    res.json(settings);
  } catch (error) {
    console.error('Get AD settings error:', error);
    res.status(500).json({ error: 'Failed to fetch AD settings' });
  }
});

// Test Active Directory connection
router.post('/settings/ad/test', async (req, res) => {
  try {
    const { server, port, baseDN, username, password } = req.body;

    // In a real implementation, you would test the LDAP connection here
    // For now, we'll simulate a successful connection
    await logActivity('TEST', 'active_directory', null, req.user.id, req.user.email,
      `AD connection test to ${server}`, req.ip);

    res.json({
      success: true,
      message: 'Connection successful (simulated)',
      details: { server, port, baseDN }
    });
  } catch (error) {
    console.error('AD test error:', error);
    res.status(500).json({ error: 'Connection test failed' });
  }
});

// ==================== USER MANAGEMENT ====================

// Get all users
router.get('/users', async (req, res) => {
  try {
    const { search, role, status, page = 1, limit = 20 } = req.query;

    const where = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } }
      ];
    }
    if (role) where.role = role;
    if (status === 'active') where.isActive = true;
    if (status === 'inactive') where.isActive = false;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          lastLogin: true,
          createdAt: true,
          _count: {
            select: {
              boards: true,
              assignedTasks: true
            }
          }
        },
        skip: (page - 1) * limit,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where })
    ]);

    res.json({
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Create user
router.post('/users', async (req, res) => {
  try {
    const { email, password, name, role = 'USER' } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, password: hashedPassword, name, role },
      select: { id: true, email: true, name: true, role: true, createdAt: true }
    });

    await logActivity('CREATE', 'user', user.id, req.user.id, req.user.email,
      `Created user: ${email}`, req.ip);

    res.status(201).json(user);
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Update user
router.put('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role, isActive, password } = req.body;

    const data = {};
    if (name) data.name = name;
    if (email) data.email = email;
    if (role) data.role = role;
    if (typeof isActive === 'boolean') data.isActive = isActive;
    if (password) data.password = await bcrypt.hash(password, 10);

    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, email: true, name: true, role: true, isActive: true }
    });

    await logActivity('UPDATE', 'user', id, req.user.id, req.user.email,
      `Updated user: ${user.email}`, req.ip);

    res.json(user);
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Delete user
router.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    await prisma.user.delete({ where: { id } });

    await logActivity('DELETE', 'user', id, req.user.id, req.user.email,
      `Deleted user: ${user.email}`, req.ip);

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// ==================== ACTIVITY LOGS ====================

// Get activity logs
router.get('/logs', async (req, res) => {
  try {
    const {
      action, entity, userId,
      startDate, endDate,
      page = 1, limit = 50
    } = req.query;

    const where = {};
    if (action) where.action = action;
    if (entity) where.entity = entity;
    if (userId) where.userId = userId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const [logs, total] = await Promise.all([
      prisma.activityLog.findMany({
        where,
        skip: (page - 1) * limit,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' }
      }),
      prisma.activityLog.count({ where })
    ]);

    res.json({
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get logs error:', error);
    res.status(500).json({ error: 'Failed to fetch logs' });
  }
});

// Get log statistics
router.get('/logs/stats', async (req, res) => {
  try {
    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [total, last24hCount, last7dCount, byAction, byEntity] = await Promise.all([
      prisma.activityLog.count(),
      prisma.activityLog.count({ where: { createdAt: { gte: last24h } } }),
      prisma.activityLog.count({ where: { createdAt: { gte: last7d } } }),
      prisma.activityLog.groupBy({
        by: ['action'],
        _count: true,
        orderBy: { _count: { action: 'desc' } },
        take: 10
      }),
      prisma.activityLog.groupBy({
        by: ['entity'],
        _count: true,
        orderBy: { _count: { entity: 'desc' } },
        take: 10
      })
    ]);

    res.json({
      total,
      last24h: last24hCount,
      last7d: last7dCount,
      byAction: byAction.map(a => ({ action: a.action, count: a._count })),
      byEntity: byEntity.map(e => ({ entity: e.entity, count: e._count }))
    });
  } catch (error) {
    console.error('Get log stats error:', error);
    res.status(500).json({ error: 'Failed to fetch log statistics' });
  }
});

// ==================== API KEYS ====================

// Get all API keys
router.get('/api-keys', async (req, res) => {
  try {
    const apiKeys = await prisma.apiKey.findMany({
      select: {
        id: true,
        name: true,
        key: true,
        permissions: true,
        isActive: true,
        lastUsed: true,
        expiresAt: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    // Mask the key except last 4 characters
    const masked = apiKeys.map(k => ({
      ...k,
      key: '••••••••' + k.key.slice(-4)
    }));

    res.json(masked);
  } catch (error) {
    console.error('Get API keys error:', error);
    res.status(500).json({ error: 'Failed to fetch API keys' });
  }
});

// Create API key
router.post('/api-keys', async (req, res) => {
  try {
    const { name, permissions = [], expiresAt } = req.body;

    const key = 'tm_' + crypto.randomBytes(32).toString('hex');

    const apiKey = await prisma.apiKey.create({
      data: {
        name,
        key,
        permissions,
        expiresAt: expiresAt ? new Date(expiresAt) : null
      }
    });

    await logActivity('CREATE', 'api_key', apiKey.id, req.user.id, req.user.email,
      `Created API key: ${name}`, req.ip);

    // Return full key only on creation
    res.status(201).json(apiKey);
  } catch (error) {
    console.error('Create API key error:', error);
    res.status(500).json({ error: 'Failed to create API key' });
  }
});

// Update API key
router.put('/api-keys/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, permissions, isActive, expiresAt } = req.body;

    const data = {};
    if (name) data.name = name;
    if (permissions) data.permissions = permissions;
    if (typeof isActive === 'boolean') data.isActive = isActive;
    if (expiresAt !== undefined) data.expiresAt = expiresAt ? new Date(expiresAt) : null;

    const apiKey = await prisma.apiKey.update({
      where: { id },
      data,
      select: { id: true, name: true, isActive: true }
    });

    await logActivity('UPDATE', 'api_key', id, req.user.id, req.user.email,
      `Updated API key: ${apiKey.name}`, req.ip);

    res.json(apiKey);
  } catch (error) {
    console.error('Update API key error:', error);
    res.status(500).json({ error: 'Failed to update API key' });
  }
});

// Delete API key
router.delete('/api-keys/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const apiKey = await prisma.apiKey.findUnique({ where: { id } });
    if (!apiKey) {
      return res.status(404).json({ error: 'API key not found' });
    }

    await prisma.apiKey.delete({ where: { id } });

    await logActivity('DELETE', 'api_key', id, req.user.id, req.user.email,
      `Deleted API key: ${apiKey.name}`, req.ip);

    res.json({ message: 'API key deleted successfully' });
  } catch (error) {
    console.error('Delete API key error:', error);
    res.status(500).json({ error: 'Failed to delete API key' });
  }
});

// ==================== SYSTEM INFO ====================

// Get system info
router.get('/system', async (req, res) => {
  try {
    const [userCount, boardCount, taskCount, logCount] = await Promise.all([
      prisma.user.count(),
      prisma.board.count(),
      prisma.task.count(),
      prisma.activityLog.count()
    ]);

    res.json({
      stats: {
        users: userCount,
        boards: boardCount,
        tasks: taskCount,
        logs: logCount
      },
      server: {
        nodeVersion: process.version,
        platform: process.platform,
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage()
      }
    });
  } catch (error) {
    console.error('Get system info error:', error);
    res.status(500).json({ error: 'Failed to fetch system info' });
  }
});

export default router;
