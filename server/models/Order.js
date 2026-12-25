const mongoose = require('mongoose');
const settings = require('../config/settings');

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    size: {
      type: String,
      required: true,
      trim: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    price: {
      type: Number,
      required: true,
      min: 0
    }
  },
  {
    _id: false
  }
);

const ALLOWED_ORDER_STATUSES = settings.ORDER_STATUSES.concat(['new']);

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ALLOWED_ORDER_STATUSES,
      required: true
    },
    reason: {
      type: String,
      default: '',
      trim: true
    },
    date: {
      type: Date,
      default: Date.now,
      required: true
    }
  },
  {
    _id: false
  }
);

const orderSchema = new mongoose.Schema({
  customerName: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  wilaya: {
    type: String,
    required: true,
    trim: true
  },
  commune: {
    type: String,
    required: true,
    trim: true
  },
  address: {
    type: String,
    required: true,
    trim: true
  },
  items: [orderItemSchema],
  total: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ALLOWED_ORDER_STATUSES,
    default: 'pending_confirmation',
    required: true
  },
  statusReason: {
    type: String,
    default: '',
    trim: true
  },
  statusHistory: [statusHistorySchema],
  deliveryCompany: {
    type: String,
    default: '',
    trim: true
  },
  trackingCode: {
    type: String,
    default: '',
    trim: true
  },
  stockRestored: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
