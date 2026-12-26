const mongoose = require('mongoose');
const Product = require('../models/Product');
const imageStore = require('../services/imageStore');

const VALID_CATEGORIES = ['top', 'bottom', 'accessories'];

function isValidCategory(category) {
  for (let i = 0; i < VALID_CATEGORIES.length; i++) {
    if (VALID_CATEGORIES[i] === category) {
      return true;
    }
  }
  return false;
}

function parseAndValidateSizes(rawSizes) {
  let parsedSizes = rawSizes;

  if (typeof rawSizes === 'string') {
    try {
      parsedSizes = JSON.parse(rawSizes);
    } catch (error) {
      return { error: 'Sizes data is not valid JSON.' };
    }
  }

  if (!Array.isArray(parsedSizes) || parsedSizes.length === 0) {
    return { error: 'Please add at least one size with stock.' };
  }

  const cleanedSizes = [];
  const seenNames = [];

  for (let i = 0; i < parsedSizes.length; i++) {
    const entry = parsedSizes[i];

    if (!entry || typeof entry.size !== 'string') {
      return { error: 'Each size row must have a valid size name.' };
    }

    const sizeName = entry.size.trim();
    if (!sizeName) {
      return { error: 'Size name cannot be empty.' };
    }

    const normalizedName = sizeName.toLowerCase();
    for (let j = 0; j < seenNames.length; j++) {
      if (seenNames[j] === normalizedName) {
        return { error: 'Duplicate size name: ' + sizeName };
      }
    }
    seenNames.push(normalizedName);

    const stockNumber = Number(entry.stock);
    if (!Number.isInteger(stockNumber) || stockNumber < 0) {
      return { error: 'Stock for size ' + sizeName + ' must be a whole number 0 or greater.' };
    }

    cleanedSizes.push({
      size: sizeName,
      stock: stockNumber
    });
  }

  return { sizes: cleanedSizes };
}

function parseExistingImages(rawExistingImages, allowedImages) {
  if (!rawExistingImages) {
    return [];
  }

  let parsed = rawExistingImages;
  if (typeof rawExistingImages === 'string') {
    try {
      parsed = JSON.parse(rawExistingImages);
    } catch (error) {
      return null;
    }
  }

  if (!Array.isArray(parsed)) {
    return null;
  }

  const keptImages = [];
  for (let i = 0; i < parsed.length; i++) {
    const url = parsed[i];
    if (typeof url !== 'string') {
      continue;
    }

    for (let j = 0; j < allowedImages.length; j++) {
      if (allowedImages[j] === url) {
        keptImages.push(url);
        break;
      }
    }
  }

  return keptImages;
}

async function getProducts(req, res, next) {
  try {
    const filter = {};

    if (req.query.category && typeof req.query.category === 'string') {
      const categoryValue = req.query.category.trim().toLowerCase();
      if (categoryValue && categoryValue !== 'all') {
        if (!isValidCategory(categoryValue)) {
          return res.status(400).json({ message: 'Invalid product category.' });
        }
        filter.category = categoryValue;
      }
    }

    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json({ products: products });
  } catch (error) {
    next(error);
  }
}

async function getProductById(req, res, next) {
  try {
    const productId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid product ID.' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    res.json({ product: product });
  } catch (error) {
    next(error);
  }
}

async function createProduct(req, res, next) {
  try {
    let name = '';
    if (req.body && typeof req.body.name === 'string') {
      name = req.body.name.trim();
    }

    if (!name) {
      return res.status(400).json({ message: 'Product name is required.' });
    }

    let description = '';
    if (req.body && typeof req.body.description === 'string') {
      description = req.body.description.trim();
    }

    let category = '';
    if (req.body && typeof req.body.category === 'string') {
      category = req.body.category.trim().toLowerCase();
    }

    if (!isValidCategory(category)) {
      return res.status(400).json({ message: 'Category must be top, bottom, or accessories.' });
    }

    const price = Number(req.body.price);
    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ message: 'Product price must be greater than 0.' });
    }

    const sizeValidation = parseAndValidateSizes(req.body.sizes);
    if (sizeValidation.error) {
      return res.status(400).json({ message: sizeValidation.error });
    }

    let finalSizes = sizeValidation.sizes;
    if (category === 'accessories') {
      finalSizes = [
        {
          size: 'One size',
          stock: finalSizes[0].stock
        }
      ];
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'Please upload at least one product image.' });
    }

    const imageUrls = [];
    for (let i = 0; i < req.files.length; i++) {
      const uploadedUrl = await imageStore.saveImage(req.files[i].buffer);
      imageUrls.push(uploadedUrl);
    }

    const product = await Product.create({
      name: name,
      description: description,
      category: category,
      price: price,
      images: imageUrls,
      sizes: finalSizes
    });

    res.status(201).json({
      message: 'Product created successfully.',
      product: product
    });
  } catch (error) {
    next(error);
  }
}

async function updateProduct(req, res, next) {
  try {
    const productId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid product ID.' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    let name = '';
    if (req.body && typeof req.body.name === 'string') {
      name = req.body.name.trim();
    }

    if (!name) {
      return res.status(400).json({ message: 'Product name is required.' });
    }

    let description = '';
    if (req.body && typeof req.body.description === 'string') {
      description = req.body.description.trim();
    }

    let category = '';
    if (req.body && typeof req.body.category === 'string') {
      category = req.body.category.trim().toLowerCase();
    }

    if (!isValidCategory(category)) {
      return res.status(400).json({ message: 'Category must be top, bottom, or accessories.' });
    }

    const price = Number(req.body.price);
    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ message: 'Product price must be greater than 0.' });
    }

    const sizeValidation = parseAndValidateSizes(req.body.sizes);
    if (sizeValidation.error) {
      return res.status(400).json({ message: sizeValidation.error });
    }

    let finalSizes = sizeValidation.sizes;
    if (category === 'accessories') {
      finalSizes = [
        {
          size: 'One size',
          stock: finalSizes[0].stock
        }
      ];
    }

    let keptImages = [];
    if (req.body.existingImages !== undefined) {
      const parsedImages = parseExistingImages(req.body.existingImages, product.images);
      if (parsedImages === null) {
        return res.status(400).json({ message: 'Existing images list is invalid.' });
      }
      keptImages = parsedImages;
    } else {
      keptImages = product.images.slice();
    }

    const newImageUrls = [];
    if (req.files && req.files.length > 0) {
      for (let i = 0; i < req.files.length; i++) {
        const uploadedUrl = await imageStore.saveImage(req.files[i].buffer);
        newImageUrls.push(uploadedUrl);
      }
    }

    const finalImages = keptImages.concat(newImageUrls);
    if (finalImages.length === 0) {
      return res.status(400).json({ message: 'Product must have at least one image.' });
    }

        const savedProduct = await Product.findOneAndUpdate(
      { _id: productId, updatedAt: req.body.updatedAt },
      {
        name: name,
        description: description,
        category: category,
        price: price,
        images: finalImages,
        sizes: finalSizes
      },
      { new: true, runValidators: true }
    );

    if (!savedProduct) {
            await imageStore.deleteImages(finalImages.filter(function (url) {
        return !product.images.includes(url);
      }));
      return res.status(409).json({ message: 'This product changed while you were editing. Reload the page.' });
    }

    res.json({
      message: 'Product updated successfully.',
      product: savedProduct
    });
  } catch (error) {
    next(error);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const productId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid product ID.' });
    }

    const deletedProduct = await Product.findByIdAndDelete(productId);
    if (!deletedProduct) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    
    await imageStore.deleteImages(deletedProduct.images);
        await imageStore.deleteImages(product.images.filter(function (url) {
      return !finalImages.includes(url);
    }));
    res.json({ message: 'Product deleted successfully.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProducts: getProducts,
  getProductById: getProductById,
  createProduct: createProduct,
  updateProduct: updateProduct,
  deleteProduct: deleteProduct
};
