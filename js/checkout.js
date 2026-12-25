function showCheckoutFeedback(message, isError) {
  const feedbackElement = document.getElementById('checkout-feedback');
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

function isValidCheckoutPhone(phone) {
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

function renderOrderSummary(cartItems) {
  const summaryList = document.getElementById('order-summary-list');
  const summaryTotal = document.getElementById('order-summary-total');

  if (!summaryList || !summaryTotal) {
    return;
  }

  summaryList.innerHTML = '';
  let total = 0;

  for (let i = 0; i < cartItems.length; i++) {
    const item = cartItems[i];
    const lineTotal = Number(item.price) * Number(item.quantity);
    total = total + lineTotal;

    const row = document.createElement('div');
    row.className = 'summary-item';

    const left = document.createElement('div');
    const nameEl = document.createElement('div');
    nameEl.textContent = item.name;
    const metaEl = document.createElement('div');
    metaEl.className = 'summary-item-meta';
    metaEl.textContent = 'Size: ' + item.size + ' x ' + item.quantity;

    left.appendChild(nameEl);
    left.appendChild(metaEl);

    const right = document.createElement('div');
    right.textContent = lineTotal + ' DZD';

    row.appendChild(left);
    row.appendChild(right);
    summaryList.appendChild(row);
  }

  summaryTotal.textContent = total + ' DZD';
}

function populateWilayaOptions() {
  const wilayaSelect = document.getElementById('wilaya');
  if (!wilayaSelect || typeof ALGERIA_WILAYAS === 'undefined') {
    return;
  }

  for (let i = 0; i < ALGERIA_WILAYAS.length; i++) {
    const option = document.createElement('option');
    option.value = ALGERIA_WILAYAS[i];
    option.textContent = ALGERIA_WILAYAS[i];
    wilayaSelect.appendChild(option);
  }
}

function initializeCheckoutPage() {
  populateWilayaOptions();

  const emptyBox = document.getElementById('checkout-empty');
  const contentBox = document.getElementById('checkout-content');
  const successBox = document.getElementById('checkout-success');
  const form = document.getElementById('checkout-form');
  const submitButton = document.getElementById('place-order-btn');

  const cartItems = getCart();
  if (cartItems.length === 0) {
    emptyBox.classList.remove('is-hidden');
    return;
  }

  contentBox.classList.remove('is-hidden');
  renderOrderSummary(cartItems);

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    showCheckoutFeedback('', false);

    const customerName = document.getElementById('customerName').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const wilaya = document.getElementById('wilaya').value.trim();
    const commune = document.getElementById('commune').value.trim();
    const address = document.getElementById('address').value.trim();

    if (!customerName || !phone || !wilaya || !commune || !address) {
      showCheckoutFeedback('Please fill in all fields.', true);
      return;
    }

    if (typeof ALGERIA_WILAYAS !== 'undefined' && ALGERIA_WILAYAS.indexOf(wilaya) === -1) {
      showCheckoutFeedback('Please select a valid wilaya.', true);
      return;
    }

    if (!isValidCheckoutPhone(phone)) {
      showCheckoutFeedback('Please enter a valid phone number.', true);
      return;
    }

    const currentCart = getCart();
    if (currentCart.length === 0) {
      showCheckoutFeedback('Your cart is empty.', true);
      return;
    }

    const itemsPayload = [];
    for (let i = 0; i < currentCart.length; i++) {
      itemsPayload.push({
        productId: currentCart[i].productId,
        size: currentCart[i].size,
        quantity: Number(currentCart[i].quantity)
      });
    }

    submitButton.disabled = true;
    submitButton.textContent = 'Placing order...';

    try {
      const response = await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName: customerName,
          phone: phone,
          wilaya: wilaya,
          commune: commune,
          address: address,
          items: itemsPayload
        })
      });

      clearCart();
      contentBox.classList.add('is-hidden');
      successBox.classList.remove('is-hidden');

      const details = document.getElementById('order-confirmation-details');
      details.textContent = 'Order ID: ' + response.order.id + ' | Total: ' + response.order.total + ' DZD';
    } catch (error) {
      showCheckoutFeedback(error.message, true);
      submitButton.disabled = false;
      submitButton.textContent = 'Place order';
    }
  });
}

document.addEventListener('DOMContentLoaded', function () {
  initializeCheckoutPage();
});
