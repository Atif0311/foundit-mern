const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const sendAuth = (res, status, user) =>
  res.status(status).json({
    success: true,
    data: {
      token: generateToken(user._id),
      user: { id: user._id, name: user.name, email: user.email, createdAt: user.createdAt },
    },
  });

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    throw new AppError('Name, email and password are required', 400);
  }
  if (typeof email !== 'string' || typeof password !== 'string' || typeof name !== 'string') {
    throw new AppError('Invalid input', 400);
  }

  // Friendly duplicate check; the unique index still protects against races.
  if (await User.findOne({ email: email.toLowerCase().trim() })) {
    throw new AppError('Email is already registered', 409);
  }

  const user = await User.create({ name, email, password }); // schema validates + hashes
  sendAuth(res, 201, user);
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError('Email and password are required', 400);
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  // Same message for unknown email and wrong password: don't reveal which one failed.
  if (!user || !(await user.matchPassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }
  sendAuth(res, 200, user);
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  const u = req.user;
  res.json({
    success: true,
    data: { user: { id: u._id, name: u.name, email: u.email, createdAt: u.createdAt } },
  });
});

module.exports = { register, login, getMe };
