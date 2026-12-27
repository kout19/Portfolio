const jwt = require('jsonwebtoken');
const SignUpForm = require('../models/signupModles');

async function requireAdmin(req, res, next) {
  const authorization = req.get('authorization') || '';
  const [scheme, token] = authorization.split(' ');
  const secret = process.env.SECRET_KEY;

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (!secret) {
    return res.status(503).json({ error: 'Authentication is not configured' });
  }

  let claims;
  try {
    claims = jwt.verify(token, secret, { algorithms: ['HS256'] });
  } catch (error) {
    const expired = error.name === 'TokenExpiredError';
    return res.status(401).json({
      error: expired ? 'Authentication token expired' : 'Invalid authentication token',
    });
  }
  if (typeof claims.userId !== 'string') {
    return res.status(401).json({ error: 'Invalid authentication token' });
  }

  try {
    const user = await SignUpForm.findById(claims.userId)
      .select('_id username role email +authVersion');
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator access required' });
    }
    if (Number(claims.authVersion || 0) !== Number(user.authVersion || 0)) {
      return res.status(401).json({ error: 'Invalid authentication token' });
    }
    req.admin = user;
    return next();
  } catch (error) {
    console.error('Admin authorization failed:', error.name);
    return res.status(500).json({ error: 'Unable to verify administrator access' });
  }
}

module.exports = requireAdmin;
