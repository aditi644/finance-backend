/**
 * User Controller Unit Tests — Jest mocks, no DB.
 */
const { getAllUsers, getUserById, updateUser, deleteUser } = require('../controllers/userController');
const User = require('../models/User');

jest.mock('../models/User');

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const adminUser = { _id: 'admin1', role: 'admin' };

describe('User Controller — getAllUsers', () => {
  afterEach(() => jest.clearAllMocks());

  it('should return paginated user list', async () => {
    const req = { query: {}, user: adminUser };
    const res = mockRes();

    const fakeUsers = [{ _id: 'u1' }, { _id: 'u2' }];
    User.find.mockReturnValue({
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      sort: jest.fn().mockResolvedValue(fakeUsers),
    });
    User.countDocuments.mockResolvedValue(2);

    await getAllUsers(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, data: fakeUsers })
    );
  });

  it('should filter by role when provided', async () => {
    const req = { query: { role: 'viewer' }, user: adminUser };
    const res = mockRes();

    User.find.mockReturnValue({
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      sort: jest.fn().mockResolvedValue([]),
    });
    User.countDocuments.mockResolvedValue(0);

    await getAllUsers(req, res);

    expect(User.find).toHaveBeenCalledWith(expect.objectContaining({ role: 'viewer' }));
  });
});

describe('User Controller — getUserById', () => {
  afterEach(() => jest.clearAllMocks());

  it('should return a user by ID', async () => {
    const req = { params: { id: 'u1' }, user: adminUser };
    const res = mockRes();

    User.findById.mockResolvedValue({ _id: 'u1', name: 'Alice' });
    await getUserById(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });

  it('should return 404 when user not found', async () => {
    const req = { params: { id: 'ghost' }, user: adminUser };
    const res = mockRes();

    User.findById.mockResolvedValue(null);
    await getUserById(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe('User Controller — updateUser', () => {
  afterEach(() => jest.clearAllMocks());

  it('should update allowed fields (role, status)', async () => {
    const req = {
      params: { id: 'u2' },
      body: { role: 'analyst', status: 'inactive' },
      user: adminUser,
    };
    const res = mockRes();

    const updated = { _id: 'u2', role: 'analyst', status: 'inactive' };
    User.findByIdAndUpdate.mockResolvedValue(updated);

    await updateUser(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, data: updated })
    );
  });

  it('should return 400 if no valid update fields sent', async () => {
    const req = { params: { id: 'u2' }, body: {}, user: adminUser };
    const res = mockRes();

    await updateUser(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('should return 404 if user not found', async () => {
    const req = { params: { id: 'ghost' }, body: { role: 'viewer' }, user: adminUser };
    const res = mockRes();

    User.findByIdAndUpdate.mockResolvedValue(null);
    await updateUser(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe('User Controller — deleteUser', () => {
  afterEach(() => jest.clearAllMocks());

  it('should delete a user successfully', async () => {
    const req = { params: { id: 'u2' }, user: adminUser };
    const res = mockRes();

    User.findByIdAndDelete.mockResolvedValue({ _id: 'u2' });
    await deleteUser(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });

  it('should prevent admin from deleting their own account', async () => {
    // Admin tries to delete themselves
    const req = { params: { id: 'admin1' }, user: adminUser };
    const res = mockRes();

    await deleteUser(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('should return 404 if user not found', async () => {
    const req = { params: { id: 'ghost' }, user: adminUser };
    const res = mockRes();

    User.findByIdAndDelete.mockResolvedValue(null);
    await deleteUser(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });
});
