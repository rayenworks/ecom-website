const Product = require('../models/Product');
const Order = require('../models/Order');
const settings = require('../config/settings');

async function getDashboardSummary(req, res, next) {
  try {
    const products = await Product.find().sort({ name: 1 });
    const orders = await Order.find();

    const stockSummary = [];
    for (let i = 0; i < products.length; i++) {
      const product = products[i];
      const sizeRows = [];

      for (let j = 0; j < product.sizes.length; j++) {
        const sizeObj = product.sizes[j];
        sizeRows.push({
          size: sizeObj.size,
          stock: sizeObj.stock,
          isLowStock: sizeObj.stock <= settings.LOW_STOCK_THRESHOLD
        });
      }

      stockSummary.push({
        id: product._id,
        name: product.name,
        sizes: sizeRows
      });
    }

    const orderCounts = {};
    for (let i = 0; i < settings.ORDER_STATUSES.length; i++) {
      const statusName = settings.ORDER_STATUSES[i];
      orderCounts[statusName] = 0;
    }

    let expectedRevenue = 0;
    let cashReceived = 0;

    for (let i = 0; i < orders.length; i++) {
      const order = orders[i];
      let mappedStatus = order.status;
      if (mappedStatus === 'new') {
        mappedStatus = 'pending_confirmation';
      }

      if (orderCounts[mappedStatus] !== undefined) {
        orderCounts[mappedStatus] = orderCounts[mappedStatus] + 1;
      }

      if (mappedStatus !== 'cancelled' && mappedStatus !== 'returned') {
        expectedRevenue = expectedRevenue + order.total;
      }

      if (mappedStatus === 'delivered') {
        cashReceived = cashReceived + order.total;
      }
    }

    res.json({
      lowStockThreshold: settings.LOW_STOCK_THRESHOLD,
      stockSummary: stockSummary,
      orderCounts: orderCounts,
      expectedRevenue: expectedRevenue,
      cashReceived: cashReceived
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getDashboardSummary: getDashboardSummary
};
