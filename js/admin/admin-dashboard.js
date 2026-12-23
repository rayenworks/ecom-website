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

function renderOrderCounts(orderCounts) {
  const grid = document.getElementById('order-counts-grid');
  grid.innerHTML = '';

  const statuses = ['new', 'confirmed', 'shipped', 'delivered', 'returned', 'cancelled'];

  for (let i = 0; i < statuses.length; i++) {
    const statusName = statuses[i];
    let count = 0;
    if (orderCounts && orderCounts[statusName] !== undefined) {
      count = orderCounts[statusName];
    }

    const card = document.createElement('div');
    card.className = 'card stat-card';

    const label = document.createElement('p');
    label.className = 'stat-label';
    label.textContent = statusName;

    const value = document.createElement('p');
    value.className = 'stat-value';
    value.textContent = String(count);

    card.appendChild(label);
    card.appendChild(value);
    grid.appendChild(card);
  }
}

function renderStockTable(stockSummary, threshold) {
  const tbody = document.getElementById('stock-table-body');
  tbody.innerHTML = '';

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

  try {
    await apiRequest('/api/auth/me');
    const data = await apiRequest('/api/dashboard');

    document.getElementById('expected-revenue').textContent = data.expectedRevenue + ' DZD';
    document.getElementById('cash-received').textContent = data.cashReceived + ' DZD';

    renderOrderCounts(data.orderCounts);
    renderStockTable(data.stockSummary, data.lowStockThreshold);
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
