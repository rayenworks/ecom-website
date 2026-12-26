const ORDER_STATUS_LABELS = {
  new: 'Pending confirmation',
  pending_confirmation: 'Pending confirmation',
  confirmed: 'Confirmed / ready to pack',
  shipped: 'Shipped',
  delivered: 'Delivered',
  refused: 'Refused or undelivered',
  returned: 'Customer return',
  cancelled: 'Cancelled'
};

let currentOrderId = '';

function getOrderStatusLabel(statusKey) {
  if (ORDER_STATUS_LABELS[statusKey]) {
    return ORDER_STATUS_LABELS[statusKey];
  }
  return statusKey;
}

function showOrderDetailsFeedback(message, isError) {
  const feedbackEl = document.getElementById('order-details-feedback');
  if (!feedbackEl) {
    return;
  }

  feedbackEl.textContent = message;
  feedbackEl.classList.remove('feedback-error', 'feedback-success');

  if (message) {
    if (isError) {
      feedbackEl.classList.add('feedback-error');
    } else {
      feedbackEl.classList.add('feedback-success');
    }
  }
}

function setupOrderDetailsLogout() {
  const logoutBtn = document.getElementById('logout-btn');
  if (!logoutBtn) {
    return;
  }

  logoutBtn.addEventListener('click', async function () {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error(error);
    }
    window.location.href = '/pages/admin/login.html';
  });
}

function formatDateTime(dateValue) {
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) {
    return '';
  }
  return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function buildDetailRow(labelText, valueText) {
  const row = document.createElement('div');
  row.className = 'details-row';

  const keySpan = document.createElement('span');
  keySpan.className = 'details-key';
  keySpan.textContent = labelText;

  const valSpan = document.createElement('span');
  valSpan.textContent = valueText;

  row.appendChild(keySpan);
  row.appendChild(valSpan);
  return row;
}

function toggleStatusExtraFields() {
  const selectedStatus = document.getElementById('order-status-select').value;
  const trackingField = document.getElementById('status-tracking-field');
  const reasonField = document.getElementById('status-reason-field');

  if (selectedStatus === 'shipped') {
    trackingField.classList.remove('is-hidden');
  } else {
    trackingField.classList.add('is-hidden');
  }

  if (selectedStatus === 'cancelled' || selectedStatus === 'returned') {
    reasonField.classList.remove('is-hidden');
  } else {
    reasonField.classList.add('is-hidden');
  }
}

function renderOrderDetails(order) {
  document.getElementById('order-details-content').classList.remove('is-hidden');

  const customerList = document.getElementById('customer-info-list');
  customerList.textContent = '';
  customerList.appendChild(buildDetailRow('Order ID', order._id));
  customerList.appendChild(buildDetailRow('Customer', order.customerName));
  customerList.appendChild(buildDetailRow('Phone', order.phone));
  customerList.appendChild(buildDetailRow('Wilaya', order.wilaya));
  customerList.appendChild(buildDetailRow('Commune', order.commune));
  customerList.appendChild(buildDetailRow('Address', order.address));
  customerList.appendChild(buildDetailRow('Date', formatDateTime(order.createdAt)));
  if (order.statusReason) {
    customerList.appendChild(buildDetailRow('Status reason', order.statusReason));
  }

  let selectStatus = order.status;
  if (selectStatus === 'new') {
    selectStatus = 'pending_confirmation';
  }
  document.getElementById('order-status-select').value = selectStatus;
  document.getElementById('status-tracking-input').value = order.trackingCode || '';
  document.getElementById('status-reason-input').value = order.statusReason || '';
  toggleStatusExtraFields();

  const confirmReturnWrap = document.getElementById('confirm-return-wrap');
  const returnStockStatus = document.getElementById('return-stock-status');
  returnStockStatus.textContent = '';
  returnStockStatus.classList.remove('feedback-error', 'feedback-success');

  if ((order.status === 'returned' || order.status === 'refused') && !order.stockRestored) {
    confirmReturnWrap.classList.remove('is-hidden');
  } else {
    confirmReturnWrap.classList.add('is-hidden');
  }

  if (order.stockRestored) {
    returnStockStatus.textContent = 'Stock has been restored for this order.';
    returnStockStatus.classList.add('feedback-success');
  }

  const itemsBody = document.getElementById('order-items-body');
  itemsBody.textContent = '';

  for (let i = 0; i < order.items.length; i++) {
    const item = order.items[i];
    const tr = document.createElement('tr');

    const nameTd = document.createElement('td');
    nameTd.textContent = item.name;

    const sizeTd = document.createElement('td');
    sizeTd.textContent = item.size;

    const qtyTd = document.createElement('td');
    qtyTd.textContent = String(item.quantity);

    const priceTd = document.createElement('td');
    priceTd.textContent = item.price + ' DZD';

    const subtotalTd = document.createElement('td');
    subtotalTd.textContent = item.price * item.quantity + ' DZD';

    tr.appendChild(nameTd);
    tr.appendChild(sizeTd);
    tr.appendChild(qtyTd);
    tr.appendChild(priceTd);
    tr.appendChild(subtotalTd);
    itemsBody.appendChild(tr);
  }

  document.getElementById('order-total-display').textContent = 'Total: ' + order.total + ' DZD';

  const deliveryList = document.getElementById('delivery-info-list');
  deliveryList.textContent = '';
  deliveryList.appendChild(buildDetailRow('Status', getOrderStatusLabel(order.status)));
  deliveryList.appendChild(buildDetailRow('Tracking number', order.trackingCode || 'None'));

  document.getElementById('manual-tracking-input').value = order.trackingCode || '';

  const historyList = document.getElementById('status-history-list');
  historyList.textContent = '';

  const history = order.statusHistory || [];
  for (let i = 0; i < history.length; i++) {
    const entry = history[i];
    const li = document.createElement('li');
    li.className = 'history-item';

    const leftSpan = document.createElement('span');
    const statusSpan = document.createElement('span');
    statusSpan.className = 'status-badge';
    statusSpan.textContent = getOrderStatusLabel(entry.status);
    leftSpan.appendChild(statusSpan);

    if (entry.reason) {
      const reasonText = document.createElement('span');
      reasonText.className = 'details-key';
      reasonText.textContent = ' - ' + entry.reason;
      leftSpan.appendChild(reasonText);
    }

    const dateSpan = document.createElement('span');
    dateSpan.className = 'details-key';
    dateSpan.textContent = formatDateTime(entry.date);

    li.appendChild(leftSpan);
    li.appendChild(dateSpan);
    historyList.appendChild(li);
  }
}

async function loadOrderDetails() {
  try {
    const data = await apiRequest('/api/orders/' + encodeURIComponent(currentOrderId));
    renderOrderDetails(data.order);
  } catch (error) {
    if (error.status === 401) {
      window.location.href = '/pages/admin/login.html';
      return;
    }
    showOrderDetailsFeedback(error.message, true);
  }
}

async function initializeOrderDetailsPage() {
  setupOrderDetailsLogout();

  try {
    await apiRequest('/api/auth/me');
  } catch (error) {
    if (error.status === 401) {
      window.location.href = '/pages/admin/login.html';
      return;
    }
    showOrderDetailsFeedback(error.message, true);
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const orderId = params.get('id');

  if (!orderId) {
    showOrderDetailsFeedback('No order ID provided.', true);
    return;
  }

  currentOrderId = orderId;
  loadOrderDetails();

  const statusSelect = document.getElementById('order-status-select');
  statusSelect.addEventListener('change', function () {
    toggleStatusExtraFields();
  });

  const statusForm = document.getElementById('status-update-form');
  statusForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    showOrderDetailsFeedback('', false);

    const newStatus = statusSelect.value;
    const reason = document.getElementById('status-reason-input').value.trim();
    const trackingCode = document.getElementById('status-tracking-input').value.trim();

    if ((newStatus === 'cancelled' || newStatus === 'returned') && !reason) {
      showOrderDetailsFeedback('Please enter a reason for cancelled or returned orders.', true);
      return;
    }

    try {
      const data = await apiRequest('/api/orders/' + encodeURIComponent(currentOrderId) + '/status', {
        method: 'PATCH',
        body: JSON.stringify({
          status: newStatus,
          reason: reason,
          trackingCode: trackingCode
        })
      });
      renderOrderDetails(data.order);
      showOrderDetailsFeedback('Order status updated.', false);
    } catch (error) {
      if (error.status === 401) {
        window.location.href = '/pages/admin/login.html';
        return;
      }
      showOrderDetailsFeedback(error.message, true);
    }
  });

  const confirmReturnBtn = document.getElementById('confirm-return-btn');
  confirmReturnBtn.addEventListener('click', async function () {
    showOrderDetailsFeedback('', false);
    confirmReturnBtn.disabled = true;

    try {
      const data = await apiRequest('/api/orders/' + encodeURIComponent(currentOrderId) + '/confirm-return', {
        method: 'POST'
      });
      renderOrderDetails(data.order);
      showOrderDetailsFeedback('Returned item confirmed and stock restored.', false);
    } catch (error) {
      if (error.status === 401) {
        window.location.href = '/pages/admin/login.html';
        return;
      }
      showOrderDetailsFeedback(error.message, true);
      confirmReturnBtn.disabled = false;
    }
  });

  const manualTrackingForm = document.getElementById('manual-tracking-form');
  manualTrackingForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    showOrderDetailsFeedback('', false);

    const trackingCode = document.getElementById('manual-tracking-input').value.trim();
    if (!trackingCode) {
      showOrderDetailsFeedback('Please enter a tracking number.', true);
      return;
    }

    try {
      const data = await apiRequest('/api/orders/' + encodeURIComponent(currentOrderId) + '/tracking', {
        method: 'PATCH',
        body: JSON.stringify({ trackingCode: trackingCode })
      });
      renderOrderDetails(data.order);
      showOrderDetailsFeedback('Tracking number saved.', false);
    } catch (error) {
      if (error.status === 401) {
        window.location.href = '/pages/admin/login.html';
        return;
      }
      showOrderDetailsFeedback(error.message, true);
    }
  });
}

document.addEventListener('DOMContentLoaded', function () {
  initializeOrderDetailsPage();
});
