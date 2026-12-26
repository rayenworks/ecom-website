const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const settings = require('../config/settings');
const ALGERIA_WILAYAS = require('../../js/wilayas');

function isValidWilaya(wilaya) {
  for (let i = 0; i < ALGERIA_WILAYAS.length; i++) {
    if (ALGERIA_WILAYAS[i] === wilaya) {
      return true;
    }
  }
  return false;
}

function isValidPhone(phone) {
  return /^(\+213|00213|0)([5-7]\d{8}|[2-4]\d{7})$/.test(phone.replace(/[ -]/g, ''));
}

function fail(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function runInTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async function () {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

const NEXT_STATUSES = {
  new: ['confirmed', 'cancelled'],
  pending_confirmation: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'refused', 'returned'],
  delivered: ['returned'],
  refused: [],
  returned: [],
  cancelled: []
};

function mergeOrderItems(rawItems) {
  const merged = [];

  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i];
    if (!item || typeof item.productId !== 'string' || typeof item.size !== 'string') {
      return null;
    }

    const productId = item.productId.trim();
    const size = item.size.trim();
    const quantity = Number(item.quantity);

    if (!mongoose.Types.ObjectId.isValid(productId) || !size) {
      return null;
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return null;
    }

    let found = false;
    for (let j = 0; j < merged.length; j++) {
      if (merged[j].productId === productId && merged[j].size === size) {
        merged[j].quantity = merged[j].quantity + quantity;
        found = true;
        break;
      }
    }

    if (!found) {
      merged.push({
        productId: productId,
        size: size,
        quantity: quantity
      });
    }
  }

  return merged;
}

async function restoreOrderStock(items, session) {
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    await Product.updateOne(
      {
        _id: item.productId,
        'sizes.size': item.size
      },
      {
        $inc: {
          'sizes.$.stock': item.quantity
        }
      },
      { session: session }
    );
  }
}

async function createOrder(req, res, next) {
  try {
    let customerName = '';
    if (req.body && typeof req.body.customerName === 'string') {
      customerName = req.body.customerName.trim();
    }

    let phone = '';
    if (req.body && typeof req.body.phone === 'string') {
      phone = req.body.phone.trim();
    }

    let wilaya = '';
    if (req.body && typeof req.body.wilaya === 'string') {
      wilaya = req.body.wilaya.trim();
    }

    let commune = '';
    if (req.body && typeof req.body.commune === 'string') {
      commune = req.body.commune.trim();
    }

    let address = '';
    if (req.body && typeof req.body.address === 'string') {
      address = req.body.address.trim();
    }

    if (!customerName || !phone || !wilaya || !commune || !address) {
      return res.status(400).json({ message: 'All customer and delivery fields are required.' });
    }

    if (!isValidWilaya(wilaya)) {
      return res.status(400).json({ message: 'Please select a valid wilaya.' });
    }

    if (!isValidPhone(phone)) {
      return res.status(400).json({ message: 'Please enter a valid phone number.' });
    }

    if (!req.body || !Array.isArray(req.body.items) || req.body.items.length === 0) {
      return res.status(400).json({ message: 'Your order must contain at least one item.' });
    }

    const requestedItems = mergeOrderItems(req.body.items);
    if (!requestedItems || requestedItems.length === 0) {
      return res.status(400).json({ message: 'Order items are invalid.' });
    }

    if (requestedItems.length > 5 || requestedItems.some(function (item) { return item.quantity > 3; })) {
      return res.status(400).json({ message: 'Maximum 5 different items and 3 of each.' });
    }

    const order = await runInTransaction(async function (session) {
      const orderItems = [];
      let total = 0;

      for (const requested of requestedItems) {
        const product = await Product.findOneAndUpdate(
          {
            _id: requested.productId,
            sizes: { $elemMatch: { size: requested.size, stock: { $gte: requested.quantity } } }
          },
          { $inc: { 'sizes.$.stock': -requested.quantity } },
          { new: true, session: session }
        );

        if (!product) {
          throw fail(400, 'An item in your cart is no longer available in that quantity.');
        }

        orderItems.push({
          productId: product._id,
          name: product.name,
          size: requested.size,
          quantity: requested.quantity,
          price: product.price
        });
        total += product.price * requested.quantity;
      }

      const created = await Order.create([{
        customerName: customerName,
        phone: phone,
        wilaya: wilaya,
        commune: commune,
        address: address,
        items: orderItems,
        total: total,
        statusHistory: [{ status: 'pending_confirmation' }]
      }], { session: session });
      return created[0];
    });

    res.status(201).json({
      message: 'Order placed successfully.',
      order: { id: order._id, total: order.total, status: order.status, createdAt: order.createdAt }
    });
  } catch (error) {
    next(error);
  }
}

async function getOrders(req, res, next) {
  try {
    const filter = {};

    if (req.query.status && typeof req.query.status === 'string') {
      const statusValue = req.query.status.trim();
      let isValidStatus = false;
      for (let i = 0; i < settings.ORDER_STATUSES.length; i++) {
        if (settings.ORDER_STATUSES[i] === statusValue) {
          isValidStatus = true;
          break;
        }
      }

      if (!isValidStatus) {
        return res.status(400).json({ message: 'Invalid status filter.' });
      }

      if (statusValue === 'pending_confirmation') {
        filter.status = { $in: ['pending_confirmation', 'new'] };
      } else {
        filter.status = statusValue;
      }
    }

    const dateFilter = {};
    if (req.query.startDate && typeof req.query.startDate === 'string') {
      const start = new Date(req.query.startDate + 'T00:00:00.000+01:00');
      if (isNaN(start.getTime())) {
        return res.status(400).json({ message: 'Invalid start date.' });
      }
      dateFilter.$gte = start;
    }

    if (req.query.endDate && typeof req.query.endDate === 'string') {
      const end = new Date(req.query.endDate + 'T23:59:59.999+01:00');
      if (isNaN(end.getTime())) {
        return res.status(400).json({ message: 'Invalid end date.' });
      }
      dateFilter.$lte = end;
    }

    if (dateFilter.$gte || dateFilter.$lte) {
      filter.createdAt = dateFilter;
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const orders = await Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * 50).limit(51);
    res.json({ orders: orders.slice(0, 50), hasMore: orders.length > 50 });
  } catch (error) {
    next(error);
  }
}

async function getOrderById(req, res, next) {
  try {
    const orderId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    res.json({ order: order });
  } catch (error) {
    next(error);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const orderId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID.' });
    }

    let newStatus = '';
    if (req.body && typeof req.body.status === 'string') {
      newStatus = req.body.status.trim();
    }

    let isValidStatus = false;
    for (let i = 0; i < settings.ORDER_STATUSES.length; i++) {
      if (settings.ORDER_STATUSES[i] === newStatus) {
        isValidStatus = true;
        break;
      }
    }

    if (!isValidStatus) {
      return res.status(400).json({ message: 'Invalid order status.' });
    }

    let reason = '';
    if (req.body && typeof req.body.reason === 'string') {
      reason = req.body.reason.trim();
    }

    if ((newStatus === 'cancelled' || newStatus === 'returned') && !reason) {
      return res.status(400).json({ message: 'Please provide a reason for cancelled or returned orders.' });
    }

    let trackingCode = '';
    if (req.body && typeof req.body.trackingCode === 'string') {
      trackingCode = req.body.trackingCode.trim();
    }

    const order = await runInTransaction(async function (session) {
      const found = await Order.findById(orderId).session(session);
      if (!found) {
        throw fail(404, 'Order not found.');
      }
      if (newStatus !== found.status && !NEXT_STATUSES[found.status].includes(newStatus)) {
        throw fail(400, 'This status change is not allowed.');
      }
      if (newStatus === 'cancelled' && !found.stockRestored) {
        await restoreOrderStock(found.items, session);
        found.stockRestored = true;
      }
      if (newStatus === 'shipped' && trackingCode) {
        found.trackingCode = trackingCode;
      }
      found.status = newStatus;
      found.statusReason = reason;
      found.statusHistory.push({ status: newStatus, reason: reason });
      return found.save({ session: session });
    });

    res.json({ message: 'Order status updated.', order: order });
  } catch (error) {
    next(error);
  }
}

async function confirmReturnReceived(req, res, next) {
  try {
    const orderId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID.' });
    }

    const order = await runInTransaction(async function (session) {
      const found = await Order.findById(orderId).session(session);
      if (!found) {
        throw fail(404, 'Order not found.');
      }
      if (found.status !== 'returned' && found.status !== 'refused') {
        throw fail(400, 'Order must be refused or returned first.');
      }
      if (found.stockRestored) {
        throw fail(400, 'Stock was already restored.');
      }
      await restoreOrderStock(found.items, session);
      found.stockRestored = true;
      return found.save({ session: session });
    });

    res.json({ message: 'Returned item confirmed and stock restored.', order: order });
  } catch (error) {
    next(error);
  }
}

async function updateOrderTracking(req, res, next) {
  try {
    const orderId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID.' });
    }

    let trackingCode = '';
    if (req.body && typeof req.body.trackingCode === 'string') {
      trackingCode = req.body.trackingCode.trim();
    }

    if (!trackingCode) {
      return res.status(400).json({ message: 'Tracking code is required.' });
    }

    let deliveryCompany = '';
    if (req.body && typeof req.body.deliveryCompany === 'string' && req.body.deliveryCompany.trim()) {
      deliveryCompany = req.body.deliveryCompany.trim();
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    order.trackingCode = trackingCode;
    order.deliveryCompany = deliveryCompany;

    await order.save();

    res.json({
      message: 'Tracking code saved.',
      order: order
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createOrder: createOrder,
  getOrders: getOrders,
  getOrderById: getOrderById,
  updateOrderStatus: updateOrderStatus,
  confirmReturnReceived: confirmReturnReceived,
  updateOrderTracking: updateOrderTracking
};