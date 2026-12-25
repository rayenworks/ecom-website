function showProductsFeedback(message, isError) {
  const feedbackEl = document.getElementById('products-feedback');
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

function setupProductsLogout() {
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

function formatSizesSummary(sizes) {
  if (!sizes || sizes.length === 0) {
    return 'None';
  }

  const parts = [];
  for (let i = 0; i < sizes.length; i++) {
    parts.push(sizes[i].size + ': ' + sizes[i].stock);
  }
  return parts.join(', ');
}

function renderProductsTable(products) {
  const tbody = document.getElementById('products-table-body');
  tbody.innerHTML = '';

  if (!products || products.length === 0) {
    const emptyRow = document.createElement('tr');
    const emptyCell = document.createElement('td');
    emptyCell.colSpan = 6;
    emptyCell.textContent = 'No products yet. Click "Add product" to create one.';
    emptyRow.appendChild(emptyCell);
    tbody.appendChild(emptyRow);
    return;
  }

  for (let i = 0; i < products.length; i++) {
    const product = products[i];
    const tr = document.createElement('tr');

    const imgTd = document.createElement('td');
    if (product.images && product.images.length > 0) {
      const thumb = document.createElement('img');
      thumb.src = product.images[0];
      thumb.alt = product.name;
      thumb.className = 'table-thumb';
      imgTd.appendChild(thumb);
    }

    const nameTd = document.createElement('td');
    nameTd.textContent = product.name;

    const categoryTd = document.createElement('td');
    categoryTd.textContent = product.category || 'top';

    const priceTd = document.createElement('td');
    priceTd.textContent = product.price + ' DZD';

    const sizesTd = document.createElement('td');
    sizesTd.textContent = formatSizesSummary(product.sizes);

    const actionsTd = document.createElement('td');
    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'table-actions';

    const editLink = document.createElement('a');
    editLink.href = '/pages/admin/product-form.html?id=' + encodeURIComponent(product._id);
    editLink.className = 'btn';
    editLink.textContent = 'Edit';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger';
    deleteBtn.textContent = 'Delete';

    deleteBtn.addEventListener('click', async function () {
      const confirmed = window.confirm('Delete "' + product.name + '"?');
      if (!confirmed) {
        return;
      }

      try {
        await apiRequest('/api/products/' + encodeURIComponent(product._id), {
          method: 'DELETE'
        });
        showProductsFeedback('Product deleted.', false);
        loadAdminProducts();
      } catch (error) {
        if (error.status === 401) {
          window.location.href = '/pages/admin/login.html';
          return;
        }
        showProductsFeedback(error.message, true);
      }
    });

    actionsWrap.appendChild(editLink);
    actionsWrap.appendChild(deleteBtn);
    actionsTd.appendChild(actionsWrap);

    tr.appendChild(imgTd);
    tr.appendChild(nameTd);
    tr.appendChild(categoryTd);
    tr.appendChild(priceTd);
    tr.appendChild(sizesTd);
    tr.appendChild(actionsTd);
    tbody.appendChild(tr);
  }
}

async function loadAdminProducts() {
  try {
    await apiRequest('/api/auth/me');
    const data = await apiRequest('/api/products');
    renderProductsTable(data.products);
  } catch (error) {
    if (error.status === 401) {
      window.location.href = '/pages/admin/login.html';
      return;
    }
    showProductsFeedback(error.message, true);
  }
}

document.addEventListener('DOMContentLoaded', function () {
  setupProductsLogout();
  loadAdminProducts();
});
