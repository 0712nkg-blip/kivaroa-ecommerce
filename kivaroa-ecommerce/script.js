/* ==================================================
   Kivaroa — site functionality
   Cart, wishlist, search, and newsletter form
   ================================================== */

// ---------- Helpers ----------
const formatPrice = (n) => `₹${n.toLocaleString('en-IN')}`;
const parsePrice = (text) => Number(text.replace(/[^\d]/g, ''));

const showToast = (msg) => {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove('show'), 2200);
};

// ---------- Cart state (persisted in localStorage) ----------
let cart = JSON.parse(localStorage.getItem('kivaroa-cart') || '[]');

const saveCart = () => {
  localStorage.setItem('kivaroa-cart', JSON.stringify(cart));
  renderCart();
  updateCartCount();
};

const updateCartCount = () => {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  document.getElementById('cart-count').textContent = count;
};

const addToCart = (product, btn) => {
  const existing = cart.find(item => item.name === product.name);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...product, qty: 1 });
  }
  saveCart();
  showToast(`${product.name} added to cart`);

  if (btn) {
    const original = btn.innerHTML;
    btn.classList.add('added');
    btn.innerHTML = '<i class="fa-solid fa-check"></i> Added';
    setTimeout(() => {
      btn.classList.remove('added');
      btn.innerHTML = original;
    }, 1200);
  }
};

const changeQty = (name, delta) => {
  const item = cart.find(i => i.name === name);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => i.name !== name);
  saveCart();
};

const removeFromCart = (name) => {
  cart = cart.filter(i => i.name !== name);
  saveCart();
};

const renderCart = () => {
  const container = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');

  if (cart.length === 0) {
    container.innerHTML = '<p class="cart-empty"><i class="fa-solid fa-cart-shopping" style="font-size:28px;display:block;margin-bottom:10px;"></i>Your cart is empty</p>';
    totalEl.textContent = formatPrice(0);
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img src="${item.img}" alt="${item.name}">
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <div class="cart-item-price">${formatPrice(item.price * item.qty)}</div>
        <div class="cart-qty">
          <button data-action="dec" data-name="${item.name}">−</button>
          <span>${item.qty}</span>
          <button data-action="inc" data-name="${item.name}">+</button>
        </div>
      </div>
      <button class="cart-remove" data-action="remove" data-name="${item.name}" aria-label="Remove"><i class="fa-solid fa-trash"></i></button>
    </div>
  `).join('');

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  totalEl.textContent = formatPrice(total);
};

// Delegate qty/remove button clicks inside the cart drawer
document.getElementById('cart-items').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const name = btn.dataset.name;
  if (btn.dataset.action === 'inc') changeQty(name, 1);
  if (btn.dataset.action === 'dec') changeQty(name, -1);
  if (btn.dataset.action === 'remove') removeFromCart(name);
});

// ---------- Cart drawer open/close ----------
const cartDrawer = document.getElementById('cart-drawer');
const cartOverlay = document.getElementById('cart-overlay');

const openCart = () => {
  cartDrawer.classList.add('open');
  cartOverlay.classList.add('open');
};
const closeCart = () => {
  cartDrawer.classList.remove('open');
  cartOverlay.classList.remove('open');
};

document.getElementById('cart-toggle').addEventListener('click', (e) => {
  e.preventDefault();
  openCart();
});
document.getElementById('cart-close').addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCart(); });

document.getElementById('cart-checkout').addEventListener('click', () => {
  if (cart.length === 0) {
    showToast('Your cart is empty');
    return;
  }
  showToast('Checkout coming soon — thanks for trying Kivaroa!');
});

// ---------- Add to Cart buttons on product cards ----------
document.querySelectorAll('.product-card').forEach(card => {
  const btn = card.querySelector('.cart-btn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const name = card.querySelector('h3').textContent.trim();
    const priceText = card.querySelector('.price').textContent.trim();
    const img = card.querySelector('img').getAttribute('src');
    addToCart({ name, price: parsePrice(priceText), img }, btn);
  });
});

// ---------- Wishlist toggle ----------
document.querySelectorAll('.wishlist').forEach(btn => {
  btn.addEventListener('click', () => {
    btn.classList.toggle('active');
    const icon = btn.querySelector('i');
    const liked = btn.classList.contains('active');
    icon.classList.toggle('fa-regular', !liked);
    icon.classList.toggle('fa-solid', liked);
    const name = btn.closest('.product-card')?.querySelector('h3')?.textContent.trim() || 'Item';
    showToast(liked ? `${name} added to wishlist` : `${name} removed from wishlist`);
  });
});

// ---------- Live product search ----------
const searchInput = document.getElementById('search-input');
const productGrid = document.querySelector('.product-grid');

const runSearch = () => {
  const query = searchInput.value.trim().toLowerCase();
  const cards = document.querySelectorAll('.product-card');
  let visibleCount = 0;

  cards.forEach(card => {
    const name = card.querySelector('h3').textContent.toLowerCase();
    const matches = name.includes(query);
    card.classList.toggle('hidden', !matches);
    if (matches) visibleCount++;
  });

  let noResults = productGrid.querySelector('.no-results');
  if (!noResults) {
    noResults = document.createElement('p');
    noResults.className = 'no-results';
    noResults.textContent = 'No products match your search.';
    productGrid.appendChild(noResults);
  }
  noResults.classList.toggle('show', visibleCount === 0 && query !== '');

  if (query) document.getElementById('products').scrollIntoView({ behavior: 'smooth', block: 'start' });
};

searchInput.addEventListener('input', runSearch);
document.getElementById('search-btn').addEventListener('click', (e) => {
  e.preventDefault();
  runSearch();
});

// ---------- Newsletter form ----------
document.getElementById('newsletter-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const emailInput = document.getElementById('newsletter-email');
  const msg = document.getElementById('newsletter-msg');
  const email = emailInput.value.trim();
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  if (!validEmail) {
    msg.textContent = 'Please enter a valid email address.';
    msg.style.color = '#ffb3c6';
    return;
  }

  msg.textContent = `Thanks! ${email} is now subscribed.`;
  msg.style.color = '#ffd166';
  emailInput.value = '';
});

// ---------- Init ----------
updateCartCount();
renderCart();
