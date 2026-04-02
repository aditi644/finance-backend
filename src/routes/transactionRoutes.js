const express = require('express');
const router = express.Router();
const {
  getAllTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} = require('../controllers/transactionController');
const { authenticate, authorize } = require('../middleware/auth');
const { transactionValidators } = require('../middleware/validate');

// All transaction routes require authentication
router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Transactions
 *   description: Financial record management
 */

/**
 * @swagger
 * /transactions:
 *   get:
 *     summary: List all transactions with optional filters and pagination
 *     tags: [Transactions]
 *     parameters:
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [income, expense] }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200: { description: Paginated list of transactions }
 *       403: { description: Insufficient role }
 */
router.get(
  '/',
  authorize('analyst', 'admin'),
  transactionValidators.queryFilters,
  getAllTransactions
);

/**
 * @swagger
 * /transactions/{id}:
 *   get:
 *     summary: Get a single transaction by ID
 *     tags: [Transactions]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Transaction found }
 *       404: { description: Transaction not found }
 */
router.get('/:id', authorize('analyst', 'admin'), getTransactionById);

/**
 * @swagger
 * /transactions:
 *   post:
 *     summary: Create a new transaction
 *     tags: [Transactions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount, type, category]
 *             properties:
 *               amount: { type: number, example: 1500.00 }
 *               type: { type: string, enum: [income, expense] }
 *               category: { type: string, example: salary }
 *               date: { type: string, format: date, example: "2024-03-15" }
 *               notes: { type: string, example: "March salary" }
 *     responses:
 *       201: { description: Transaction created }
 *       400: { description: Validation error }
 *       403: { description: Admin access required }
 */
router.post('/', authorize('admin'), transactionValidators.create, createTransaction);

/**
 * @swagger
 * /transactions/{id}:
 *   patch:
 *     summary: Update a transaction
 *     tags: [Transactions]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Transaction'
 *     responses:
 *       200: { description: Transaction updated }
 *       404: { description: Transaction not found }
 *       403: { description: Admin access required }
 */
router.patch('/:id', authorize('admin'), transactionValidators.update, updateTransaction);

/**
 * @swagger
 * /transactions/{id}:
 *   delete:
 *     summary: Delete a transaction
 *     tags: [Transactions]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Transaction deleted }
 *       404: { description: Transaction not found }
 *       403: { description: Admin access required }
 */
router.delete('/:id', authorize('admin'), deleteTransaction);

module.exports = router;
