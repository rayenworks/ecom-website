const jwt = require('jsonwebtoken');
const Owner = require('../models/Owner');
const settings = require('../config/settings');

async function requireOwner(req, res, next) {
  let token = '';
  if (req.cookies && req.cookies[settings.JWT_COOKIE_NAME]) {
    token = req.cookies[settings.JWT_COOKIE_NAME];
  }

  if (!token) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return next(new Error('JWT_SECRET is missing in environment variables.'));
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    const owner = await Owner.findById(decoded.ownerId).select('-passwordHash');

    if (!owner) {
      return res.status(401).json({ message: 'Invalid session.' });
    }

    req.owner = owner;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired session.' });
  }
}

module.exports = requireOwner;
