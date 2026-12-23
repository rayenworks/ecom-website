let latestProductsMap = {};

function showCartFeedback(message, isError) {
  const feedbackElement = document.getElementById('cart-feedback');
  if (!feedbackElement) {
    return;
  }

  feedbackElement.textContent = message;
  feedbackElement.classList.remove('feedback-error', 'feedback-success');

  if (message) {
    if (isError) {
      feedbackElement.classList.add('feedback-error');
    } else {
      feedbackElement.classList.add('feedback-success');
    }
  }
}

function getLiveStockForItem(productId, sizeName) {
  const product = latestProductsMap[productId];
  if (!product || !Array.isArray(product.sizes)) {
    return null;
  }

  for (let i = 0; i < product.sizes.length; i++) {
    if (product.sizes[i].size === sizeName) {
      return product.sizes[i].stock;
    }
  }

  return 0;
}

function renderCartPage() {
  const container = document.getElementById('cart-container');
  if (!container) {
    return;
  }

  const cartItems = getCart();
  container.innerHTML = '';

  if (cartItems.length === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.className = 'card cart-empty';

    const emptyText = document.createElement('p');
    emptyText.className = 'cart-empty-text';
    emptyText.textContent = 'Your cart is empty.';
    emptyBox.appendChild(emptyText);

    const shopLink = document.createElement('a');
    shopLink.href = '/#shop';
    shopLink.className = 'btn btn-pill';
    shopLink.textContent = 'Browse shop';
    emptyBox.appendChild(shopLink);

    container.appendChild(emptyBox);
    return;
  }

  const list = document.createElement('div');
  list.className = 'cart-list';

  let totalAmount = 0;
  let hasStockProblem = false;

  for (let i = 0; i < cartItems.length; i++) {
    const item = cartItems[i];
    const liveStock = getLiveStockForItem(item.productId, item.size);
    const subtotal = Number(item.price) * Number(item.quantity);
    totalAmount = totalAmount + subtotal;

    const row = document.createElement('div');
    row.className = 'card cart-item';

    const img = document.createElement('img');
    img.className = 'cart-item-image';
    img.src = item.image || '';
    img.alt = item.name;
    row.appendChild(img);

    const info = document.createElement('div');
    info.className = 'cart-item-info';

    const title = document.createElement('h2');
    title.className = 'cart-item-name';
    title.textContent = item.name;
    info.appendChild(title);

    const meta = document.createElement('p');
    meta.className = 'cart-item-meta';
    meta.textContent = 'Size: ' + item.size + ' | Price: ' + item.price + ' DZD';
    info.appendChild(meta);

    if (liveStock !== null && liveStock < item.quantity) {
      hasStockProblem = true;
      const stockWarning = document.createElement('p');
      stockWarning.className = 'feedback-message feedback-error';
      if (liveStock <= 0) {
        stockWarning.textContent = 'Sold out in this size. Please remove this item.';
      } else {
        stockWarning.textContent = 'Only ' + liveStock + ' left in stock for size ' + item.size + '.';
      }
      info.appendChild(stockWarning);
    }

    row.appendChild(info);

    const actions = document.createElement('div');
    actions.className = 'cart-item-actions';

    const qtyInput = document.createElement('input');
    qtyInput.type = 'number';
    qtyInput.className = 'form-input cart-qty-input';
    qtyInput.min = '1';
    qtyInput.value = String(item.quantity);
    qtyInput.setAttribute('aria-label', 'Quantity for ' + item.name);

    if (liveStock !== null && liveStock > 0) {
      qtyInput.max = String(liveStock);
    }

    qtyInput.addEventListener('change', function () {
      const requestedQty = Number(qtyInput.value);

      if (!Number.isInteger(requestedQty) || requestedQty < 1) {
        qtyInput.value = String(item.quantity);
        showCartFeedback('Quantity must be at least 1.', true);
        return;
      }

      if (liveStock !== null && requestedQty > liveStock) {
        qtyInput.value = String(item.quantity);
        showCartFeedback(
          'Only ' + liveStock + ' left in stock for ' + item.name + ' (size ' + item.size + ').',
          true
        );
        return;
      }

      showCartFeedback('', false);
      updateCartItemQuantity(item.productId, item.size, requestedQty);
      renderCartPage();
    });

    actions.appendChild(qtyInput);

    const subtotalEl = document.createElement('span');
    subtotalEl.className = 'cart-item-subtotal';
    subtotalEl.textContent = subtotal + ' DZD';
    actions.appendChild(subtotalEl);

    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'btn btn-danger';
    removeButton.textContent = 'Remove';

    removeButton.addEventListener('click', function () {
      showCartFeedback('', false);
      removeCartItem(item.productId, item.size);
      renderCartPage();
    });

    actions.appendChild(removeButton);
    row.appendChild(actions);
    list.appendChild(row);
  }

  container.appendChild(list);

  const summary = document.createElement('div');
  summary.className = 'card cart-summary';

  const totalBlock = document.createElement('div');
  const totalLabel = document.createElement('p');
  totalLabel.className = 'cart-total-label';
  totalLabel.textContent = 'Total';

  const totalValue = document.createElement('p');
  totalValue.className = 'cart-total-value';
  totalValue.textContent = totalAmount + ' DZD';

  totalBlock.appendChild(totalLabel);
  totalBlock.appendChild(totalValue);
  summary.appendChild(totalBlock);

  const summaryActions = document.createElement('div');
  summaryActions.className = 'cart-summary-actions';

  const continueLink = document.createElement('a');
  continueLink.href = '/#shop';
  continueLink.className = 'btn';
  continueLink.textContent = 'Continue shopping';
  summaryActions.appendChild(continueLink);

  if (hasStockProblem) {
    const disabledBtn = document.createElement('button');
    disabledBtn.type = 'button';
    disabledBtn.className = 'btn btn-primary';
    disabledBtn.disabled = true;
    disabledBtn.textContent = 'Fix stock to checkout';
    summaryActions.appendChild(disabledBtn);
  } else {
    const checkoutLink = document.createElement('a');
    checkoutLink.href = '/pages/checkout.html';
    checkoutLink.className = 'btn btn-primary';
    checkoutLink.textContent = 'Proceed to checkout';
    summaryActions.appendChild(checkoutLink);
  }

  summary.appendChild(summaryActions);
  container.appendChild(summary);
}

async function initializeCartPage() {
  try {
    const data = await apiRequest('/api/products');
    const products = data.products || [];
    latestProductsMap = {};

    for (let i = 0; i < products.length; i++) {
      latestProductsMap[products[i]._id] = products[i];
    }
  } catch (error) {
    showCartFeedback('Could not check latest stock from server.', true);
  }

  renderCartPage();
}

document.addEventListener('DOMContentLoaded', function () {
  initializeCartPage();
});
