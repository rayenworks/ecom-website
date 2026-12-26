const express = require('express');
const orderController = require('../controllers/orderController');
const requireOwner = require('../middleware/requireOwner');
const rateLimiter = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/', rateLimiter.failedOrderRateLimiter, rateLimiter.orderRateLimiter, orderController.createOrder);
router.get('/', requireOwner, orderController.getOrders);
router.get('/:id', requireOwner, orderController.getOrderById);
router.patch('/:id/status', requireOwner, orderController.updateOrderStatus);
router.post('/:id/confirm-return', requireOwner, orderController.confirmReturnReceived);
router.patch('/:id/tracking', requireOwner, orderController.updateOrderTracking);

module.exports = router;
