const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const requireOwner = require('../middleware/requireOwner');

const router = express.Router();

router.get('/', requireOwner, dashboardController.getDashboardSummary);

module.exports = router;
