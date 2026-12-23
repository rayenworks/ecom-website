function findSizeEntry(sizes, sizeName) {
  for (let i = 0; i < sizes.length; i++) {
    if (sizes[i].size === sizeName) {
      return sizes[i];
    }
  }
  return null;
}

function getFirstAvailableSize(sizes) {
  for (let i = 0; i < sizes.length; i++) {
    if (sizes[i].stock > 0) {
      return sizes[i];
    }
  }
  return null;
}

function showCardFeedback(element, message, isError) {
  element.textContent = message;
  element.classList.remove('feedback-error', 'feedback-success');

  if (message) {
    if (isError) {
      element.classList.add('feedback-error');
    } else {
      element.classList.add('feedback-success');
    }
  }
}

function buildProductCard(product) {
  const card = document.createElement('article');
  card.className = 'card product-card';

  const imageWrap = document.createElement('div');
  imageWrap.className = 'product-image-wrap';

  const img = document.createElement('img');
  img.className = 'product-image';
  if (product.images && product.images.length > 0) {
    img.src = product.images[0];
  }
  img.alt = product.name;
  imageWrap.appendChild(img);
  card.appendChild(imageWrap);

  const body = document.createElement('div');
  body.className = 'product-body';

  const header = document.createElement('div');
  header.className = 'product-header';

  const title = document.createElement('h3');
  title.className = 'product-name';
  title.textContent = product.name;
  header.appendChild(title);

  const firstAvailable = getFirstAvailableSize(product.sizes || []);
  const allSoldOut = firstAvailable === null;

  if (allSoldOut) {
    const soldOutBadge = document.createElement('span');
    soldOutBadge.className = 'badge-sold-out';
    soldOutBadge.textContent = 'Sold out';
    header.appendChild(soldOutBadge);
  }

  body.appendChild(header);

  const price = document.createElement('p');
  price.className = 'product-price';
  price.textContent = product.price + ' DZD';
  body.appendChild(price);

  const controls = document.createElement('div');
  controls.className = 'product-controls';

  const sizeField = document.createElement('div');
  sizeField.className = 'form-field';

  const sizeLabel = document.createElement('label');
  sizeLabel.className = 'form-label';
  sizeLabel.textContent = 'Size';

  const sizeSelectId = 'size-' + product._id;
  sizeLabel.setAttribute('for', sizeSelectId);

  const sizeSelect = document.createElement('select');
  sizeSelect.id = sizeSelectId;
  sizeSelect.className = 'form-select';

  const productSizes = product.sizes || [];
  for (let i = 0; i < productSizes.length; i++) {
    const sizeOption = document.createElement('option');
    sizeOption.value = productSizes[i].size;

    if (productSizes[i].stock <= 0) {
      sizeOption.textContent = productSizes[i].size + ' (Sold out)';
      sizeOption.disabled = true;
    } else {
      sizeOption.textContent = productSizes[i].size;
    }

    sizeSelect.appendChild(sizeOption);
  }

  if (firstAvailable) {
    sizeSelect.value = firstAvailable.size;
  } else {
    sizeSelect.disabled = true;
  }

  sizeField.appendChild(sizeLabel);
  sizeField.appendChild(sizeSelect);
  controls.appendChild(sizeField);

  const quantityField = document.createElement('div');
  quantityField.className = 'form-field';

  const quantityLabel = document.createElement('label');
  quantityLabel.className = 'form-label';
  quantityLabel.textContent = 'Qty';

  const quantityInputId = 'qty-' + product._id;
  quantityLabel.setAttribute('for', quantityInputId);

  const quantityInput = document.createElement('input');
  quantityInput.id = quantityInputId;
  quantityInput.type = 'number';
  quantityInput.className = 'form-input';
  quantityInput.min = '1';
  quantityInput.value = '1';

  if (firstAvailable) {
    quantityInput.max = String(firstAvailable.stock);
  } else {
    quantityInput.disabled = true;
  }

  quantityField.appendChild(quantityLabel);
  quantityField.appendChild(quantityInput);
  controls.appendChild(quantityField);

  body.appendChild(controls);

  const addButton = document.createElement('button');
  addButton.type = 'button';
  addButton.className = 'btn btn-primary';
  addButton.textContent = 'Add to cart';

  if (allSoldOut) {
    addButton.disabled = true;
  }

  body.appendChild(addButton);

  const feedback = document.createElement('p');
  feedback.className = 'feedback-message';
  body.appendChild(feedback);

  sizeSelect.addEventListener('change', function () {
    const chosen = findSizeEntry(productSizes, sizeSelect.value);
    if (chosen && chosen.stock > 0) {
      quantityInput.max = String(chosen.stock);
    }
    showCardFeedback(feedback, '', false);
  });

  addButton.addEventListener('click', function () {
    if (allSoldOut) {
      return;
    }

    const chosenSize = findSizeEntry(productSizes, sizeSelect.value);
    if (!chosenSize || chosenSize.stock <= 0) {
      showCardFeedback(feedback, 'This size is sold out.', true);
      return;
    }

    const requestedQty = Number(quantityInput.value);
    if (!Number.isInteger(requestedQty) || requestedQty < 1) {
      showCardFeedback(feedback, 'Please enter a valid quantity.', true);
      return;
    }

    if (requestedQty > chosenSize.stock) {
      showCardFeedback(
        feedback,
        'Only ' + chosenSize.stock + ' left in stock for size ' + chosenSize.size + '.',
        true
      );
      return;
    }

    const result = addItemToCart(product, chosenSize.size, requestedQty, chosenSize.stock);
    if (!result.ok) {
      showCardFeedback(feedback, result.message, true);
      return;
    }

    showCardFeedback(feedback, result.message, false);
  });

  card.appendChild(body);
  return card;
}

async function loadShopProducts() {
  const container = document.getElementById('shop-container');
  if (!container) {
    return;
  }

  try {
    const data = await apiRequest('/api/products');
    const products = data.products || [];

    container.innerHTML = '';

    if (products.length === 0) {
      const emptyMessage = document.createElement('p');
      emptyMessage.className = 'empty-state';
      emptyMessage.textContent = 'No products available yet.';
      container.appendChild(emptyMessage);
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'shop-grid';

    for (let i = 0; i < products.length; i++) {
      const card = buildProductCard(products[i]);
      grid.appendChild(card);
    }

    container.appendChild(grid);
  } catch (error) {
    container.innerHTML = '';
    const errorMessage = document.createElement('p');
    errorMessage.className = 'feedback-message feedback-error';
    errorMessage.textContent = 'Could not load products right now.';
    container.appendChild(errorMessage);
  }
}

document.addEventListener('DOMContentLoaded', function () {
  loadShopProducts();
});
