// DEFAULT PRODUCTS - Se reemplazarán por datos de Firebase
const DEFAULT_PRODUCTS = [
    { id: 1, name: "iPhone 15 Pro", price: 999.99, icon: "📱", description: "Teléfono inteligente de última generación con cámara avanzada", techDesc: "color: blanco; cpu: A17; ram: 8GB", stock: 5, images: ['images/product1.svg'], onSale: false },
    { id: 2, name: "MacBook Pro M3", price: 1899.99, icon: "💻", description: "Laptop ultrapoderosa para profesionales y creadores", techDesc: "color: gris; cpu: M3; ram: 16GB", stock: 3, images: ['images/product2.svg'], onSale: false },
    { id: 3, name: "iPad Air", price: 599.99, icon: "📲", description: "Tablet versátil para trabajo y entretenimiento", techDesc: "color: blanco; almacenamiento: 256GB", stock: 8, images: ['images/product3.svg'], onSale: false },
    { id: 4, name: "Auriculares Pro", price: 199.99, icon: "🎧", description: "Auriculares con cancelación de ruido", techDesc: "color: negro; wireless; bateria: 40h", stock: 12, images: ['images/product4.svg'], onSale: false },
    { id: 5, name: "Reloj Smart X", price: 249.99, icon: "⌚", description: "Reloj inteligente con monitorización de salud", techDesc: "color: blanco; bluetooth; gps", stock: 7, images: ['images/product5.svg'], onSale: false },
    { id: 6, name: "Cámara 4K", price: 799.99, icon: "📷", description: "Cámara compacta con grabación 4K", techDesc: "resolucion: 4k; color: negro; lente: 24mm", stock: 4, images: ['images/product6.svg'], onSale: false },
    { id: 7, name: "Altavoz Bluetooth", price: 129.99, icon: "🔊", description: "Altavoz portátil resistente al agua", techDesc: "color: blanco; bluetooth; resistencia agua", stock: 10, images: ['images/product7.svg'], onSale: false }
];

// Estado Global
let products = [];
let cart = [];
const ADMIN_PASSWORD = "123";
let isDBReady = false;
let db = null;

// Esperar a que Firebase esté disponible (con timeout)
function waitForFirebase() {
    return new Promise((resolve) => {
        let attempts = 0;
        const maxAttempts = 100; // 10 segundos máximo
        
        const checkInterval = setInterval(() => {
            attempts++;
            if (typeof firebase !== 'undefined' && firebase.database) {
                clearInterval(checkInterval);
                resolve(true);
            } else if (attempts >= maxAttempts) {
                clearInterval(checkInterval);
                console.warn('Firebase no disponible - usaremos datos locales');
                resolve(false);
            }
        }, 100);
    });
}

// Inicializar base de datos
async function initDB() {
    const firebaseAvailable = await waitForFirebase();
    
    if (!firebaseAvailable || typeof firebase === 'undefined') {
        console.warn('Firebase no disponible - usando datos locales');
        products = DEFAULT_PRODUCTS;
        renderProducts();
        renderAdminProductsList();
        isDBReady = false;
        return;
    }
    
    try {
        db = firebase.database();
        const productsRef = db.ref('products');
        
        // Cargar productos en tiempo real desde Firebase
        productsRef.on('value', (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val();
                products = Array.isArray(data) ? data : Object.values(data);
            } else {
                products = DEFAULT_PRODUCTS;
                saveProductsToFirebase();
            }
            renderProducts();
            renderAdminProductsList();
        }, (error) => {
            console.error('Error cargando productos:', error);
            showToast('Usando datos locales', 'warning');
            products = DEFAULT_PRODUCTS;
            renderProducts();
        });
        
        isDBReady = true;
        showToast('✅ Firebase conectado');
    } catch (error) {
        console.error('Error inicializando Firebase:', error);
        showToast('Usando datos locales', 'warning');
        products = DEFAULT_PRODUCTS;
        renderProducts();
        isDBReady = false;
    }
}

function saveProductsToFirebase() {
    if (!isDBReady || !db) {
        console.log('Firebase no disponible - datos no sincronizados');
        return;
    }
    const productsRef = db.ref('products');
    productsRef.set(products).catch(err => {
        console.error('Error guardando productos:', err);
    });
}

// Carrito (localStorage - no sincronizado)
function loadCart() {
    const stored = localStorage.getItem('cart');
    cart = stored ? JSON.parse(stored) : [];
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

// Historial
let salesHistory = [];
let recentAdded = [];

function loadHistories() {
    salesHistory = JSON.parse(localStorage.getItem('salesHistory') || '[]');
    recentAdded = JSON.parse(localStorage.getItem('recentAdded') || '[]');
}

function saveHistories() {
    localStorage.setItem('salesHistory', JSON.stringify(salesHistory));
    localStorage.setItem('recentAdded', JSON.stringify(recentAdded));
}

// Inicialización
async function init() {
    loadCart();
    loadHistories();
    showToast('Conectando a base de datos...');
    await initDB();
    updateCartUI();
    setupEventListeners();
    removeExpiredProducts();
    setInterval(removeExpiredProducts, 30000);
}

// FUNCIONES DE RENDERIZADO Y CARRITO
function renderProducts() {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;
    const globalTerm = document.getElementById('globalSearch')?.value.trim().toLowerCase() || '';
    const visible = globalTerm ? products.filter(p => (p.name + ' ' + p.description + ' ' + (p.techDesc||'')).toLowerCase().includes(globalTerm)) : products;

    grid.innerHTML = visible.map(product => {
        const stockClass = product.stock === 0 ? 'out-of-stock' : product.stock <= 3 ? 'low-stock' : '';
        const saleBadge = product.onSale ? '<div style="position:absolute;left:12px;top:12px;background:#ff6b6b;color:white;padding:6px 8px;border-radius:6px;font-weight:700;font-size:0.8rem;">Oferta</div>' : '';
        const mainImg = (product.images && product.images[0]) ? product.images[0] : 'images/placeholder.svg';
        const discount = product.discountPercent ? Number(product.discountPercent) : 0;
        const discountedPrice = discount > 0 ? (product.price * (1 - discount / 100)) : product.price;
        const priceHtml = discount > 0 ? `<div><span style="text-decoration:line-through;color:#999;margin-right:8px;">$${product.price.toFixed(2)}</span><span style="font-weight:700;color:#333;">$${discountedPrice.toFixed(2)}</span></div>` : `<div style="font-weight:700;color:#333;">$${product.price.toFixed(2)}</div>`;

        return `<div class="product-card ${stockClass}" style="position:relative;">
            ${saleBadge}
            <img src="${mainImg}" alt="${product.name}" style="width:100%;height:200px;object-fit:cover;display:block;">
            <div class="product-info">
                <div class="product-name">${product.name}</div>
                <div class="product-description">${product.description}</div>
                <div style="margin-bottom: 0.5rem; font-size: 0.85rem; color: #667eea; font-weight: 600;">📦 Stock: <span id="stock-${product.id}">${product.stock}</span></div>
                <div class="product-price">${priceHtml}</div>
                <div class="product-buttons">
                    <button class="add-to-cart-btn ${product.stock === 0 ? 'disabled' : ''}" onclick="addToCart(${product.id})" ${product.stock === 0 ? 'disabled' : ''}>${product.stock === 0 ? '❌ Agotado' : '<i class="ri-shopping-bag-add-line"></i> Agregar'}</button>
                    <button class="btn-save" onclick="openQuickView(${product.id})">Ver más info</button>
                </div>
            </div>
        </div>`;
    }).join('');
}

async function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    const cartItem = cart.find(item => item.id === productId);
    if (!product) return;
    if (product.stock <= 0) { showToast('Producto sin stock disponible', 'error'); return; }
    const currentQuantity = cartItem ? cartItem.quantity : 0;
    if (currentQuantity >= product.stock) { showToast(`Solo hay ${product.stock} disponibles`, 'error'); return; }
    if (cartItem) cartItem.quantity++; else cart.push({ ...product, quantity: 1 });
    product.stock--;
    saveCart();
    saveProductsToFirebase();
    updateCartUI();
    renderProducts();
    showToast('Producto agregado al carrito');
}

function updateQuantity(productId, delta) {
    const cartItem = cart.find(item => item.id === productId);
    const product = products.find(p => p.id === productId);
    if (cartItem && product) {
        const newQuantity = cartItem.quantity + delta;
        if (delta > 0) {
            if (product.stock <= 0) { showToast('No hay stock disponible', 'error'); return; }
            cartItem.quantity++; product.stock--;
        } else if (newQuantity > 0) { cartItem.quantity--; product.stock++; }
        else { cart = cart.filter(item => item.id !== productId); product.stock++; }
        saveCart();
        saveProductsToFirebase();
        updateCartUI();
        renderProducts();
    }
}

function removeFromCart(productId) {
    const cartItem = cart.find(item => item.id === productId);
    const product = products.find(p => p.id === productId);
    if (cartItem && product) product.stock += cartItem.quantity;
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    saveProductsToFirebase();
    updateCartUI();
    renderProducts();
}

function updateCartUI() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cartCount').textContent = count;
    const cartItems = document.getElementById('cartItems');
    if (!cartItems) return;
    if (cart.length === 0) cartItems.innerHTML = '<div class="empty-cart"><i class="ri-shopping-cart-empty-line"></i><p>Tu carrito está vacío</p></div>';
    else cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-info">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">$${item.price.toFixed(2)}</div>
            </div>
            <div class="cart-item-quantity">
                <button class="qty-btn" onclick="updateQuantity(${item.id}, -1)">−</button>
                <span style="min-width: 30px; text-align: center;">${item.quantity}</span>
                <button class="qty-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
            </div>
            <button class="remove-btn" onclick="removeFromCart(${item.id})">Eliminar</button>
        </div>
    `).join('');
    updateCartSummary();
}

function updateCartSummary() {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * 0.1;
    const total = subtotal + tax;
    document.getElementById('subtotal').textContent = '$' + subtotal.toFixed(2);
    document.getElementById('tax').textContent = '$' + tax.toFixed(2);
    document.getElementById('total').textContent = '$' + total.toFixed(2);
}

// FUNCIONES ADMIN
async function readFilesAsDataURLs(files) {
    const arr = Array.from(files || []).slice(0, 4);
    const promises = arr.map(f => new Promise((res) => {
        const reader = new FileReader();
        reader.onload = () => res(reader.result);
        reader.readAsDataURL(f);
    }));
    return Promise.all(promises);
}

async function addProduct() {
    const name = document.getElementById('productName').value.trim();
    const price = parseFloat(document.getElementById('productPrice').value);
    const stock = parseInt(document.getElementById('productStock').value);
    const icon = document.getElementById('productIcon').value.trim();
    const description = document.getElementById('productDescription').value.trim();
    const techDesc = document.getElementById('productTechDesc')?.value.trim() || '';
    const onSale = document.getElementById('productOnSale')?.checked || false;
    if (!name || !price || isNaN(stock) || !icon || !description) { showToast('Por favor completa todos los campos', 'error'); return; }
    if (stock < 0) { showToast('El stock no puede ser negativo', 'error'); return; }

    let images = [];
    const imageFiles = [];
    for (let i = 1; i <= 4; i++) {
        const fileInput = document.getElementById(`productImage${i}`);
        if (fileInput && fileInput.files && fileInput.files.length > 0) imageFiles.push(fileInput.files[0]);
    }
    if (imageFiles.length > 0) {
        try { images = await readFilesAsDataURLs(imageFiles); } catch (e) { showToast('Error leyendo imágenes', 'error'); }
    }

    const discountPercent = parseFloat(document.getElementById('productDiscountPercent')?.value) || 0;
    const timeLimited = document.getElementById('productTimeLimited')?.checked || false;
    const expireValue = parseInt(document.getElementById('productExpireValue')?.value) || 0;
    const expireUnit = document.getElementById('productExpireUnit')?.value || 'minutes';
    let expiresAt = null;
    if (timeLimited && expireValue > 0) {
        let ms = 0;
        if (expireUnit === 'minutes') ms = expireValue * 60 * 1000;
        if (expireUnit === 'hours') ms = expireValue * 60 * 60 * 1000;
        if (expireUnit === 'days') ms = expireValue * 24 * 60 * 60 * 1000;
        if (expireUnit === 'weeks') ms = expireValue * 7 * 24 * 60 * 60 * 1000;
        expiresAt = Date.now() + ms;
    }

    const newProduct = { id: Math.max(...products.map(p => p.id), 0) + 1, name, price, stock, icon, description, techDesc, images: images.length ? images : ['images/placeholder.svg'], onSale, discountPercent, expiresAt };
    products.push(newProduct);
    saveProductsToFirebase();
    renderProducts();
    renderAdminProductsList();

    recentAdded.unshift({ id: newProduct.id, name: newProduct.name, image: newProduct.images?.[0] || 'images/placeholder.svg', date: new Date().toISOString() });
    recentAdded = recentAdded.slice(0, 50);
    saveHistories();

    document.getElementById('productName').value = '';
    document.getElementById('productPrice').value = '';
    document.getElementById('productStock').value = '';
    document.getElementById('productIcon').value = '';
    document.getElementById('productDescription').value = '';
    for (let i = 1; i <= 4; i++) {
        const field = document.getElementById(`productImage${i}`);
        if (field) field.value = '';
    }
    showToast('Producto agregado exitosamente');
}

function removeExpiredProducts() {
    const now = Date.now();
    const expired = products.filter(p => p.expiresAt && p.expiresAt <= now);
    if (expired.length === 0) return;
    products = products.filter(p => !(p.expiresAt && p.expiresAt <= now));
    saveProductsToFirebase();
    renderProducts();
    renderAdminProductsList();
}

function deleteProduct(productId) {
    if (!confirm('¿Estás seguro?')) return;
    products = products.filter(p => p.id !== productId);
    saveProductsToFirebase();
    renderProducts();
    renderAdminProductsList();
    showToast('Producto eliminado');
}

function toggleSale(productId) {
    const p = products.find(x => x.id === productId);
    if (!p) return;
    p.onSale = !p.onSale;
    saveProductsToFirebase();
    renderProducts();
    renderAdminProductsList();
}

function renderAdminProductsList() {
    const list = document.getElementById('adminProductsList');
    if (!list) return; // Si el modal no está visible, no renderizar
    const term = document.getElementById('adminSearch')?.value.trim().toLowerCase() || '';
    const visible = term ? products.filter(p => (p.name + ' ' + p.description).toLowerCase().includes(term)) : products;
    if (visible.length === 0) { list.innerHTML = '<p style="text-align: center; color: #999;">No hay productos</p>'; return; }
    list.innerHTML = visible.map(product => `
        <div class="admin-product-item">
            <div style="display:flex;gap:0.8rem;align-items:center;">
                <img src="${product.images?.[0] || 'images/placeholder.svg'}" style="width:64px;height:48px;object-fit:cover;border-radius:6px;" />
                <div>
                    <div class="admin-product-name">${product.icon} ${product.name} ${product.onSale ? '• OFERTA' : ''}</div>
                    <div class="admin-product-price">$${product.price.toFixed(2)}</div>
                </div>
            </div>
            <div style="display:flex;align-items:center;gap:0.6rem;margin:0 1rem;">
                <button style="background:#667eea;color:white;border:none;width:28px;height:28px;border-radius:4px;cursor:pointer;" onclick="changeStock(${product.id}, -1)">−</button>
                <input type="number" value="${product.stock}" style="width:50px;text-align:center;padding:0.4rem;border:1px solid #ddd;border-radius:4px;" min="0" onchange="setStock(${product.id}, this.value)">
                <button style="background:#667eea;color:white;border:none;width:28px;height:28px;border-radius:4px;cursor:pointer;" onclick="changeStock(${product.id}, 1)">+</button>
            </div>
            <button class="admin-delete-btn" onclick="deleteProduct(${product.id})">Eliminar</button>
            <button class="btn-save" onclick="toggleSale(${product.id})">${product.onSale ? 'Quitar oferta' : 'Oferta'}</button>
        </div>
    `).join('');
}

function changeStock(productId, delta) {
    const product = products.find(p => p.id === productId);
    if (product) {
        product.stock = Math.max(0, product.stock + delta);
        saveProductsToFirebase();
        renderAdminProductsList();
        renderProducts();
    }
}

function setStock(productId, value) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    const newStock = parseInt(value);
    if (!isNaN(newStock) && newStock >= 0) {
        product.stock = newStock;
        saveProductsToFirebase();
        renderAdminProductsList();
        renderProducts();
    }
}

// QUICK VIEW & ADMIN MODALS
function openQuickView(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    const modal = document.getElementById('quickViewModal');
    const content = document.getElementById('quickViewContent');
    const images = (product.images && product.images.length) ? product.images : ['images/placeholder.svg'];

    content.innerHTML = `
        <div style="flex:1;min-width:220px;position:relative;">
            <button id="quickPrev" style="position:absolute;left:8px;top:50%;transform:translateY(-50%);z-index:3;">◀</button>
            <img id="quickMainImg" src="${images[0]}" style="width:100%;height:320px;object-fit:cover;border-radius:8px;">
            <button id="quickNext" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);z-index:3;">▶</button>
        </div>
        <div style="flex:2;min-width:260px;margin-left:1rem;">
            <h2>${product.name}</h2>
            <p>${product.description}</p>
            <p style="font-weight:700;color:#333;">$${product.price.toFixed(2)}</p>
            <p style="color:#667eea;">Stock: ${product.stock}</p>
            <div style="display:flex;gap:0.6rem;"><button class="add-to-cart-btn" onclick="addToCart(${product.id})">Agregar al carrito</button><button class="btn-cancel" onclick="closeQuickView()">Cerrar</button></div>
        </div>
    `;
    modal.classList.add('active');
    modal.onclick = (e) => { if (e.target === modal) closeQuickView(); };
}

function closeQuickView() {
    document.getElementById('quickViewModal').classList.remove('active');
}

function openAdminModal() {
    document.getElementById('passwordModal').classList.add('active');
}

function closePasswordModal() {
    document.getElementById('passwordModal').classList.remove('active');
    document.getElementById('passwordInput').value = '';
}

function checkPassword() {
    const password = document.getElementById('passwordInput').value;
    if (password === ADMIN_PASSWORD) {
        closePasswordModal();
        document.getElementById('adminModal').classList.add('active');
        renderAdminProductsList();
    } else {
        showToast('Contraseña incorrecta', 'error');
    }
}

function renderSalesHistory() {
    const container = document.getElementById('salesHistoryContent');
    if (!container) return;
    container.innerHTML = `<div style="padding:1rem;"><h2>Historial de ventas</h2>` + (salesHistory.length ? salesHistory.map(s => `<div style="padding:0.8rem;border-bottom:1px solid #eee;"><strong>${s.name}</strong> - $${s.total.toFixed(2)}</div>`).join('') : '<p>No hay ventas</p>') + `</div>`;
}

function openSalesHistory() {
    document.getElementById('salesHistoryModal').classList.add('active');
    renderSalesHistory();
}

function closeSalesHistory() {
    document.getElementById('salesHistoryModal').classList.remove('active');
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function setupEventListeners() {
    document.getElementById('cartIcon')?.addEventListener('click', () => document.getElementById('cartModal')?.classList.add('active'));
    document.getElementById('closeCartBtn')?.addEventListener('click', () => document.getElementById('cartModal')?.classList.remove('active'));
    document.getElementById('checkoutBtn')?.addEventListener('click', () => {
        if (cart.length > 0) {
            cart.forEach(item => {
                salesHistory.unshift({ name: item.name, quantity: item.quantity, total: item.price * item.quantity, date: new Date().toISOString() });
            });
            salesHistory = salesHistory.slice(0, 500);
            saveHistories();
            showToast('¡Compra realizada!');
            cart = [];
            saveCart();
            updateCartUI();
            renderProducts();
            document.getElementById('cartModal')?.classList.remove('active');
        }
    });

    document.getElementById('adminBtn')?.addEventListener('click', openAdminModal);
    document.getElementById('closePasswordBtn')?.addEventListener('click', closePasswordModal);
    document.getElementById('passwordInput')?.addEventListener('keypress', (e) => { if (e.key === 'Enter') checkPassword(); });
    document.getElementById('submitPasswordBtn')?.addEventListener('click', checkPassword);
    document.getElementById('closeAdminBtn')?.addEventListener('click', () => document.getElementById('adminModal')?.classList.remove('active'));
    document.getElementById('closeAdminBtn2')?.addEventListener('click', () => document.getElementById('adminModal')?.classList.remove('active'));
    document.getElementById('addProductBtn')?.addEventListener('click', addProduct);
    document.getElementById('productName')?.addEventListener('keypress', (e) => { if (e.key === 'Enter') addProduct(); });
    document.getElementById('globalSearch')?.addEventListener('input', renderProducts);
    document.getElementById('adminSearch')?.addEventListener('input', renderAdminProductsList);
    document.getElementById('salesHistoryBtn')?.addEventListener('click', openSalesHistory);
    document.getElementById('recentAddedBtn')?.addEventListener('click', openRecentAdded);
}

function openRecentAdded() {
    document.getElementById('recentAddedModal').classList.add('active');
    renderRecentAdded();
}

function closeRecentAdded() {
    document.getElementById('recentAddedModal').classList.remove('active');
}

function renderRecentAdded() {
    const container = document.getElementById('recentAddedContent');
    if (!container) return;
    container.innerHTML = `<div style="padding:1rem;"><h2>Artículos recientemente agregados</h2><button class="close-btn" onclick="closeRecentAdded()" style="position:absolute;top:1rem;right:1rem;">&times;</button>` + (recentAdded.length ? recentAdded.map(r => `<div style="display:flex;gap:0.8rem;padding:0.8rem;border-bottom:1px solid #eee;align-items:center;"><img src="${r.image || 'images/placeholder.svg'}" style="width:64px;height:48px;object-fit:cover;border-radius:6px;"/><div><strong>${r.name}</strong><div style="font-size:0.85rem;color:#666;">${new Date(r.date).toLocaleString()}</div></div></div>`).join('') : '<p>No hay artículos recientes</p>') + `</div>`;
}

// Iniciar
init();
