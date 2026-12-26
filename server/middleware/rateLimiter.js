const rateLimit = require('express-rate-limit');

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many login attempts. Please try again in 15 minutes.'
  }
});

const orderRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  skipFailedRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many orders placed from this address. Please try again later.'
  }
});

const failedOrderRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many failed attempts. Please try again later.'
  }
});

module.exports = {
  loginRateLimiter: loginRateLimiter,
  orderRateLimiter: orderRateLimiter,
  failedOrderRateLimiter: failedOrderRateLimiter
};
