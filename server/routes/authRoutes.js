const express = require('express');
const authController = require('../controllers/authController');
const requireOwner = require('../middleware/requireOwner');
const rateLimiter = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/login', rateLimiter.loginRateLimiter, authController.loginOwner);
router.post('/logout', requireOwner, authController.logoutOwner);
router.get('/me', requireOwner, authController.getCurrentOwner);

module.exports = router;
