/**
 * Transaction Controller Unit Tests — Jest mocks, no DB.
 */
const {
  getAllTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} = require('../controllers/transactionController');
const Transaction = require('../models/Transaction');

jest.mock('../models/Transaction');

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const adminUser = { _id: 'admin1', role: 'admin' };

describe('Transaction Controller — getAllTransactions', () => {
  afterEach(() => jest.clearAllMocks());

  it('should return paginated transactions', async () => {
    const req = { query: { page: '1', limit: '10' }, user: adminUser };
    const res = mockRes();

    const fakeTxns = [{ _id: 't1', amount: 500 }, { _id: 't2', amount: 200 }];
    Transaction.find.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue(fakeTxns),
    });
    Transaction.countDocuments.mockResolvedValue(2);

    await getAllTransactions(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, data: fakeTxns })
    );
  });

  it('should apply type filter from query', async () => {
    const req = { query: { type: 'income', page: '1', limit: '10' }, user: adminUser };
    const res = mockRes();

    Transaction.find.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue([]),
    });
    Transaction.countDocuments.mockResolvedValue(0);

    await getAllTransactions(req, res);

    expect(Transaction.find).toHaveBeenCalledWith(expect.objectContaining({ type: 'income' }));
  });
});

describe('Transaction Controller — getTransactionById', () => {
  afterEach(() => jest.clearAllMocks());

  it('should return a transaction by id', async () => {
    const req = { params: { id: 't1' }, user: adminUser };
    const res = mockRes();

    const fakeTxn = { _id: 't1', amount: 500 };
    Transaction.findById.mockReturnValue({
      populate: jest.fn().mockResolvedValue(fakeTxn),
    });

    await getTransactionById(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, data: fakeTxn }));
  });

  it('should return 404 if not found', async () => {
    const req = { params: { id: 'nonexistent' }, user: adminUser };
    const res = mockRes();

    Transaction.findById.mockReturnValue({ populate: jest.fn().mockResolvedValue(null) });

    await getTransactionById(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe('Transaction Controller — createTransaction', () => {
  afterEach(() => jest.clearAllMocks());

  it('should create a transaction and return 201', async () => {
    const req = {
      body: { amount: 1500, type: 'income', category: 'salary', notes: 'March pay' },
      user: adminUser,
    };
    const res = mockRes();

    const fakeTxn = { _id: 'new1', amount: 1500, populate: jest.fn().mockResolvedValue() };
    Transaction.create.mockResolvedValue(fakeTxn);

    await createTransaction(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(Transaction.create).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 1500, type: 'income', createdBy: adminUser._id })
    );
  });
});

describe('Transaction Controller — updateTransaction', () => {
  afterEach(() => jest.clearAllMocks());

  it('should update allowed fields and return updated transaction', async () => {
    const req = { params: { id: 't1' }, body: { amount: 2000, notes: 'Updated' }, user: adminUser };
    const res = mockRes();

    const updated = { _id: 't1', amount: 2000, notes: 'Updated' };
    Transaction.findByIdAndUpdate.mockReturnValue({
      populate: jest.fn().mockResolvedValue(updated),
    });

    await updateTransaction(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, data: updated })
    );
  });

  it('should return 400 if no valid fields provided', async () => {
    const req = { params: { id: 't1' }, body: { unknownField: 'x' }, user: adminUser };
    const res = mockRes();

    await updateTransaction(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('should return 404 if transaction not found', async () => {
    const req = { params: { id: 'ghost' }, body: { amount: 100 }, user: adminUser };
    const res = mockRes();

    Transaction.findByIdAndUpdate.mockReturnValue({ populate: jest.fn().mockResolvedValue(null) });

    await updateTransaction(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe('Transaction Controller — deleteTransaction', () => {
  afterEach(() => jest.clearAllMocks());

  it('should delete and return success', async () => {
    const req = { params: { id: 't1' }, user: adminUser };
    const res = mockRes();

    Transaction.findByIdAndDelete.mockResolvedValue({ _id: 't1' });

    await deleteTransaction(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });

  it('should return 404 if transaction not found', async () => {
    const req = { params: { id: 'ghost' }, user: adminUser };
    const res = mockRes();

    Transaction.findByIdAndDelete.mockResolvedValue(null);

    await deleteTransaction(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });
});
