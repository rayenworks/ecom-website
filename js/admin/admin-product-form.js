let editingProductId = '';
let loadedUpdatedAt = '';

function showProductFormFeedback(message, isError) {
  const feedbackEl = document.getElementById('product-form-feedback');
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

function setupProductFormLogout() {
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

function addSizeRow(sizeValue, stockValue, isOneSizeLocked) {
  const container = document.getElementById('size-rows-container');

  const row = document.createElement('div');
  row.className = 'size-row';

  const sizeInput = document.createElement('input');
  sizeInput.type = 'text';
  sizeInput.className = 'form-input size-name-input';
  sizeInput.placeholder = 'Size (e.g. M)';
  if (sizeValue) {
    sizeInput.value = sizeValue;
  }
  if (isOneSizeLocked) {
    sizeInput.value = 'One size';
    sizeInput.readOnly = true;
  }

  const stockInput = document.createElement('input');
  stockInput.type = 'number';
  stockInput.min = '0';
  stockInput.step = '1';
  stockInput.className = 'form-input size-stock-input';
  stockInput.placeholder = 'Stock';
  if (stockValue !== undefined && stockValue !== null) {
    stockInput.value = String(stockValue);
  } else {
    stockInput.value = '0';
  }

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'btn btn-danger';
  removeBtn.textContent = 'Remove';

  if (isOneSizeLocked) {
    removeBtn.classList.add('is-hidden');
  }

  removeBtn.addEventListener('click', function () {
    const allRows = container.querySelectorAll('.size-row');
    if (allRows.length <= 1) {
      showProductFormFeedback('At least one size row is required.', true);
      return;
    }
    container.removeChild(row);
  });

  row.appendChild(sizeInput);
  row.appendChild(stockInput);
  row.appendChild(removeBtn);
  container.appendChild(row);
}

function updateSizeModeForCategory(category) {
  const container = document.getElementById('size-rows-container');
  const addSizeBtn = document.getElementById('add-size-btn');

  if (category === 'accessories') {
    let currentStock = 0;
    const firstStockInput = container.querySelector('.size-stock-input');
    if (firstStockInput) {
      const parsed = Number(firstStockInput.value);
      if (Number.isInteger(parsed) && parsed >= 0) {
        currentStock = parsed;
      }
    }

    container.innerHTML = '';
    addSizeRow('One size', currentStock, true);
    addSizeBtn.classList.add('is-hidden');
    return;
  }

  addSizeBtn.classList.remove('is-hidden');
  const rows = container.querySelectorAll('.size-row');
  if (rows.length === 0) {
    addSizeRow('M', 0, false);
    return;
  }

  for (let i = 0; i < rows.length; i++) {
    const sizeInput = rows[i].querySelector('.size-name-input');
    const removeBtn = rows[i].querySelector('.btn-danger');
    if (sizeInput) {
      sizeInput.readOnly = false;
    }
    if (removeBtn) {
      removeBtn.classList.remove('is-hidden');
    }
  }
}

function renderExistingImages(images) {
  const section = document.getElementById('existing-images-section');
  const grid = document.getElementById('existing-images-grid');
  grid.innerHTML = '';

  if (!images || images.length === 0) {
    section.classList.add('is-hidden');
    return;
  }

  section.classList.remove('is-hidden');

  for (let i = 0; i < images.length; i++) {
    const imageUrl = images[i];
    const card = document.createElement('div');
    card.className = 'card existing-image-item';

    const img = document.createElement('img');
    img.src = imageUrl;
    img.alt = 'Current product image';
    img.className = 'existing-image-preview';

    const label = document.createElement('label');
    label.className = 'keep-image-label';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'keep-image-checkbox';
    checkbox.value = imageUrl;
    checkbox.checked = true;

    const text = document.createElement('span');
    text.textContent = 'Keep';

    label.appendChild(checkbox);
    label.appendChild(text);

    card.appendChild(img);
    card.appendChild(label);
    grid.appendChild(card);
  }
}

function collectSizesFromForm() {
  const container = document.getElementById('size-rows-container');
  const rows = container.querySelectorAll('.size-row');
  const sizes = [];

  for (let i = 0; i < rows.length; i++) {
    const sizeName = rows[i].querySelector('.size-name-input').value.trim();
    const stockValue = Number(rows[i].querySelector('.size-stock-input').value);

    if (!sizeName) {
      return { error: 'Please enter a size name for every row.' };
    }

    if (!Number.isInteger(stockValue) || stockValue < 0) {
      return { error: 'Stock for size ' + sizeName + ' must be a whole number 0 or greater.' };
    }

    sizes.push({
      size: sizeName,
      stock: stockValue
    });
  }

  if (sizes.length === 0) {
    return { error: 'Please add at least one size.' };
  }

  return { sizes: sizes };
}

function collectKeptImages() {
  const checkboxes = document.querySelectorAll('.keep-image-checkbox');
  const kept = [];

  for (let i = 0; i < checkboxes.length; i++) {
    if (checkboxes[i].checked) {
      kept.push(checkboxes[i].value);
    }
  }

  return kept;
}

async function initializeProductForm() {
  setupProductFormLogout();

  try {
    await apiRequest('/api/auth/me');
  } catch (error) {
    if (error.status === 401) {
      window.location.href = '/pages/admin/login.html';
      return;
    }
    showProductFormFeedback(error.message, true);
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const idParam = params.get('id');

  const categorySelect = document.getElementById('product-category');
  categorySelect.addEventListener('change', function () {
    updateSizeModeForCategory(categorySelect.value);
  });

  const addSizeBtn = document.getElementById('add-size-btn');
  addSizeBtn.addEventListener('click', function () {
    addSizeRow('', 0, false);
  });

  if (idParam) {
    editingProductId = idParam;
    document.getElementById('form-page-title').textContent = 'Edit Product';

    try {
      const data = await apiRequest('/api/products/' + encodeURIComponent(editingProductId));
      const product = data.product;
        loadedUpdatedAt = product.updatedAt;

      document.getElementById('product-name').value = product.name;
      const productCategory = product.category || 'top';
      categorySelect.value = productCategory;
      document.getElementById('product-description').value = product.description || '';
      document.getElementById('product-price').value = String(product.price);
      renderExistingImages(product.images);

      if (productCategory === 'accessories') {
        let oneSizeStock = 0;
        if (product.sizes && product.sizes.length > 0) {
          oneSizeStock = product.sizes[0].stock;
        }
        addSizeRow('One size', oneSizeStock, true);
        addSizeBtn.classList.add('is-hidden');
      } else if (product.sizes && product.sizes.length > 0) {
        for (let i = 0; i < product.sizes.length; i++) {
          addSizeRow(product.sizes[i].size, product.sizes[i].stock, false);
        }
      } else {
        addSizeRow('', 0, false);
      }
    } catch (error) {
      showProductFormFeedback(error.message, true);
      return;
    }
  } else {
    addSizeRow('M', 0, false);
  }

  const form = document.getElementById('product-form');
  const saveButton = document.getElementById('save-product-btn');

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    showProductFormFeedback('', false);

    const name = document.getElementById('product-name').value.trim();
    const category = document.getElementById('product-category').value;
    const description = document.getElementById('product-description').value.trim();
    const price = Number(document.getElementById('product-price').value);
    const filesInput = document.getElementById('product-images');
    const selectedFiles = filesInput.files;

    if (!name) {
      showProductFormFeedback('Product name is required.', true);
      return;
    }

    if (!category) {
      showProductFormFeedback('Category is required.', true);
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      showProductFormFeedback('Price must be greater than 0.', true);
      return;
    }

    const sizeResult = collectSizesFromForm();
    if (sizeResult.error) {
      showProductFormFeedback(sizeResult.error, true);
      return;
    }

    const keptImages = collectKeptImages();

    if (!editingProductId && (!selectedFiles || selectedFiles.length === 0)) {
      showProductFormFeedback('Please upload at least one picture.', true);
      return;
    }

    if (editingProductId && keptImages.length === 0 && (!selectedFiles || selectedFiles.length === 0)) {
      showProductFormFeedback('Product must keep or upload at least one picture.', true);
      return;
    }

    const formData = new FormData();
    formData.append('name', name);
    formData.append('category', category);
    formData.append('description', description);
    formData.append('price', String(price));
    formData.append('sizes', JSON.stringify(sizeResult.sizes));

    if (editingProductId) {
      formData.append('existingImages', JSON.stringify(keptImages));
    }

    for (let i = 0; i < selectedFiles.length; i++) {
      formData.append('images', selectedFiles[i]);
    }

    saveButton.disabled = true;
    saveButton.textContent = 'Saving...';

    try {
      if (editingProductId) {
        await apiRequest('/api/products/' + encodeURIComponent(editingProductId), {
          method: 'PUT',
          body: formData
        });
      } else {
        await apiRequest('/api/products', {
          method: 'POST',
          body: formData
        });
              formData.append('updatedAt', loadedUpdatedAt);
      }

      window.location.href = '/pages/admin/products.html';
    } catch (error) {
      if (error.status === 401) {
        window.location.href = '/pages/admin/login.html';
        return;
      }
      showProductFormFeedback(error.message, true);
      saveButton.disabled = false;
      saveButton.textContent = 'Save product';
    }
  });
}

document.addEventListener('DOMContentLoaded', function () {
  initializeProductForm();
});
