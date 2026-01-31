import Joi from 'joi';

// Validation schemas
export const schemas = {
  // Auth schemas
  register: Joi.object({
    email: Joi.string().email().required().max(255),
    password: Joi.string().min(8).max(128).required()
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .message('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    name: Joi.string().min(2).max(100).required().trim()
  }),

  login: Joi.object({
    email: Joi.string().email().required().max(255),
    password: Joi.string().required().max(128)
  }),

  // Board schemas
  createBoard: Joi.object({
    name: Joi.string().min(1).max(100).required().trim(),
    description: Joi.string().max(500).optional().allow(''),
    color: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).optional()
  }),

  updateBoard: Joi.object({
    name: Joi.string().min(1).max(100).trim(),
    description: Joi.string().max(500).allow(''),
    color: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/)
  }).min(1),

  // List schemas
  createList: Joi.object({
    name: Joi.string().min(1).max(100).required().trim(),
    boardId: Joi.string().uuid().required()
  }),

  // Task schemas
  createTask: Joi.object({
    title: Joi.string().min(1).max(255).required().trim(),
    description: Joi.string().max(5000).optional().allow(''),
    priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'URGENT').optional(),
    category: Joi.string().max(50).optional().allow(''),
    dueDate: Joi.date().iso().optional().allow(null),
    startDate: Joi.date().iso().optional().allow(null),
    listId: Joi.string().uuid().required()
  }),

  updateTask: Joi.object({
    title: Joi.string().min(1).max(255).trim(),
    description: Joi.string().max(5000).allow(''),
    priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'URGENT'),
    category: Joi.string().max(50).allow(''),
    dueDate: Joi.date().iso().allow(null),
    startDate: Joi.date().iso().allow(null),
    listId: Joi.string().uuid()
  }).min(1),

  moveTask: Joi.object({
    listId: Joi.string().uuid().required(),
    position: Joi.number().integer().min(0).required()
  }),

  // User schemas (admin)
  createUser: Joi.object({
    email: Joi.string().email().required().max(255),
    password: Joi.string().min(8).max(128).required(),
    name: Joi.string().min(2).max(100).required().trim(),
    role: Joi.string().valid('USER', 'ADMIN', 'SUPER_ADMIN').optional()
  }),

  updateUser: Joi.object({
    email: Joi.string().email().max(255),
    password: Joi.string().min(8).max(128),
    name: Joi.string().min(2).max(100).trim(),
    role: Joi.string().valid('USER', 'ADMIN', 'SUPER_ADMIN'),
    isActive: Joi.boolean()
  }).min(1),

  // API Key schemas
  createApiKey: Joi.object({
    name: Joi.string().min(1).max(100).required().trim(),
    permissions: Joi.array().items(Joi.string().max(50)).optional(),
    expiresAt: Joi.date().iso().optional().allow(null)
  }),

  // UUID param
  uuidParam: Joi.object({
    id: Joi.string().uuid().required()
  })
};

// Validation middleware factory
export function validate(schema, property = 'body') {
  return (req, res, next) => {
    const data = property === 'params' ? req.params : req[property];
    const { error, value } = schema.validate(data, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      return res.status(400).json({
        error: 'Validation failed',
        details: errors
      });
    }

    // Replace with validated and sanitized data
    if (property === 'params') {
      req.params = value;
    } else {
      req[property] = value;
    }

    next();
  };
}

// Sanitize string to prevent XSS
export function sanitizeString(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}
