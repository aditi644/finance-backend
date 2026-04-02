/**
 * Auth Controller Unit Tests
 * Uses Jest mocks — no real database needed.
 */
const { register, login, getMe } = require('../controllers/authController');
const User = require('../models/User');
const { generateToken } = require('../utils/token');

jest.mock('../models/User');
jest.mock('../utils/token');

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('Auth Controller — register', () => {
  afterEach(() => jest.clearAllMocks());

  it('should register a new user and return a token', async () => {
    const req = {
      body: { name: 'Alice', email: 'alice@test.com', password: 'secret123', role: 'viewer' },
    };
    const res = mockRes();
    User.findOne.mockResolvedValue(null);
    const fakeUser = { _id: 'user1', name: 'Alice', email: 'alice@test.com', role: 'viewer' };
    User.create.mockResolvedValue(fakeUser);
    generateToken.mockReturnValue('mock.jwt.token');

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, token: 'mock.jwt.token', user: fakeUser })
    );
  });

  it('should return 409 if email already exists', async () => {
    const req = { body: { email: 'existing@test.com', password: 'pass', name: 'X' } };
    const res = mockRes();
    User.findOne.mockResolvedValue({ _id: 'existing' });

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });

  it('should return 500 on unexpected DB error', async () => {
    const req = { body: { email: 'a@b.com', password: 'pass', name: 'Y' } };
    const res = mockRes();
    User.findOne.mockRejectedValue(new Error('DB error'));

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('Auth Controller — login', () => {
  afterEach(() => jest.clearAllMocks());

  it('should login successfully with correct credentials', async () => {
    const req = { body: { email: 'alice@test.com', password: 'secret123' } };
    const res = mockRes();
    const fakeUser = {
      _id: 'user1', email: 'alice@test.com', status: 'active',
      comparePassword: jest.fn().mockResolvedValue(true),
    };
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(fakeUser) });
    generateToken.mockReturnValue('mock.jwt.token');

    await login(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, token: 'mock.jwt.token' })
    );
  });

  it('should return 401 for wrong password', async () => {
    const req = { body: { email: 'alice@test.com', password: 'wrongpass' } };
    const res = mockRes();
    const fakeUser = { status: 'active', comparePassword: jest.fn().mockResolvedValue(false) };
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(fakeUser) });

    await login(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('should return 401 if user not found', async () => {
    const req = { body: { email: 'nobody@test.com', password: 'pass' } };
    const res = mockRes();
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });

    await login(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('should return 403 if account is inactive', async () => {
    const req = { body: { email: 'alice@test.com', password: 'secret123' } };
    const res = mockRes();
    const fakeUser = { status: 'inactive', comparePassword: jest.fn().mockResolvedValue(true) };
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(fakeUser) });

    await login(req, res);

    expect(res.status).toHaveBeenCalledWith(403);
  });
});

describe('Auth Controller — getMe', () => {
  it('should return the current authenticated user', async () => {
    const req = { user: { _id: 'u1', name: 'Alice', role: 'admin' } };
    const res = mockRes();

    await getMe(req, res);

    expect(res.json).toHaveBeenCalledWith({ success: true, user: req.user });
  });
});
