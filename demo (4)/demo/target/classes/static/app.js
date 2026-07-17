const theme = document.createElement('link');
theme.rel = 'stylesheet';
theme.href = '/theme.css';
document.head.append(theme);

function addThemeSwitcher() {
  const selected = localStorage.getItem('booknest-theme') || 'ocean';
  document.body.classList.toggle('theme-midnight', selected === 'midnight');
  document.body.classList.toggle('theme-sage', selected === 'sage');
  const picker = document.createElement('div');
  picker.className = 'theme-picker';
  picker.innerHTML = `<button class="theme-toggle" type="button">Theme</button><div class="theme-menu hidden"><button class="theme-option" data-theme="ocean"><span class="theme-dot"></span>Ocean teal</button><button class="theme-option" data-theme="midnight"><span class="theme-dot"></span>Midnight blue</button><button class="theme-option" data-theme="sage"><span class="theme-dot"></span>Forest sage</button></div>`;
  document.querySelector('.topbar')?.insertBefore(picker, $('#openAdd'));
  picker.querySelector('.theme-toggle').onclick = () => picker.querySelector('.theme-menu').classList.toggle('hidden');
  picker.querySelectorAll('[data-theme]').forEach(button => button.onclick = () => {
    const value = button.dataset.theme;
    document.body.classList.toggle('theme-midnight', value === 'midnight');
    document.body.classList.toggle('theme-sage', value === 'sage');
    localStorage.setItem('booknest-theme', value);
    picker.querySelector('.theme-menu').classList.add('hidden');
  });
}

function addCommercePanels() {
  const inventory = $('#inventory');
  if (!inventory) return;
  const wrapper = document.createElement('section');
  wrapper.className = 'commerce-grid';
  wrapper.innerHTML = `<section class="content-card commerce-card" id="cart"><div class="section-heading"><div><p class="eyebrow">SHOPPING CART</p><h2>Current cart</h2><p>Add books from inventory, then check out.</p></div></div><div class="cart-items" id="cartItems"></div><form class="checkout-form" id="checkoutForm"><div class="form-row"><label>Customer name<input id="orderCustomerName" required placeholder="Customer name"></label><label>Email<input id="orderCustomerEmail" type="email" placeholder="Optional"></label></div><div class="cart-total"><span>Total</span><strong id="cartTotal">₹0.00</strong></div><button class="primary-button" id="checkoutButton" type="submit">Checkout</button></form></section><section class="content-card commerce-card" id="orders"><div class="section-heading"><div><p class="eyebrow">ORDER MANAGEMENT</p><h2>Order history & tracking</h2><p>Track status, process orders, or cancel them.</p></div></div><div class="order-list" id="orderList"></div></section>`;
  inventory.after(wrapper);
  $('#checkoutForm').onsubmit = async event => {
    event.preventDefault();
    if (!cart.length) return toast('Add a book to the cart first.');
    const payload = {customerName: $('#orderCustomerName').value, customerEmail: $('#orderCustomerEmail').value || null, items: cart.map(item => ({bookId: item.id, quantity: item.quantity}))};
    try { await json('/api/orders', {method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload)}); cart = []; $('#checkoutForm').reset(); renderCart(); toast('Order placed successfully.'); loadBooks(); loadOrders(); }
    catch (error) { toast(error.message); }
  };
  renderCart();
}

const api = '/api/books', $ = s => document.querySelector(s);
let books = [], currentUser, csrfToken = '', cart = [];
const money = value => new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR'}).format(value);
const esc = value => { const element = document.createElement('div'); element.textContent = value || ''; return element.innerHTML; };

async function getCsrf() {
  const response = await fetch('/api/auth/csrf');
  if (!response.ok) throw new Error('Could not initialise secure session');
  csrfToken = (await response.json()).token;
}
async function json(url, options = {}) {
  const headers = {...(options.headers || {})};
  if (options.method && options.method !== 'GET' && csrfToken) headers['X-XSRF-TOKEN'] = csrfToken;
  const response = await fetch(url, {...options, headers});
  if (response.status === 401) { showLogin(); throw new Error('Please sign in to continue.'); }
  if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || 'Request failed'); }
  return response.status === 204 ? null : response.json();
}

function showLogin() { toast('The dashboard is available without signing in.'); }
function enterApp(user) {
  currentUser = user;
  $('#loginScreen')?.classList.add('hidden');
  $('#signedInAs').textContent = user.displayName.charAt(0).toUpperCase();
  $('#accountName').textContent = user.displayName;
  $('#signedInRole').textContent = user.role === 'ADMIN' ? 'Administrator' : 'Staff account';
  const isAdmin = true;
  $('#adminNav').classList.add('hidden');
  $('#users').classList.add('hidden');
  $('#navAdd')?.classList.remove('hidden');
  $('#openAdd')?.classList.remove('hidden');
  loadBooks(); loadSales(); loadSuppliers();
}

async function loadBooks(search = '') {
  try { books = await json(api + (search ? '?search=' + encodeURIComponent(search) : '')); renderBooks(); fillSaleBooks(); }
  catch (error) { if (currentUser) toast('Unable to load books.'); }
}
function renderBooks() {
  const total = books.length, low = books.filter(book => book.stockQuantity < 5).length;
  $('#totalTitles').textContent = total; $('#lowStock').textContent = low;
  $('#bookCount').textContent = `${total} ${total === 1 ? 'title' : 'titles'} in your collection`;
  const isAdmin = currentUser?.role === 'ADMIN';
  $('#booksTable').innerHTML = books.map(book => {
    const state = book.stockQuantity === 0 ? 'out-stock' : book.stockQuantity < 5 ? 'low-stock' : 'in-stock';
    const edit = isAdmin ? `<button class="action cart-action" onclick="addToCart(${book.id})">Add to cart</button><button class="action" onclick="editBook(${book.id})">Edit</button><button class="action danger-action" onclick="deleteBook(${book.id})">Delete</button>` : '';
    return `<tr><td><div class="book-title">${esc(book.title)}</div><div class="book-author">${esc(book.author)}${book.publisher ? ' · ' + esc(book.publisher) : ''}</div></td><td>${esc(book.category || 'Uncategorized')}<div class="book-author">${esc(book.isbn || 'No ISBN')}</div></td><td>${money(book.price)}</td><td><span class="stock ${state}">${book.stockQuantity} ${book.stockQuantity === 1 ? 'copy' : 'copies'}</span></td><td>${edit}</td></tr>`;
  }).join('');
  $('.table-wrap').classList.toggle('hidden', !total); $('#emptyState').classList.toggle('hidden', !!total); loadDashboard();
}
async function loadDashboard() { try { const data = await json('/api/dashboard'); $('#todayRevenue').textContent = money(data.todayRevenue); $('#saleCount').textContent = `${data.totalSales} sales recorded`; } catch {} }
function fillSaleBooks() { $('#saleBook').innerHTML = books.filter(book => book.stockQuantity > 0).map(book => `<option value="${book.id}">${esc(book.title)} (${book.stockQuantity} available)</option>`).join('') || '<option value="">No available books</option>'; }

function modal(book) {
  $('#bookForm').reset(); $('#formError').classList.add('hidden'); $('#modalTitle').textContent = book ? 'Edit book' : 'Add a new book'; $('#saveButton').textContent = book ? 'Save changes' : 'Save book';
  for (const id of ['bookId', 'title', 'author', 'price', 'stockQuantity', 'category', 'isbn', 'publisher', 'coverImageUrl']) $('#' + id).value = book?.[id] ?? '';
  $('#bookSupplier').value = book?.supplier ?? ''; $('#modal').classList.remove('hidden');
}
function close() { $('#modal').classList.add('hidden'); }
window.editBook = id => modal(books.find(book => book.id === id));
window.deleteBook = async id => {
  const book = books.find(item => item.id === id);
  if (!confirm(`Delete "${book?.title}" from inventory?`)) return;
  try { await json(`${api}/${id}`, {method: 'DELETE'}); toast('Book deleted.'); loadBooks(); }
  catch (error) { toast(error.message); }
};
window.addToCart = id => {
  const book = books.find(item => item.id === id);
  if (!book || book.stockQuantity === 0) return toast('This book is out of stock.');
  const item = cart.find(entry => entry.id === id);
  if (item) { if (item.quantity >= book.stockQuantity) return toast('Only available stock can be added.'); item.quantity++; }
  else cart.push({id: book.id, title: book.title, price: Number(book.price), quantity: 1, available: book.stockQuantity});
  renderCart(); toast('Book added to cart.');
};
window.updateCartQuantity = (id, quantity) => { const item = cart.find(entry => entry.id === id); if (!item) return; item.quantity = Math.min(Math.max(1, Number(quantity) || 1), item.available); renderCart(); };
window.removeFromCart = id => { cart = cart.filter(item => item.id !== id); renderCart(); };
function renderCart() {
  const list = $('#cartItems'); if (!list) return;
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  list.innerHTML = cart.map(item => `<div class="cart-item"><div><strong>${esc(item.title)}</strong><small>${money(item.price)} each</small></div><input type="number" min="1" max="${item.available}" value="${item.quantity}" onchange="updateCartQuantity(${item.id}, this.value)"><button class="action danger-action" onclick="removeFromCart(${item.id})">Remove</button></div>`).join('') || '<p class="muted-message">Your cart is empty. Add books from inventory.</p>';
  $('#cartTotal').textContent = money(total); $('#checkoutButton').disabled = cart.length === 0;
}
$('#openAdd').onclick = () => modal(); $('#navAdd')?.addEventListener('click', event => { event.preventDefault(); modal(); }); $('#emptyAdd').onclick = () => modal(); $('#closeModal').onclick = close; $('#cancelForm').onclick = close; $('#modal').onclick = event => { if (event.target === $('#modal')) close(); };
$('#searchInput').oninput = debounce(event => loadBooks(event.target.value.trim()), 250);

$('#bookForm').onsubmit = async event => {
  event.preventDefault(); const id = $('#bookId').value;
  const body = {title: $('#title').value, author: $('#author').value, price: Number($('#price').value), stockQuantity: Number($('#stockQuantity').value), category: $('#category').value || null, isbn: $('#isbn').value || null, publisher: $('#publisher').value || null, supplier: $('#bookSupplier').value || null, coverImageUrl: $('#coverImageUrl').value || null};
  try { await json(id ? `${api}/${id}` : api, {method: id ? 'PUT' : 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}); close(); toast(id ? 'Book updated.' : 'Book added.'); loadBooks($('#searchInput').value.trim()); }
  catch (error) { $('#formError').textContent = error.message; $('#formError').classList.remove('hidden'); }
};
$('#saleForm').onsubmit = async event => { event.preventDefault(); const bookId = Number($('#saleBook').value); if (!bookId) return toast('Add a book with stock before making a sale.'); try { await json('/api/sales', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({customerName: $('#customerName').value || 'Walk-in customer', customerEmail: $('#customerEmail').value || null, items: [{bookId, quantity: Number($('#saleQuantity').value)}]})}); $('#saleForm').reset(); $('#saleQuantity').value = 1; toast('Sale completed and stock updated.'); loadBooks(); loadSales(); } catch (error) { toast(error.message); } };
$('#supplierForm').onsubmit = async event => { event.preventDefault(); try { await json('/api/suppliers', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({name: $('#supplierName').value, contactName: $('#supplierContact').value || null, phone: $('#supplierPhone').value || null, email: $('#supplierEmail').value || null})}); $('#supplierForm').reset(); toast('Supplier added.'); loadSuppliers(); } catch (error) { toast(error.message); } };
async function loadSales() { try { const sales = await json('/api/sales'); $('#recentSales').innerHTML = sales.slice(0, 4).map(sale => `<div class="list-item"><strong>${esc(sale.customerName || 'Walk-in customer')}</strong> · ${money(sale.totalAmount)}<button class="action danger-action" onclick="deleteSale(${sale.id})">Delete</button></div>`).join('') || 'No sales recorded yet.'; } catch {} }
async function loadSuppliers() { try { const suppliers = await json('/api/suppliers'); $('#supplierList').innerHTML = suppliers.map(supplier => `<div class="list-item"><strong>${esc(supplier.name)}</strong>${supplier.phone ? ' · ' + esc(supplier.phone) : ''}<button class="action danger-action" onclick="deleteSupplier(${supplier.id})">Delete</button></div>`).join('') || 'No suppliers added yet.'; } catch {} }
async function loadOrders() { try { const orders = await json('/api/orders'); $('#orderList').innerHTML = orders.map(order => `<div class="order-item"><div><strong>Order #${order.id}</strong><small>${esc(order.customerName || 'Walk-in customer')} · ${money(order.totalAmount)}</small></div><span class="order-status ${order.status.toLowerCase()}">${order.status}</span><select onchange="changeOrderStatus(${order.id}, this.value)" ${order.status === 'CANCELLED' ? 'disabled' : ''}><option ${order.status === 'PENDING' ? 'selected' : ''}>PENDING</option><option ${order.status === 'PROCESSING' ? 'selected' : ''}>PROCESSING</option><option ${order.status === 'DELIVERED' ? 'selected' : ''}>DELIVERED</option><option>CANCELLED</option></select>${order.status !== 'CANCELLED' ? `<button class="action danger-action" onclick="cancelOrder(${order.id})">Cancel</button>` : ''}</div>`).join('') || '<p class="muted-message">No orders have been placed yet.</p>'; } catch {} }
window.changeOrderStatus = async (id, status) => { try { await json(`/api/orders/${id}/status`, {method: 'PUT', headers: {'Content-Type':'application/json'}, body: JSON.stringify({status})}); toast('Order status updated.'); loadOrders(); loadBooks(); } catch (error) { toast(error.message); } };
window.cancelOrder = async id => { if (!confirm('Cancel this order and return its stock?')) return; try { await json(`/api/orders/${id}/cancel`, {method:'POST'}); toast('Order cancelled and stock returned.'); loadOrders(); loadBooks(); } catch (error) { toast(error.message); } };
window.deleteSale = async id => { if (!confirm('Delete this sale? The sold stock will be returned to inventory.')) return; try { await json(`/api/sales/${id}`, {method: 'DELETE'}); toast('Sale deleted and stock restored.'); loadBooks(); loadSales(); } catch (error) { toast(error.message); } };
window.deleteSupplier = async id => { if (!confirm('Delete this supplier?')) return; try { await json(`/api/suppliers/${id}`, {method: 'DELETE'}); toast('Supplier deleted.'); loadSuppliers(); } catch (error) { toast(error.message); } };
async function loadUsers() { try { const users = await json('/api/users'); $('#userList').innerHTML = users.map(user => `<div class="list-item"><strong>${esc(user.displayName)}</strong> · ${esc(user.email)} <span class="user-role">${esc(user.role)}</span><button class="status-button" onclick="setUserStatus(${user.id}, ${!user.active})">${user.active ? 'Disable' : 'Enable'}</button></div>`).join(''); } catch (error) { toast(error.message); } }
window.setUserStatus = async (id, active) => { try { await json(`/api/users/${id}/status`, {method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({active})}); loadUsers(); } catch (error) { toast(error.message); } };
$('#userForm').onsubmit = async event => { event.preventDefault(); try { await json('/api/users', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({displayName: $('#userName').value, email: $('#userEmail').value, password: $('#userPassword').value, role: $('#userRole').value})}); $('#userForm').reset(); toast('Account created.'); loadUsers(); } catch (error) { toast(error.message); } };
$('#loginForm').onsubmit = async event => { event.preventDefault(); $('#loginError').classList.add('hidden'); try { const user = await json('/api/auth/login', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({email: $('#loginEmail').value, password: $('#loginPassword').value})}); enterApp(user); } catch (error) { $('#loginError').textContent = 'Invalid email or password.'; $('#loginError').classList.remove('hidden'); } };
$('#logoutButton').onclick = () => toast('Sign-in is disabled for this local project.');
function toast(message) { const toastElement = $('#toast'); toastElement.textContent = message; toastElement.classList.remove('hidden'); setTimeout(() => toastElement.classList.add('hidden'), 3000); }
function debounce(fn, delay) { let timer; return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); }; }

function makeFormOnDemand(sectionId, formId, label, navSelector) {
  const section = $(sectionId), form = $(formId);
  if (!section || !form) return;
  const header = section.querySelector('.section-heading');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'secondary-button';
  button.textContent = label;
  header.append(button);
  form.classList.add('hidden');

  const show = () => {
    form.classList.remove('hidden');
    button.classList.add('hidden');
    form.querySelector('input, select')?.focus();
  };
  const hide = () => {
    form.classList.add('hidden');
    button.classList.remove('hidden');
  };
  button.onclick = show;
  form.addEventListener('submit', () => setTimeout(hide, 350));
  document.querySelector(navSelector)?.addEventListener('click', () => setTimeout(show, 250));
}

// Forms open only when their action is chosen, keeping the dashboard clean.
makeFormOnDemand('#sales', '#saleForm', 'Record a sale', 'a[href="#sales"]');
makeFormOnDemand('#suppliers', '#supplierForm', 'Add supplier', 'a[href="#suppliers"]');
makeFormOnDemand('#users', '#userForm', 'Create account', 'a[href="#users"]');

async function initialise() { addCommercePanels(); enterApp({displayName: 'Store manager', role: 'ADMIN'}); loadOrders(); }
addThemeSwitcher();
initialise();
