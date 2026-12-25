const mongoose = require('mongoose');

const productSizeSchema = new mongoose.Schema(
  {
    size: {
      type: String,
      required: true,
      trim: true
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    }
  },
  {
    _id: false
  }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    category: {
      type: String,
      enum: ['top', 'bottom', 'accessories'],
      default: 'top'
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    images: [
      {
        type: String,
        required: true
      }
    ],
    sizes: [productSizeSchema]
  },
  {
    timestamps: true
  }
);

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
