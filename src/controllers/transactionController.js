const Transaction = require('../models/Transaction');
const { paginate, paginatedResponse } = require('../utils/pagination');

/**
 * Build a MongoDB filter object from query params
 */
const buildFilter = (query) => {
  const filter = {};
  if (query.type) filter.type = query.type;
  if (query.category) filter.category = query.category;
  if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) filter.date.$gte = new Date(query.startDate);
    if (query.endDate) filter.date.$lte = new Date(query.endDate);
  }
  return filter;
};

/**
 * @route GET /api/transactions
 * @access Analyst, Admin
 */
const getAllTransactions = async (req, res) => {
  try {
    const { page, limit, skip } = paginate(req.query);
    const filter = buildFilter(req.query);

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .populate('createdBy', 'name email role')
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit),
      Transaction.countDocuments(filter),
    ]);

    res.json({ success: true, ...paginatedResponse(transactions, total, page, limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @route GET /api/transactions/:id
 * @access Analyst, Admin
 */
const getTransactionById = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id).populate(
      'createdBy',
      'name email role'
    );
    if (!transaction)
      return res.status(404).json({ success: false, message: 'Transaction not found.' });

    res.json({ success: true, data: transaction });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @route POST /api/transactions
 * @access Admin
 */
const createTransaction = async (req, res) => {
  try {
    const { amount, type, category, date, notes } = req.body;

    const transaction = await Transaction.create({
      amount,
      type,
      category,
      date: date || new Date(),
      notes,
      createdBy: req.user._id,
    });

    await transaction.populate('createdBy', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Transaction created.',
      data: transaction,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @route PATCH /api/transactions/:id
 * @access Admin
 */
const updateTransaction = async (req, res) => {
  try {
    const allowedFields = ['amount', 'type', 'category', 'date', 'notes'];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields to update.' });
    }

    const transaction = await Transaction.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('createdBy', 'name email role');

    if (!transaction)
      return res.status(404).json({ success: false, message: 'Transaction not found.' });

    res.json({ success: true, message: 'Transaction updated.', data: transaction });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @route DELETE /api/transactions/:id
 * @access Admin
 */
const deleteTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findByIdAndDelete(req.params.id);
    if (!transaction)
      return res.status(404).json({ success: false, message: 'Transaction not found.' });

    res.json({ success: true, message: 'Transaction deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};
