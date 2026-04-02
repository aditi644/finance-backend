const express = require('express');
const router = express.Router();
const { getSummary, getTrends, getRecentActivity } = require('../controllers/dashboardController');
const { authenticate, authorize } = require('../middleware/auth');

// All dashboard routes require analyst or admin
router.use(authenticate, authorize('analyst', 'admin'));

/**
 * @swagger
 * tags:
 *   name: Dashboard
 *   description: Analytics and summary data
 */

/**
 * @swagger
 * /dashboard/summary:
 *   get:
 *     summary: Get financial summary (income, expenses, net balance, category breakdown)
 *     tags: [Dashboard]
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Financial summary data
 */
router.get('/summary', getSummary);

/**
 * @swagger
 * /dashboard/trends:
 *   get:
 *     summary: Get monthly income vs expense trends
 *     tags: [Dashboard]
 *     parameters:
 *       - in: query
 *         name: year
 *         schema: { type: integer, example: 2024 }
 *     responses:
 *       200:
 *         description: Monthly trend data
 */
router.get('/trends', getTrends);

/**
 * @swagger
 * /dashboard/recent:
 *   get:
 *     summary: Get recent transaction activity
 *     tags: [Dashboard]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10, maximum: 50 }
 *     responses:
 *       200:
 *         description: List of recent transactions
 */
router.get('/recent', getRecentActivity);

module.exports = router;
