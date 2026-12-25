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

function showProductFeedback(element, message, isError) {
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

function clampPercent(value) {
  if (value < 0) {
    return 0;
  }
  if (value > 100) {
    return 100;
  }
  return value;
}

function setZoomOriginFromClientPoint(frame, img, clientX, clientY) {
  const rect = frame.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return;
  }

  const xPercent = clampPercent(((clientX - rect.left) / rect.width) * 100);
  const yPercent = clampPercent(((clientY - rect.top) / rect.height) * 100);
  img.style.transformOrigin = xPercent + '% ' + yPercent + '%';
}

function setupImageZoom(frame, img) {
  let isTouchZoomed = false;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchMoved = false;
  let lastTouchTime = 0;

  frame.addEventListener('mousemove', function (event) {
    if (Date.now() - lastTouchTime < 500) {
      return;
    }

    frame.classList.add('is-zoomed');
    setZoomOriginFromClientPoint(frame, img, event.clientX, event.clientY);
  });

  frame.addEventListener('mouseleave', function () {
    if (isTouchZoomed) {
      return;
    }

    frame.classList.remove('is-zoomed');
    img.style.transformOrigin = 'center center';
  });

  frame.addEventListener('touchstart', function (event) {
    if (event.touches.length !== 1) {
      return;
    }

    lastTouchTime = Date.now();
    touchMoved = false;
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
  }, { passive: true });

  frame.addEventListener('touchmove', function (event) {
    if (event.touches.length !== 1) {
      return;
    }

    const touch = event.touches[0];
    const moveX = Math.abs(touch.clientX - touchStartX);
    const moveY = Math.abs(touch.clientY - touchStartY);
    if (moveX > 6 || moveY > 6) {
      touchMoved = true;
    }

    if (isTouchZoomed) {
      event.preventDefault();
      setZoomOriginFromClientPoint(frame, img, touch.clientX, touch.clientY);
    }
  }, { passive: false });

  frame.addEventListener('touchend', function (event) {
    lastTouchTime = Date.now();

    if (touchMoved) {
      return;
    }

    event.preventDefault();
    isTouchZoomed = !isTouchZoomed;

    if (isTouchZoomed) {
      frame.classList.add('is-zoomed');
      if (event.changedTouches && event.changedTouches.length > 0) {
        const touch = event.changedTouches[0];
        setZoomOriginFromClientPoint(frame, img, touch.clientX, touch.clientY);
      }
    } else {
      frame.classList.remove('is-zoomed');
      img.style.transformOrigin = 'center center';
    }
  });
}

function renderProductNotFound(container) {
  container.textContent = '';

  const box = document.createElement('div');
  box.className = 'card product-not-found';

  const message = document.createElement('p');
  message.className = 'product-not-found-text';
  message.textContent = 'Product not found';
  box.appendChild(message);

  const backLink = document.createElement('a');
  backLink.href = '/#shop';
  backLink.className = 'btn btn-primary';
  backLink.textContent = 'Back to shop';
  box.appendChild(backLink);

  container.appendChild(box);
}

function renderProductDetail(container, product) {
  container.textContent = '';
  document.title = product.name + ' | Arcana Shop';

  const grid = document.createElement('div');
  grid.className = 'product-detail-grid';

  const gallery = document.createElement('div');
  gallery.className = 'product-gallery';

  const zoomFrame = document.createElement('div');
  zoomFrame.className = 'product-zoom-frame';

  const mainImage = document.createElement('img');
  mainImage.className = 'product-zoom-image';
  mainImage.alt = product.name;

  const images = product.images || [];
  if (images.length > 0) {
    mainImage.src = images[0];
  }

  zoomFrame.appendChild(mainImage);
  setupImageZoom(zoomFrame, mainImage);
  gallery.appendChild(zoomFrame);

  if (images.length > 1) {
    const thumbsRow = document.createElement('div');
    thumbsRow.className = 'product-thumbs';

    for (let i = 0; i < images.length; i++) {
      const thumbBtn = document.createElement('button');
      thumbBtn.type = 'button';
      thumbBtn.className = 'product-thumb-btn';
      if (i === 0) {
        thumbBtn.classList.add('is-active');
      }

      const thumbImg = document.createElement('img');
      thumbImg.className = 'product-thumb-img';
      thumbImg.src = images[i];
      thumbImg.alt = product.name + ' picture ' + (i + 1);
      thumbBtn.appendChild(thumbImg);

      thumbBtn.addEventListener('click', function () {
        mainImage.src = images[i];
        zoomFrame.classList.remove('is-zoomed');
        mainImage.style.transformOrigin = 'center center';

        const allThumbs = thumbsRow.querySelectorAll('.product-thumb-btn');
        for (let j = 0; j < allThumbs.length; j++) {
          allThumbs[j].classList.remove('is-active');
        }
        thumbBtn.classList.add('is-active');
      });

      thumbsRow.appendChild(thumbBtn);
    }

    gallery.appendChild(thumbsRow);
  }

  grid.appendChild(gallery);

  const infoCol = document.createElement('div');
  infoCol.className = 'product-info-col';

  if (product.category) {
    const categoryTag = document.createElement('span');
    categoryTag.className = 'product-category-tag';
    categoryTag.textContent = product.category;
    infoCol.appendChild(categoryTag);
  }

  const title = document.createElement('h1');
  title.className = 'product-detail-title';
  title.textContent = product.name;
  infoCol.appendChild(title);

  const price = document.createElement('p');
  price.className = 'product-detail-price';
  price.textContent = product.price + ' DZD';
  infoCol.appendChild(price);

  const productSizes = product.sizes || [];
  const firstAvailable = getFirstAvailableSize(productSizes);
  const allSoldOut = firstAvailable === null;

  if (allSoldOut) {
    const soldOutBadge = document.createElement('span');
    soldOutBadge.className = 'badge-sold-out';
    soldOutBadge.textContent = 'Sold out';
    infoCol.appendChild(soldOutBadge);
  }

  if (product.description) {
    const desc = document.createElement('p');
    desc.className = 'product-detail-description';
    desc.textContent = product.description;
    infoCol.appendChild(desc);
  }

  const controls = document.createElement('div');
  controls.className = 'product-detail-controls';

  const sizeField = document.createElement('div');
  sizeField.className = 'form-field';

  const sizeLabel = document.createElement('label');
  sizeLabel.className = 'form-label';
  sizeLabel.setAttribute('for', 'detail-size-select');
  sizeLabel.textContent = 'Size';

  const sizeSelect = document.createElement('select');
  sizeSelect.id = 'detail-size-select';
  sizeSelect.className = 'form-select';

  for (let i = 0; i < productSizes.length; i++) {
    const option = document.createElement('option');
    option.value = productSizes[i].size;

    if (productSizes[i].stock <= 0) {
      option.textContent = productSizes[i].size + ' (Sold out)';
      option.disabled = true;
    } else {
      option.textContent = productSizes[i].size;
    }

    sizeSelect.appendChild(option);
  }

  if (firstAvailable) {
    sizeSelect.value = firstAvailable.size;
  } else {
    sizeSelect.disabled = true;
  }

  sizeField.appendChild(sizeLabel);
  sizeField.appendChild(sizeSelect);
  controls.appendChild(sizeField);

  const qtyField = document.createElement('div');
  qtyField.className = 'form-field';

  const qtyLabel = document.createElement('label');
  qtyLabel.className = 'form-label';
  qtyLabel.setAttribute('for', 'detail-qty-input');
  qtyLabel.textContent = 'Quantity';

  const qtyInput = document.createElement('input');
  qtyInput.id = 'detail-qty-input';
  qtyInput.type = 'number';
  qtyInput.className = 'form-input';
  qtyInput.min = '1';
  qtyInput.value = '1';

  if (firstAvailable) {
    qtyInput.max = String(firstAvailable.stock);
  } else {
    qtyInput.disabled = true;
  }

  qtyField.appendChild(qtyLabel);
  qtyField.appendChild(qtyInput);
  controls.appendChild(qtyField);

  infoCol.appendChild(controls);

  const addButton = document.createElement('button');
  addButton.type = 'button';
  addButton.className = 'btn btn-primary';
  addButton.textContent = 'Add to cart';

  if (allSoldOut) {
    addButton.disabled = true;
  }

  infoCol.appendChild(addButton);

  const feedback = document.createElement('p');
  feedback.className = 'feedback-message';
  infoCol.appendChild(feedback);

  sizeSelect.addEventListener('change', function () {
    const chosen = findSizeEntry(productSizes, sizeSelect.value);
    if (chosen && chosen.stock > 0) {
      qtyInput.max = String(chosen.stock);
    }
    showProductFeedback(feedback, '', false);
  });

  addButton.addEventListener('click', function () {
    if (allSoldOut) {
      return;
    }

    const chosenSize = findSizeEntry(productSizes, sizeSelect.value);
    if (!chosenSize || chosenSize.stock <= 0) {
      showProductFeedback(feedback, 'This size is sold out.', true);
      return;
    }

    const requestedQty = Number(qtyInput.value);
    if (!Number.isInteger(requestedQty) || requestedQty < 1) {
      showProductFeedback(feedback, 'Please enter a valid quantity.', true);
      return;
    }

    if (requestedQty > chosenSize.stock) {
      showProductFeedback(
        feedback,
        'Only ' + chosenSize.stock + ' left in stock for size ' + chosenSize.size + '.',
        true
      );
      return;
    }

    const result = addItemToCart(product, chosenSize.size, requestedQty, chosenSize.stock);
    if (!result.ok) {
      showProductFeedback(feedback, result.message, true);
      return;
    }

    showProductFeedback(feedback, result.message, false);
  });

  grid.appendChild(infoCol);
  container.appendChild(grid);
}

async function loadProductPage() {
  const container = document.getElementById('product-detail-container');
  if (!container) {
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const productId = params.get('id');

  if (!productId) {
    renderProductNotFound(container);
    return;
  }

  try {
    const data = await apiRequest('/api/products/' + encodeURIComponent(productId));
    if (!data || !data.product) {
      renderProductNotFound(container);
      return;
    }
    renderProductDetail(container, data.product);
  } catch (error) {
    renderProductNotFound(container);
  }
}

document.addEventListener('DOMContentLoaded', function () {
  loadProductPage();
});
