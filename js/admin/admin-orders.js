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

function getOrderStatusLabel(statusKey) {
  if (ORDER_STATUS_LABELS[statusKey]) {
    return ORDER_STATUS_LABELS[statusKey];
  }
  return statusKey;
}

function showOrdersFeedback(message, isError) {
  const feedbackEl = document.getElementById('orders-feedback');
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

function setupOrdersLogout() {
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

function formatOrderDate(dateValue) {
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) {
    return '';
  }
  return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderOrdersTable(orders) {
  const tbody = document.getElementById('orders-table-body');
  tbody.innerHTML = '';

  if (!orders || orders.length === 0) {
    const emptyRow = document.createElement('tr');
    const emptyCell = document.createElement('td');
    emptyCell.colSpan = 8;
    emptyCell.textContent = 'No orders found.';
    emptyRow.appendChild(emptyCell);
    tbody.appendChild(emptyRow);
    return;
  }

  for (let i = 0; i < orders.length; i++) {
    const order = orders[i];
    const tr = document.createElement('tr');

    const dateTd = document.createElement('td');
    dateTd.textContent = formatOrderDate(order.createdAt);

    const customerTd = document.createElement('td');
    customerTd.textContent = order.customerName;

    const phoneTd = document.createElement('td');
    phoneTd.textContent = order.phone;

    const wilayaTd = document.createElement('td');
    wilayaTd.textContent = order.wilaya;

    const totalTd = document.createElement('td');
    totalTd.textContent = order.total + ' DZD';

    const statusTd = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = 'status-badge';
    badge.textContent = getOrderStatusLabel(order.status);
    statusTd.appendChild(badge);

    const trackingTd = document.createElement('td');
    trackingTd.textContent = order.trackingCode || '-';

    const actionsTd = document.createElement('td');
    const detailsLink = document.createElement('a');
    detailsLink.href = '/pages/admin/order-details.html?id=' + encodeURIComponent(order._id);
    detailsLink.className = 'btn';
    detailsLink.textContent = 'View details';
    actionsTd.appendChild(detailsLink);

    tr.appendChild(dateTd);
    tr.appendChild(customerTd);
    tr.appendChild(phoneTd);
    tr.appendChild(wilayaTd);
    tr.appendChild(totalTd);
    tr.appendChild(statusTd);
    tr.appendChild(trackingTd);
    tr.appendChild(actionsTd);
    tbody.appendChild(tr);
  }
}

async function fetchAndRenderOrders() {
  showOrdersFeedback('', false);

  const statusValue = document.getElementById('filter-status').value;
  const startDate = document.getElementById('filter-start-date').value;
  const endDate = document.getElementById('filter-end-date').value;

  const queryParts = [];
  if (statusValue) {
    queryParts.push('status=' + encodeURIComponent(statusValue));
  }
  if (startDate) {
    queryParts.push('startDate=' + encodeURIComponent(startDate));
  }
  if (endDate) {
    queryParts.push('endDate=' + encodeURIComponent(endDate));
  }

  let url = '/api/orders';
  if (queryParts.length > 0) {
    url = url + '?' + queryParts.join('&');
  }

  try {
    await apiRequest('/api/auth/me');
    const data = await apiRequest(url);
    renderOrdersTable(data.orders);
  } catch (error) {
    if (error.status === 401) {
      window.location.href = '/pages/admin/login.html';
      return;
    }
    showOrdersFeedback(error.message, true);
  }
}

function initializeOrdersPage() {
  setupOrdersLogout();
  fetchAndRenderOrders();

  const filterForm = document.getElementById('orders-filter-form');
  filterForm.addEventListener('submit', function (event) {
    event.preventDefault();
    fetchAndRenderOrders();
  });

  const resetBtn = document.getElementById('reset-filters-btn');
  resetBtn.addEventListener('click', function () {
    document.getElementById('filter-status').value = '';
    document.getElementById('filter-start-date').value = '';
    document.getElementById('filter-end-date').value = '';
    fetchAndRenderOrders();
  });
}

document.addEventListener('DOMContentLoaded', function () {
  initializeOrdersPage();
});
