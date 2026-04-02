const { body, query, param, validationResult } = require('express-validator');

/**
 * Collect validation errors and return a 400 if any exist
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

const authValidators = {
  register: [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2 }),
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role')
      .optional()
      .isIn(['viewer', 'analyst', 'admin'])
      .withMessage("Role must be 'viewer', 'analyst', or 'admin'"),
    validate,
  ],
  login: [
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
    validate,
  ],
};

const transactionValidators = {
  create: [
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
    body('type').isIn(['income', 'expense']).withMessage("Type must be 'income' or 'expense'"),
    body('category')
      .isIn(['salary', 'freelance', 'investment', 'rent', 'utilities', 'food',
             'transport', 'healthcare', 'education', 'entertainment', 'other'])
      .withMessage('Invalid category'),
    body('date').optional().isISO8601().withMessage('Date must be a valid ISO 8601 date'),
    body('notes').optional().isLength({ max: 500 }).withMessage('Notes cannot exceed 500 characters'),
    validate,
  ],
  update: [
    param('id').isMongoId().withMessage('Invalid transaction ID'),
    body('amount').optional().isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
    body('type').optional().isIn(['income', 'expense']).withMessage("Type must be 'income' or 'expense'"),
    body('category')
      .optional()
      .isIn(['salary', 'freelance', 'investment', 'rent', 'utilities', 'food',
             'transport', 'healthcare', 'education', 'entertainment', 'other'])
      .withMessage('Invalid category'),
    body('date').optional().isISO8601().withMessage('Date must be a valid ISO 8601 date'),
    body('notes').optional().isLength({ max: 500 }).withMessage('Notes cannot exceed 500 characters'),
    validate,
  ],
  queryFilters: [
    query('type').optional().isIn(['income', 'expense']).withMessage("Type must be 'income' or 'expense'"),
    query('category').optional().isString(),
    query('startDate').optional().isISO8601().withMessage('startDate must be a valid date'),
    query('endDate').optional().isISO8601().withMessage('endDate must be a valid date'),
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    validate,
  ],
};

const userValidators = {
  updateUser: [
    param('id').isMongoId().withMessage('Invalid user ID'),
    body('name').optional().trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('role')
      .optional()
      .isIn(['viewer', 'analyst', 'admin'])
      .withMessage("Role must be 'viewer', 'analyst', or 'admin'"),
    body('status')
      .optional()
      .isIn(['active', 'inactive'])
      .withMessage("Status must be 'active' or 'inactive'"),
    validate,
  ],
};

module.exports = { authValidators, transactionValidators, userValidators };
