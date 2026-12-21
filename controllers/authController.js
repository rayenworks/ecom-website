const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Owner = require('../models/Owner');
const settings = require('../config/settings');

async function loginOwner(req, res, next) {
  try {
    let email = '';
    if (req.body && typeof req.body.email === 'string') {
      email = req.body.email.trim().toLowerCase();
    }

    let password = '';
    if (req.body && typeof req.body.password === 'string') {
      password = req.body.password;
    }

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    if (email.indexOf('@') === -1 || email.indexOf('.') === -1) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    const owner = await Owner.findOne({ email: email });
    if (!owner) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const passwordMatches = await bcrypt.compare(password, owner.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error('JWT_SECRET is missing in environment variables.');
    }

    const token = jwt.sign(
      { ownerId: owner._id.toString() },
      jwtSecret,
      { expiresIn: settings.JWT_EXPIRES_IN }
    );

    const isProduction = process.env.NODE_ENV === 'production';

    res.cookie(settings.JWT_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      maxAge: settings.COOKIE_MAX_AGE_MS
    });

    res.json({
      message: 'Login successful.',
      owner: {
        id: owner._id,
        email: owner.email
      }
    });
  } catch (error) {
    next(error);
  }
}

function logoutOwner(req, res) {
  const isProduction = process.env.NODE_ENV === 'production';

  res.clearCookie(settings.JWT_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction
  });

  res.json({ message: 'Logged out successfully.' });
}

function getCurrentOwner(req, res) {
  res.json({
    owner: {
      id: req.owner._id,
      email: req.owner.email
    }
  });
}

module.exports = {
  loginOwner: loginOwner,
  logoutOwner: logoutOwner,
  getCurrentOwner: getCurrentOwner
};
