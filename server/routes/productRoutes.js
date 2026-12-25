const express = require('express');
const productController = require('../controllers/productController');
const requireOwner = require('../middleware/requireOwner');
const uploadProductImages = require('../middleware/uploadImage');

const router = express.Router();

router.get('/', productController.getProducts);
router.get('/:id', productController.getProductById);
router.post('/', requireOwner, uploadProductImages, productController.createProduct);
router.put('/:id', requireOwner, uploadProductImages, productController.updateProduct);
router.delete('/:id', requireOwner, productController.deleteProduct);

module.exports = router;
