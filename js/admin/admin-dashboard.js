const DASHBOARD_STATUS_LIST = [
  { key: 'pending_confirmation', label: 'Pending confirmation' },
  { key: 'confirmed', label: 'Confirmed / ready to pack' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'refused', label: 'Refused or undelivered' },
  { key: 'returned', label: 'Customer return' },
  { key: 'cancelled', label: 'Cancelled' }
];

let selectedDashboardStatus = '';

function getStatusLabel(statusKey) {
  if (statusKey === 'new') {
    return 'Pending confirmation';
  }
  for (let i = 0; i < DASHBOARD_STATUS_LIST.length; i++) {
    if (DASHBOARD_STATUS_LIST[i].key === statusKey) {
      return DASHBOARD_STATUS_LIST[i].label;
    }
  }
  return statusKey;
}

function showDashboardFeedback(message, isError) {
  const feedbackEl = document.getElementById('dashboard-feedback');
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

function setupDashboardLogout() {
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

function formatDashboardDate(dateValue) {
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) {
    return '';
  }
  return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderDashboardOrders(orders) {
  const tbody = document.getElementById('dashboard-orders-body');
  tbody.textContent = '';

  const heading = document.getElementById('dashboard-orders-heading');
  if (selectedDashboardStatus) {
    heading.textContent = 'Orders - ' + getStatusLabel(selectedDashboardStatus);
  } else {
    heading.textContent = 'Orders (All)';
  }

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
    dateTd.textContent = formatDashboardDate(order.createdAt);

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
    badge.textContent = getStatusLabel(order.status);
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

async function fetchDashboardOrders(statusFilter) {
  let url = '/api/orders';
  if (statusFilter) {
    url = url + '?status=' + encodeURIComponent(statusFilter);
  }

  try {
    const data = await apiRequest(url);
    renderDashboardOrders(data.orders);
  } catch (error) {
    if (error.status === 401) {
      window.location.href = '/pages/admin/login.html';
      return;
    }
    showDashboardFeedback(error.message, true);
  }
}

function updateActiveStatusCard() {
  const cards = document.querySelectorAll('.stat-card-btn');
  for (let i = 0; i < cards.length; i++) {
    const cardStatus = cards[i].getAttribute('data-status');
    if (cardStatus === selectedDashboardStatus) {
      cards[i].classList.add('is-active');
    } else {
      cards[i].classList.remove('is-active');
    }
  }
}

function renderOrderCounts(orderCounts) {
  const grid = document.getElementById('order-counts-grid');
  grid.textContent = '';

  for (let i = 0; i < DASHBOARD_STATUS_LIST.length; i++) {
    const item = DASHBOARD_STATUS_LIST[i];
    let count = 0;
    if (orderCounts && orderCounts[item.key] !== undefined) {
      count = orderCounts[item.key];
    }

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card stat-card stat-card-btn';
    card.setAttribute('data-status', item.key);

    if (selectedDashboardStatus === item.key) {
      card.classList.add('is-active');
    }

    const label = document.createElement('p');
    label.className = 'stat-label';
    label.textContent = item.label;

    const value = document.createElement('p');
    value.className = 'stat-value';
    value.textContent = String(count);

    card.appendChild(label);
    card.appendChild(value);

    card.addEventListener('click', function () {
      if (selectedDashboardStatus === item.key) {
        selectedDashboardStatus = '';
      } else {
        selectedDashboardStatus = item.key;
      }
      updateActiveStatusCard();
      fetchDashboardOrders(selectedDashboardStatus);
    });

    grid.appendChild(card);
  }
}

function renderStockTable(stockSummary, threshold) {
  const tbody = document.getElementById('stock-table-body');
  tbody.textContent = '';

  if (!stockSummary || stockSummary.length === 0) {
    const emptyRow = document.createElement('tr');
    const emptyCell = document.createElement('td');
    emptyCell.colSpan = 3;
    emptyCell.textContent = 'No products added yet.';
    emptyRow.appendChild(emptyCell);
    tbody.appendChild(emptyRow);
    return;
  }

  for (let i = 0; i < stockSummary.length; i++) {
    const product = stockSummary[i];

    for (let j = 0; j < product.sizes.length; j++) {
      const sizeRow = product.sizes[j];
      const tr = document.createElement('tr');

      const nameTd = document.createElement('td');
      nameTd.textContent = product.name;

      const sizeTd = document.createElement('td');
      sizeTd.textContent = sizeRow.size;

      const stockTd = document.createElement('td');
      stockTd.textContent = String(sizeRow.stock);

      if (sizeRow.isLowStock) {
        const warningTag = document.createElement('span');
        warningTag.className = 'low-stock-tag';
        warningTag.textContent = 'Low stock (<= ' + threshold + ')';
        stockTd.appendChild(warningTag);
      }

      tr.appendChild(nameTd);
      tr.appendChild(sizeTd);
      tr.appendChild(stockTd);
      tbody.appendChild(tr);
    }
  }
}

async function loadDashboard() {
  setupDashboardLogout();

  const showAllBtn = document.getElementById('dashboard-show-all-btn');
  if (showAllBtn) {
    showAllBtn.addEventListener('click', function () {
      selectedDashboardStatus = '';
      updateActiveStatusCard();
      fetchDashboardOrders('');
    });
  }

  try {
    await apiRequest('/api/auth/me');
    const data = await apiRequest('/api/dashboard');

    document.getElementById('expected-revenue').textContent = data.expectedRevenue + ' DZD';
    document.getElementById('cash-received').textContent = data.cashReceived + ' DZD';

    renderOrderCounts(data.orderCounts);
    renderStockTable(data.stockSummary, data.lowStockThreshold);
    fetchDashboardOrders(selectedDashboardStatus);
  } catch (error) {
    if (error.status === 401) {
      window.location.href = '/pages/admin/login.html';
      return;
    }
    showDashboardFeedback(error.message, true);
  }
}

document.addEventListener('DOMContentLoaded', function () {
  loadDashboard();
});
