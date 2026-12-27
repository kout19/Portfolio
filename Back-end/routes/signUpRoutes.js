const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const router = express.Router();
const SignUpForm = require('../models/signupModles');
const requireAdmin = require('./authMiddleware');

router.post('/signup', (req, res) => {
  return res.status(410).json({ error: 'Public registration is disabled' });
});

const safeAdminProfile = (admin) => ({
  id: String(admin._id),
  username: admin.username,
  email: admin.email,
  role: admin.role,
});

router.post('/auth/login', async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 254 ||
    !password ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    return res.status(400).json({ error: 'A valid email and password are required' });
  }

  const secret = process.env.SECRET_KEY;
  if (!secret) {
    return res.status(503).json({ error: 'Authentication is not configured' });
  }

  try {
    const administratorCount = await SignUpForm.countDocuments({ role: 'admin' });
    if (administratorCount !== 1) {
      console.error('Administrator sign-in blocked: expected exactly one administrator account');
      return res.status(503).json({ error: 'Administrator account is not configured' });
    }

    const admin = await SignUpForm.findOne({ email, role: 'admin' })
      .select('+password +authVersion');
    if (!admin || !(await bcrypt.compare(password, admin.password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      {
        userId: String(admin._id),
        authVersion: admin.authVersion || 0,
      },
      secret,
      { expiresIn: '1h', algorithm: 'HS256' }
    );
    return res.status(200).json({
      message: 'Login successful',
      token,
      expiresIn: 3600,
      admin: safeAdminProfile(admin),
    });
  } catch (error) {
    console.error('Administrator login failed:', error.name);
    return res.status(500).json({ error: 'Unable to log in right now' });
  }
});

router.get('/auth/me', requireAdmin, (req, res) => {
  return res.status(200).json({ admin: safeAdminProfile(req.admin) });
});

router.post('/auth/logout', requireAdmin, async (req, res) => {
  try {
    const admin = await SignUpForm.findByIdAndUpdate(
      req.admin._id,
      { $inc: { authVersion: 1 } },
      { new: true, runValidators: true }
    ).select('+authVersion');
    if (!admin) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Administrator logout failed:', error.name);
    return res.status(500).json({ error: 'Unable to log out right now' });
  }
});

module.exports = router;