const Transaction = require('../models/Transaction');

/**
 * @route GET /api/dashboard/summary
 * @access Analyst, Admin
 * Returns total income, expenses, net balance, and category breakdown
 */
const getSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const matchStage = {};
    if (startDate || endDate) {
      matchStage.date = {};
      if (startDate) matchStage.date.$gte = new Date(startDate);
      if (endDate) matchStage.date.$lte = new Date(endDate);
    }

    const [totals, categoryBreakdown] = await Promise.all([
      // Total income vs expense
      Transaction.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),

      // Category-wise totals
      Transaction.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: { type: '$type', category: '$category' },
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),
    ]);

    const income = totals.find((t) => t._id === 'income') || { total: 0, count: 0 };
    const expense = totals.find((t) => t._id === 'expense') || { total: 0, count: 0 };

    res.json({
      success: true,
      data: {
        totalIncome: income.total,
        totalExpenses: expense.total,
        netBalance: income.total - expense.total,
        incomeCount: income.count,
        expenseCount: expense.count,
        categoryBreakdown: categoryBreakdown.map((c) => ({
          type: c._id.type,
          category: c._id.category,
          total: c.total,
          count: c.count,
        })),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @route GET /api/dashboard/trends
 * @access Analyst, Admin
 * Returns monthly income vs expense trends
 */
const getTrends = async (req, res) => {
  try {
    const { year } = req.query;
    const matchStage = {};
    if (year) {
      const y = parseInt(year);
      matchStage.date = {
        $gte: new Date(`${y}-01-01`),
        $lte: new Date(`${y}-12-31`),
      };
    }

    const trends = await Transaction.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Reshape into month-keyed object for easy frontend consumption
    const monthlyMap = {};
    trends.forEach(({ _id, total, count }) => {
      const key = `${_id.year}-${String(_id.month).padStart(2, '0')}`;
      if (!monthlyMap[key]) monthlyMap[key] = { month: key, income: 0, expense: 0, incomeCount: 0, expenseCount: 0 };
      if (_id.type === 'income') {
        monthlyMap[key].income = total;
        monthlyMap[key].incomeCount = count;
      } else {
        monthlyMap[key].expense = total;
        monthlyMap[key].expenseCount = count;
      }
    });

    const result = Object.values(monthlyMap).map((m) => ({
      ...m,
      netBalance: m.income - m.expense,
    }));

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @route GET /api/dashboard/recent
 * @access Analyst, Admin
 * Returns last N transactions (default 10)
 */
const getRecentActivity = async (req, res) => {
  try {
    const limit = Math.min(50, parseInt(req.query.limit) || 10);

    const transactions = await Transaction.find()
      .populate('createdBy', 'name email')
      .sort({ date: -1 })
      .limit(limit);

    res.json({ success: true, count: transactions.length, data: transactions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getSummary, getTrends, getRecentActivity };
