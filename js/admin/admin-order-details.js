let currentOrderId = '';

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

function showYalidineStatusText(message, isError) {
  const statusEl = document.getElementById('yalidine-status-text');
  if (!statusEl) {
    return;
  }

  statusEl.textContent = message;
  statusEl.classList.remove('feedback-error', 'feedback-success');

  if (message) {
    if (isError) {
      statusEl.classList.add('feedback-error');
    } else {
      statusEl.classList.add('feedback-success');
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

function renderOrderDetails(order) {
  document.getElementById('order-details-content').classList.remove('is-hidden');

  const customerList = document.getElementById('customer-info-list');
  customerList.innerHTML = '';
  customerList.appendChild(buildDetailRow('Order ID', order._id));
  customerList.appendChild(buildDetailRow('Customer', order.customerName));
  customerList.appendChild(buildDetailRow('Phone', order.phone));
  customerList.appendChild(buildDetailRow('Wilaya', order.wilaya));
  customerList.appendChild(buildDetailRow('Commune', order.commune));
  customerList.appendChild(buildDetailRow('Address', order.address));
  customerList.appendChild(buildDetailRow('Date', formatDateTime(order.createdAt)));

  document.getElementById('order-status-select').value = order.status;

  const itemsBody = document.getElementById('order-items-body');
  itemsBody.innerHTML = '';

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
  deliveryList.innerHTML = '';
  deliveryList.appendChild(buildDetailRow('Company', order.deliveryCompany || 'Yalidine'));
  deliveryList.appendChild(buildDetailRow('Tracking code', order.trackingCode || 'Not sent yet'));

  document.getElementById('manual-tracking-input').value = order.trackingCode || '';

  const sendBtn = document.getElementById('send-yalidine-btn');
  const refreshBtn = document.getElementById('refresh-yalidine-btn');

  if (order.trackingCode) {
    sendBtn.disabled = true;
    refreshBtn.disabled = false;
  } else {
    sendBtn.disabled = false;
    refreshBtn.disabled = true;
  }

  const historyList = document.getElementById('status-history-list');
  historyList.innerHTML = '';

  const history = order.statusHistory || [];
  for (let i = 0; i < history.length; i++) {
    const entry = history[i];
    const li = document.createElement('li');
    li.className = 'history-item';

    const statusSpan = document.createElement('span');
    statusSpan.className = 'status-badge';
    statusSpan.textContent = entry.status;

    const dateSpan = document.createElement('span');
    dateSpan.className = 'details-key';
    dateSpan.textContent = formatDateTime(entry.date);

    li.appendChild(statusSpan);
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

  const statusForm = document.getElementById('status-update-form');
  statusForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    showOrderDetailsFeedback('', false);

    const newStatus = document.getElementById('order-status-select').value;

    try {
      const data = await apiRequest('/api/orders/' + encodeURIComponent(currentOrderId) + '/status', {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus })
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

  const sendBtn = document.getElementById('send-yalidine-btn');
  sendBtn.addEventListener('click', async function () {
    showYalidineStatusText('', false);
    sendBtn.disabled = true;
    sendBtn.textContent = 'Sending...';

    try {
      const data = await apiRequest('/api/orders/' + encodeURIComponent(currentOrderId) + '/yalidine', {
        method: 'POST'
      });
      renderOrderDetails(data.order);
      showYalidineStatusText('Parcel sent to Yalidine. Tracking code saved.', false);
    } catch (error) {
      if (error.status === 401) {
        window.location.href = '/pages/admin/login.html';
        return;
      }
      showYalidineStatusText(error.message, true);
      sendBtn.disabled = false;
    } finally {
      sendBtn.textContent = 'Send to Yalidine';
    }
  });

  const refreshBtn = document.getElementById('refresh-yalidine-btn');
  refreshBtn.addEventListener('click', async function () {
    showYalidineStatusText('', false);
    refreshBtn.disabled = true;
    refreshBtn.textContent = 'Refreshing...';

    try {
      const data = await apiRequest('/api/orders/' + encodeURIComponent(currentOrderId) + '/yalidine/status');
      showYalidineStatusText('Yalidine delivery status: ' + data.yalidineStatus, false);
    } catch (error) {
      if (error.status === 401) {
        window.location.href = '/pages/admin/login.html';
        return;
      }
      showYalidineStatusText(error.message, true);
    } finally {
      refreshBtn.disabled = false;
      refreshBtn.textContent = 'Refresh delivery status';
    }
  });

  const manualTrackingForm = document.getElementById('manual-tracking-form');
  manualTrackingForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    showYalidineStatusText('', false);

    const trackingCode = document.getElementById('manual-tracking-input').value.trim();
    if (!trackingCode) {
      showYalidineStatusText('Please enter a tracking code.', true);
      return;
    }

    try {
      const data = await apiRequest('/api/orders/' + encodeURIComponent(currentOrderId) + '/tracking', {
        method: 'PATCH',
        body: JSON.stringify({ trackingCode: trackingCode })
      });
      renderOrderDetails(data.order);
      showYalidineStatusText('Tracking code saved.', false);
    } catch (error) {
      if (error.status === 401) {
        window.location.href = '/pages/admin/login.html';
        return;
      }
      showYalidineStatusText(error.message, true);
    }
  });
}

document.addEventListener('DOMContentLoaded', function () {
  initializeOrderDetailsPage();
});
