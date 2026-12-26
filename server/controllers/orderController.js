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
  if (phone.length < 9 || phone.length > 20) {
    return false;
  }

  const allowedChars = '0123456789+ -';
  let digitCount = 0;

  for (let i = 0; i < phone.length; i++) {
    const ch = phone[i];
    if (allowedChars.indexOf(ch) === -1) {
      return false;
    }
    if (ch >= '0' && ch <= '9') {
      digitCount = digitCount + 1;
    }
  }

  return digitCount >= 9;
}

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

async function restoreOrderStock(items) {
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
      }
    );
  }
}

async function createOrder(req, res, next) {
  const deductedItems = [];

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
    
    const orderItems = [];
    let total = 0;

    for (let i = 0; i < requestedItems.length; i++) {
      const requested = requestedItems[i];
      const product = await Product.findById(requested.productId);

      if (!product) {
        await restoreOrderStock(deductedItems);
        return res.status(404).json({ message: 'One of the products in your cart no longer exists.' });
      }

      let matchedSize = null;
      for (let j = 0; j < product.sizes.length; j++) {
        if (product.sizes[j].size === requested.size) {
          matchedSize = product.sizes[j];
          break;
        }
      }

      if (!matchedSize) {
        await restoreOrderStock(deductedItems);
        return res.status(400).json({
          message: 'Size ' + requested.size + ' is not available for ' + product.name + '.'
        });
      }

      if (matchedSize.stock < requested.quantity) {
        await restoreOrderStock(deductedItems);
        return res.status(400).json({
          message: 'Not enough stock for ' + product.name + ' (size ' + requested.size + '). Available: ' + matchedSize.stock + '.'
        });
      }

      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: product._id,
          sizes: {
            $elemMatch: {
              size: requested.size,
              stock: { $gte: requested.quantity }
            }
          }
        },
        {
          $inc: {
            'sizes.$.stock': -requested.quantity
          }
        },
        { new: true }
      );

      if (!updatedProduct) {
        await restoreOrderStock(deductedItems);
        return res.status(400).json({
          message: 'Not enough stock for ' + product.name + ' (size ' + requested.size + ').'
        });
      }

      deductedItems.push({
        productId: product._id,
        size: requested.size,
        quantity: requested.quantity
      });

      orderItems.push({
        productId: product._id,
        name: product.name,
        size: requested.size,
        quantity: requested.quantity,
        price: product.price
      });

      total = total + product.price * requested.quantity;
    }

    const order = await Order.create({
      customerName: customerName,
      phone: phone,
      wilaya: wilaya,
      commune: commune,
      address: address,
      items: orderItems,
      total: total,
      status: 'pending_confirmation',
      statusReason: '',
      statusHistory: [
        {
          status: 'pending_confirmation',
          reason: '',
          date: new Date()
        }
      ],
      deliveryCompany: '',
      trackingCode: ''
    });

    res.status(201).json({
      message: 'Order placed successfully.',
      order: {
        id: order._id,
        total: order.total,
        status: order.status,
        createdAt: order.createdAt
      }
    });
  } catch (error) {
    if (deductedItems.length > 0) {
      await restoreOrderStock(deductedItems);
    }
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
      const start = new Date(req.query.startDate + 'T00:00:00.000Z');
      if (isNaN(start.getTime())) {
        return res.status(400).json({ message: 'Invalid start date.' });
      }
      dateFilter.$gte = start;
    }

    if (req.query.endDate && typeof req.query.endDate === 'string') {
      const end = new Date(req.query.endDate + 'T23:59:59.999Z');
      if (isNaN(end.getTime())) {
        return res.status(400).json({ message: 'Invalid end date.' });
      }
      dateFilter.$lte = end;
    }

    if (dateFilter.$gte || dateFilter.$lte) {
      filter.createdAt = dateFilter;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json({ orders: orders });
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

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    
    if (order.stockRestored && newStatus !== order.status) {
      return res.status(400).json({ message: 'This order is closed.' });
    }

    if (newStatus === 'cancelled' && !order.stockRestored) {
      const lockedOrder = await Order.findOneAndUpdate(
        { _id: order._id, stockRestored: false },
        { $set: { stockRestored: true } },
        { new: true }
      );
      if (lockedOrder) {
        await restoreOrderStock(order.items);
        order.stockRestored = true;
      }
    }

    if (newStatus === 'shipped' && trackingCode) {
      order.trackingCode = trackingCode;
    }

    order.status = newStatus;
    order.statusReason = reason;
    order.statusHistory.push({
      status: newStatus,
      reason: reason,
      date: new Date()
    });

    await order.save();

    res.json({
      message: 'Order status updated.',
      order: order
    });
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

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

        if (order.status !== 'returned' && order.status !== 'refused') {
      return res.status(400).json({ message: 'Order must be refused or returned first.' });
    }

    if (order.stockRestored) {
      return res.status(400).json({ message: 'Stock for this returned order was already restored.' });
    }

    const lockedOrder = await Order.findOneAndUpdate(
      { _id: order._id, stockRestored: false },
      { $set: { stockRestored: true } },
      { new: true }
    );

    if (!lockedOrder) {
      return res.status(400).json({ message: 'Stock for this returned order was already restored.' });
    }

    await restoreOrderStock(order.items);
    order.stockRestored = true;

    res.json({
      message: 'Returned item confirmed and stock restored.',
      order: order
    });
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

    let deliveryCompany = 'Yalidine';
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
