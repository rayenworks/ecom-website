const CART_STORAGE_KEY = 'ecom_cart';

function getCart() {
  const rawCart = localStorage.getItem(CART_STORAGE_KEY);
  if (!rawCart) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawCart);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return [];
  } catch (error) {
    return [];
  }
}

function saveCart(cartItems) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
  updateCartCount();
}

function getCartTotalCount() {
  const cartItems = getCart();
  let totalCount = 0;

  for (let i = 0; i < cartItems.length; i++) {
    totalCount = totalCount + Number(cartItems[i].quantity);
  }

  return totalCount;
}

function updateCartCount() {
  const badgeElement = document.getElementById('cart-count');
  if (!badgeElement) {
    return;
  }

  badgeElement.textContent = String(getCartTotalCount());
}

function addItemToCart(product, selectedSize, quantity, maxStock) {
  const cartItems = getCart();
  let foundIndex = -1;

  for (let i = 0; i < cartItems.length; i++) {
    if (cartItems[i].productId === product._id && cartItems[i].size === selectedSize) {
      foundIndex = i;
      break;
    }
  }

  let currentQuantityInCart = 0;
  if (foundIndex !== -1) {
    currentQuantityInCart = Number(cartItems[foundIndex].quantity);
  }

  const newQuantity = currentQuantityInCart + quantity;
  if (newQuantity > maxStock) {
    return {
      ok: false,
      message: 'Only ' + maxStock + ' left in stock for size ' + selectedSize + '.'
    };
  }

  let firstImage = '';
  if (product.images && product.images.length > 0) {
    firstImage = product.images[0];
  }

  if (foundIndex !== -1) {
    cartItems[foundIndex].quantity = newQuantity;
    cartItems[foundIndex].name = product.name;
    cartItems[foundIndex].price = product.price;
    cartItems[foundIndex].image = firstImage;
  } else {
    cartItems.push({
      productId: product._id,
      name: product.name,
      price: product.price,
      image: firstImage,
      size: selectedSize,
      quantity: quantity
    });
  }

  saveCart(cartItems);

  return {
    ok: true,
    message: 'Added to cart.'
  };
}

function updateCartItemQuantity(productId, size, newQuantity) {
  const cartItems = getCart();

  for (let i = 0; i < cartItems.length; i++) {
    if (cartItems[i].productId === productId && cartItems[i].size === size) {
      cartItems[i].quantity = newQuantity;
      break;
    }
  }

  saveCart(cartItems);
}

function removeCartItem(productId, size) {
  const cartItems = getCart();
  const updatedItems = [];

  for (let i = 0; i < cartItems.length; i++) {
    const isMatch = cartItems[i].productId === productId && cartItems[i].size === size;
    if (!isMatch) {
      updatedItems.push(cartItems[i]);
    }
  }

  saveCart(updatedItems);
}

function clearCart() {
  localStorage.removeItem(CART_STORAGE_KEY);
  updateCartCount();
}
