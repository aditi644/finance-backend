/**
 * Dashboard Controller Unit Tests — Jest mocks, no DB.
 */
const { getSummary, getTrends, getRecentActivity } = require('../controllers/dashboardController');
const Transaction = require('../models/Transaction');

jest.mock('../models/Transaction');

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('Dashboard Controller — getSummary', () => {
  afterEach(() => jest.clearAllMocks());

  it('should return correct totals and category breakdown', async () => {
    const req = { query: {} };
    const res = mockRes();

    Transaction.aggregate
      .mockResolvedValueOnce([
        { _id: 'income', total: 8000, count: 2 },
        { _id: 'expense', total: 1600, count: 2 },
      ])
      .mockResolvedValueOnce([
        { _id: { type: 'income', category: 'salary' }, total: 5000, count: 1 },
        { _id: { type: 'expense', category: 'rent' }, total: 1200, count: 1 },
      ]);

    await getSummary(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          totalIncome: 8000,
          totalExpenses: 1600,
          netBalance: 6400,
        }),
      })
    );
  });

  it('should default to 0 when no transactions exist', async () => {
    const req = { query: {} };
    const res = mockRes();

    Transaction.aggregate
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);

    await getSummary(req, res);

    const { data } = res.json.mock.calls[0][0];
    expect(data.totalIncome).toBe(0);
    expect(data.totalExpenses).toBe(0);
    expect(data.netBalance).toBe(0);
  });

  it('should handle DB error gracefully', async () => {
    const req = { query: {} };
    const res = mockRes();

    Transaction.aggregate.mockRejectedValue(new Error('DB failure'));

    await getSummary(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('Dashboard Controller — getTrends', () => {
  afterEach(() => jest.clearAllMocks());

  it('should return grouped monthly trend data', async () => {
    const req = { query: { year: '2024' } };
    const res = mockRes();

    Transaction.aggregate.mockResolvedValue([
      { _id: { year: 2024, month: 1, type: 'income' }, total: 5000, count: 1 },
      { _id: { year: 2024, month: 1, type: 'expense' }, total: 1200, count: 1 },
      { _id: { year: 2024, month: 2, type: 'income' }, total: 3000, count: 1 },
    ]);

    await getTrends(req, res);

    const { data } = res.json.mock.calls[0][0];
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBe(2);

    const jan = data.find((m) => m.month === '2024-01');
    expect(jan.income).toBe(5000);
    expect(jan.expense).toBe(1200);
    expect(jan.netBalance).toBe(3800);
  });
});

describe('Dashboard Controller — getRecentActivity', () => {
  afterEach(() => jest.clearAllMocks());

  it('should return recent transactions', async () => {
    const req = { query: { limit: '3' } };
    const res = mockRes();

    const fakeTxns = [{ _id: 't1' }, { _id: 't2' }, { _id: 't3' }];
    Transaction.find.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue(fakeTxns),
    });

    await getRecentActivity(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, count: 3, data: fakeTxns })
    );
  });
});
