let activeCategory = 'all';
let allShopProducts = [];

function isProductAllSoldOut(product) {
  const sizes = product.sizes || [];
  for (let i = 0; i < sizes.length; i++) {
    if (sizes[i].stock > 0) {
      return false;
    }
  }
  return true;
}

function filterProductsByCategory(products, category) {
  if (!category || category === 'all') {
    return products;
  }

  const filtered = [];
  for (let i = 0; i < products.length; i++) {
    let productCategory = '';
    if (products[i].category && typeof products[i].category === 'string') {
      productCategory = products[i].category.trim().toLowerCase();
    }

    if (productCategory === category) {
      filtered.push(products[i]);
    }
  }

  return filtered;
}

function buildProductCard(product) {
  const card = document.createElement('a');
  card.className = 'card product-card';
  card.href = '/pages/product.html?id=' + encodeURIComponent(product._id);

  const imageWrap = document.createElement('div');
  imageWrap.className = 'product-image-wrap';

  const img = document.createElement('img');
  img.className = 'product-image';
  if (product.images && product.images.length > 0) {
    img.src = product.images[0];
  }
  img.alt = product.name;
  imageWrap.appendChild(img);
  card.appendChild(imageWrap);

  const body = document.createElement('div');
  body.className = 'product-body';

  const header = document.createElement('div');
  header.className = 'product-header';

  const title = document.createElement('h3');
  title.className = 'product-name';
  title.textContent = product.name;
  header.appendChild(title);

  if (isProductAllSoldOut(product)) {
    const soldOutBadge = document.createElement('span');
    soldOutBadge.className = 'badge-sold-out';
    soldOutBadge.textContent = 'Sold out';
    header.appendChild(soldOutBadge);
  }

  body.appendChild(header);

  const price = document.createElement('p');
  price.className = 'product-price';
  price.textContent = product.price + ' DZD';
  body.appendChild(price);

  card.appendChild(body);
  return card;
}

function renderShopCarousel(products) {
  const container = document.getElementById('shop-container');
  if (!container) {
    return;
  }

  container.textContent = '';

  if (!products || products.length === 0) {
    const emptyMessage = document.createElement('p');
    emptyMessage.className = 'empty-state';
    emptyMessage.textContent = 'Coming soon';
    container.appendChild(emptyMessage);
    return;
  }

  const viewport = document.createElement('div');
  viewport.className = 'carousel-viewport';

  const track = document.createElement('div');
  track.className = 'carousel-track';

  for (let i = 0; i < products.length; i++) {
    const card = buildProductCard(products[i]);
    track.appendChild(card);
  }

  viewport.appendChild(track);
  container.appendChild(viewport);

  if (track.scrollWidth > viewport.clientWidth) {
    for (let i = 0; i < products.length; i++) {
      const duplicateCard = buildProductCard(products[i]);
      track.appendChild(duplicateCard);
    }

    const durationSeconds = products.length * 4;
    track.style.animationDuration = durationSeconds + 's';
    track.classList.add('is-scrolling');
  }

  track.addEventListener('touchstart', function () {
    track.classList.add('is-paused');
  }, { passive: true });

  track.addEventListener('touchend', function () {
    track.classList.remove('is-paused');
  });

  track.addEventListener('touchcancel', function () {
    track.classList.remove('is-paused');
  });
}

async function loadShopProducts() {
  const container = document.getElementById('shop-container');
  if (!container) {
    return;
  }

  try {
    const data = await apiRequest('/api/products');
    allShopProducts = data.products || [];
    const filtered = filterProductsByCategory(allShopProducts, activeCategory);
    renderShopCarousel(filtered);
  } catch (error) {
    container.textContent = '';
    const errorMessage = document.createElement('p');
    errorMessage.className = 'feedback-message feedback-error';
    errorMessage.textContent = 'Could not load products right now.';
    container.appendChild(errorMessage);
  }
}

function setupShopFilters() {
  const filterGroup = document.getElementById('shop-filters');
  if (!filterGroup) {
    return;
  }

  const buttons = filterGroup.querySelectorAll('.filter-btn');
  for (let i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener('click', function () {
      const chosenCategory = this.getAttribute('data-category');
      if (!chosenCategory || chosenCategory === activeCategory) {
        return;
      }

      activeCategory = chosenCategory;

      for (let j = 0; j < buttons.length; j++) {
        buttons[j].classList.remove('is-active');
      }
      this.classList.add('is-active');

      const filtered = filterProductsByCategory(allShopProducts, activeCategory);
      renderShopCarousel(filtered);
    });
  }
}

document.addEventListener('DOMContentLoaded', function () {
  setupShopFilters();
  loadShopProducts();
});
