// ==================== DATABASE (Firebase + LocalStorage) ====================
class Database {
    constructor() {
        this.PRODUCTS_KEY = 'techstore_products';
        this.CART_KEY = 'techstore_cart';
        this.SALES_KEY = 'techstore_sales';
        this.useFirebase = typeof firebase !== 'undefined' && firebase.database;
        this.db = this.useFirebase ? firebase.database() : null;
    }

    getDefaultProducts() {
        return [
            {
                id: 1,
                name: "iPhone 15 Pro",
                price: 999.99,
                icon: "📱",
                description: "Teléfono inteligente de última generación con cámara avanzada",
                stock: 5,
                createdAt: new Date().toISOString()
            },
            {
                id: 2,
                name: "MacBook Pro M3",
                price: 1899.99,
                icon: "💻",
                description: "Laptop ultrapoderosa para profesionales y creadores",
                stock: 3,
                createdAt: new Date().toISOString()
            },
            {
                id: 3,
                name: "iPad Air",
                price: 599.99,
                icon: "📲",
                description: "Tablet versátil para trabajo y entretenimiento",
                stock: 8,
                createdAt: new Date().toISOString()
            }
        ];
    }

    async initializeDefaultData() {
        if (this.useFirebase && this.db) {
            try {
                const [productsSnap, salesSnap] = await Promise.all([
                    this.db.ref('products').once('value'),
                    this.db.ref('sales').once('value')
                ]);

                if (productsSnap.exists()) {
                    const products = productsSnap.val();
                    const normalized = Array.isArray(products) ? products : Object.values(products);
                    localStorage.setItem(this.PRODUCTS_KEY, JSON.stringify(normalized));
                } else {
                    const defaultProducts = this.getDefaultProducts();
                    this.saveProducts(defaultProducts);
                }

                if (salesSnap.exists()) {
                    const sales = salesSnap.val();
                    const normalizedSales = Array.isArray(sales) ? sales : Object.values(sales);
                    localStorage.setItem(this.SALES_KEY, JSON.stringify(normalizedSales));
                }
            } catch (error) {
                console.warn('Firebase no disponible o error de lectura:', error);
            }
        }

        if (!localStorage.getItem(this.PRODUCTS_KEY)) {
            localStorage.setItem(this.PRODUCTS_KEY, JSON.stringify(this.getDefaultProducts()));
        }
    }

    getProducts() {
        const data = localStorage.getItem(this.PRODUCTS_KEY);
        return data ? JSON.parse(data) : [];
    }

    saveProducts(products) {
        localStorage.setItem(this.PRODUCTS_KEY, JSON.stringify(products));
        if (this.useFirebase && this.db) {
            this.db.ref('products').set(products).catch(err => {
                console.error('Error guardando productos en Firebase:', err);
            });
        }
    }

    getCart() {
        const data = localStorage.getItem(this.CART_KEY);
        return data ? JSON.parse(data) : [];
    }

    saveCart(cart) {
        localStorage.setItem(this.CART_KEY, JSON.stringify(cart));
    }

    getSales() {
        const data = localStorage.getItem(this.SALES_KEY);
        return data ? JSON.parse(data) : [];
    }

    saveSale(sale) {
        const sales = this.getSales();
        sales.push({
            ...sale,
            timestamp: new Date().toISOString()
        });
        localStorage.setItem(this.SALES_KEY, JSON.stringify(sales));
        if (this.useFirebase && this.db) {
            this.db.ref('sales').set(sales).catch(err => {
                console.error('Error guardando ventas en Firebase:', err);
            });
        }
    }

    addProduct(product) {
        const products = this.getProducts();
        const newId = Math.max(...products.map(p => p.id), 0) + 1;
        const newProduct = {
            ...product,
            id: newId,
            createdAt: new Date().toISOString()
        };
        products.push(newProduct);
        this.saveProducts(products);
        return newProduct;
    }

    updateProduct(id, updates) {
        const products = this.getProducts();
        const index = products.findIndex(p => p.id === id);
        if (index !== -1) {
            products[index] = { ...products[index], ...updates };
            this.saveProducts(products);
            return products[index];
        }
        return null;
    }

    deleteProduct(id) {
        const products = this.getProducts();
        const filtered = products.filter(p => p.id !== id);
        this.saveProducts(filtered);
    }

    getProductById(id) {
        const products = this.getProducts();
        return products.find(p => p.id === id);
    }
}

// ==================== APP ====================
class TechStore {
    constructor() {
        this.db = new Database();
        this.products = [];
        this.cart = [];
        this.ADMIN_PASSWORD = "123";
    }

    async init() {
        await this.db.initializeDefaultData();
        this.products = this.db.getProducts();
        this.cart = this.db.getCart();
        this.setupEventListeners();
        this.renderProducts();
        this.updateCartUI();
    }

    setupEventListeners() {
        document.getElementById('cartIcon').addEventListener('click', () => {
            document.getElementById('cartModal').classList.add('active');
        });

        document.getElementById('closeCartBtn').addEventListener('click', () => {
            document.getElementById('cartModal').classList.remove('active');
        });

        document.getElementById('cartModal').addEventListener('click', (e) => {
            if (e.target === document.getElementById('cartModal')) {
                document.getElementById('cartModal').classList.remove('active');
            }
        });

        document.getElementById('checkoutBtn').addEventListener('click', () => this.checkout());

        document.getElementById('adminBtn').addEventListener('click', () => {
            document.getElementById('passwordModal').classList.add('active');
        });

        document.getElementById('closePasswordBtn').addEventListener('click', () => {
            this.closePasswordModal();
        });

        document.getElementById('passwordInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.checkPassword();
        });

        document.getElementById('submitPasswordBtn').addEventListener('click', () => this.checkPassword());

        document.getElementById('closeAdminBtn').addEventListener('click', () => {
            document.getElementById('adminModal').classList.remove('active');
        });

        document.getElementById('closeAdminBtn2').addEventListener('click', () => {
            document.getElementById('adminModal').classList.remove('active');
        });

        document.getElementById('adminModal').addEventListener('click', (e) => {
            if (e.target === document.getElementById('adminModal')) {
                document.getElementById('adminModal').classList.remove('active');
            }
        });

        document.getElementById('addProductBtn').addEventListener('click', () => this.addProduct());

        document.getElementById('productName').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addProduct();
        });
    }

    addToCart(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        if (product.stock <= 0) {
            this.showToast('Producto sin stock disponible', 'error');
            return;
        }

        const cartItem = this.cart.find(item => item.id === productId);
        const currentQuantity = cartItem ? cartItem.quantity : 0;

        if (currentQuantity >= product.stock) {
            this.showToast(`Solo hay ${product.stock} disponibles`, 'error');
            return;
        }

        if (cartItem) {
            cartItem.quantity++;
        } else {
            this.cart.push({ ...product, quantity: 1 });
        }

        product.stock--;
        this.db.updateProduct(productId, { stock: product.stock });

        this.db.saveCart(this.cart);
        this.updateCartUI();
        this.renderProducts();
        this.showToast('Producto agregado al carrito');
    }

    updateQuantity(productId, delta) {
        const cartItem = this.cart.find(item => item.id === productId);
        const product = this.products.find(p => p.id === productId);

        if (!cartItem || !product) return;

        const newQuantity = cartItem.quantity + delta;

        if (delta > 0) {
            if (product.stock <= 0) {
                this.showToast('No hay stock disponible', 'error');
                return;
            }
            cartItem.quantity++;
            product.stock--;
        } else if (newQuantity > 0) {
            cartItem.quantity--;
            product.stock++;
        } else {
            this.cart = this.cart.filter(item => item.id !== productId);
            product.stock++;
        }

        this.db.updateProduct(productId, { stock: product.stock });
        this.db.saveCart(this.cart);
        this.updateCartUI();
        this.renderProducts();
    }

    removeFromCart(productId) {
        const cartItem = this.cart.find(item => item.id === productId);
        const product = this.products.find(p => p.id === productId);

        if (cartItem && product) {
            product.stock += cartItem.quantity;
            this.db.updateProduct(productId, { stock: product.stock });
        }

        this.cart = this.cart.filter(item => item.id !== productId);
        this.db.saveCart(this.cart);
        this.updateCartUI();
        this.renderProducts();
    }

    checkout() {
        if (this.cart.length === 0) return;

        const total = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const sale = {
            items: this.cart.map(item => ({
                id: item.id,
                name: item.name,
                price: item.price,
                quantity: item.quantity
            })),
            total: total,
            subtotal: total / 1.1,
            tax: total - (total / 1.1)
        };

        this.db.saveSale(sale);
        this.showToast('¡Compra realizada exitosamente!');
        this.cart = [];
        this.db.saveCart(this.cart);
        this.updateCartUI();
        this.renderProducts();
        document.getElementById('cartModal').classList.remove('active');
    }

    updateCartUI() {
        const count = this.cart.reduce((sum, item) => sum + item.quantity, 0);
        document.getElementById('cartCount').textContent = count;

        const cartItems = document.getElementById('cartItems');
        if (this.cart.length === 0) {
            cartItems.innerHTML = '<div class="empty-cart"><i class="ri-shopping-cart-empty-line"></i><p>Tu carrito está vacío</p></div>';
        } else {
            cartItems.innerHTML = this.cart.map(item => `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <div class="cart-item-name">${item.name}</div>
                        <div class="cart-item-price">$${item.price.toFixed(2)}</div>
                    </div>
                    <div class="cart-item-quantity">
                        <button class="qty-btn" onclick="app.updateQuantity(${item.id}, -1)">−</button>
                        <span class="cart-item-quantity-value">${item.quantity}</span>
                        <button class="qty-btn" onclick="app.updateQuantity(${item.id}, 1)">+</button>
                    </div>
                    <button class="remove-btn" onclick="app.removeFromCart(${item.id})">Eliminar</button>
                </div>
            `).join('');
        }

        this.updateCartSummary();
    }

    updateCartSummary() {
        const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const tax = subtotal * 0.1;
        const total = subtotal + tax;

        document.getElementById('subtotal').textContent = '$' + subtotal.toFixed(2);
        document.getElementById('tax').textContent = '$' + tax.toFixed(2);
        document.getElementById('total').textContent = '$' + total.toFixed(2);
    }

    renderProducts() {
        const grid = document.getElementById('productsGrid');
        grid.innerHTML = this.products.map(product => {
            const stockClass = product.stock === 0 ? 'out-of-stock' : product.stock <= 3 ? 'low-stock' : '';
            const isDisabled = product.stock === 0;
            return `
                <div class="product-card ${stockClass}">
                    <div class="product-image">${product.icon}</div>
                    <div class="product-info">
                        <div class="product-name">${product.name}</div>
                        <div class="product-description">${product.description}</div>
                        <div class="product-stock">
                            📦 Stock: <strong>${product.stock}</strong> ${product.stock === 1 ? 'disponible' : 'disponibles'}
                        </div>
                        <div class="product-footer">
                            <div class="product-price">$${product.price.toFixed(2)}</div>
                            <button class="add-to-cart-btn ${isDisabled ? 'disabled' : ''}" 
                                    onclick="app.addToCart(${product.id})"
                                    ${isDisabled ? 'disabled' : ''}>
                                ${product.stock === 0 ? '❌ Agotado' : '🛒 Agregar'}
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    checkPassword() {
        const password = document.getElementById('passwordInput').value;
        const errorMsg = document.getElementById('errorMessage');

        if (password === this.ADMIN_PASSWORD) {
            errorMsg.classList.remove('show');
            this.closePasswordModal();
            document.getElementById('adminModal').classList.add('active');
            this.renderAdminProductsList();
        } else {
            errorMsg.classList.add('show');
        }
    }

    closePasswordModal() {
        document.getElementById('passwordModal').classList.remove('active');
        document.getElementById('passwordInput').value = '';
        document.getElementById('errorMessage').classList.remove('show');
    }

    addProduct() {
        const name = document.getElementById('productName').value.trim();
        const price = parseFloat(document.getElementById('productPrice').value);
        const stock = parseInt(document.getElementById('productStock').value);
        const icon = document.getElementById('productIcon').value.trim();
        const description = document.getElementById('productDescription').value.trim();

        if (!name || !price || isNaN(stock) || !icon || !description) {
            this.showToast('Por favor completa todos los campos', 'error');
            return;
        }

        if (stock < 0 || isNaN(stock)) {
            this.showToast('El stock debe ser un número válido', 'error');
            return;
        }

        if (isNaN(price) || price < 0) {
            this.showToast('El precio debe ser un número válido', 'error');
            return;
        }

        const newProduct = this.db.addProduct({
            name,
            price,
            stock,
            icon,
            description
        });

        this.products.push(newProduct);

        document.getElementById('productName').value = '';
        document.getElementById('productPrice').value = '';
        document.getElementById('productStock').value = '';
        document.getElementById('productIcon').value = '';
        document.getElementById('productDescription').value = '';

        this.renderProducts();
        this.renderAdminProductsList();
        this.showToast('Producto agregado exitosamente');
    }

    deleteProduct(productId) {
        if (confirm('¿Estás seguro de que deseas eliminar este producto?')) {
            this.db.deleteProduct(productId);
            this.products = this.products.filter(p => p.id !== productId);
            this.renderProducts();
            this.renderAdminProductsList();
            this.showToast('Producto eliminado');
        }
    }

    changeStock(productId, delta) {
        const product = this.products.find(p => p.id === productId);
        if (product) {
            product.stock = Math.max(0, product.stock + delta);
            this.db.updateProduct(productId, { stock: product.stock });
            this.renderAdminProductsList();
            this.renderProducts();
            this.showToast('Stock actualizado');
        }
    }

    setStock(productId, value) {
        const product = this.products.find(p => p.id === productId);
        if (product) {
            const newStock = parseInt(value);
            if (!isNaN(newStock) && newStock >= 0) {
                product.stock = newStock;
                this.db.updateProduct(productId, { stock: newStock });
                this.renderAdminProductsList();
                this.renderProducts();
            } else {
                this.showToast('Stock inválido', 'error');
                this.renderAdminProductsList();
            }
        }
    }

    renderAdminProductsList() {
        const list = document.getElementById('adminProductsList');
        if (this.products.length === 0) {
            list.innerHTML = '<p style="text-align: center; color: #999;">No hay productos</p>';
        } else {
            list.innerHTML = this.products.map(product => `
                <div class="admin-product-item">
                    <div class="admin-product-info">
                        <div class="admin-product-name">${product.icon} ${product.name}</div>
                        <div class="admin-product-price">💵 $${product.price.toFixed(2)}</div>
                        <div class="admin-product-stock">Stock actual: ${product.stock}</div>
                    </div>
                    <div class="admin-stock-control">
                        <button class="stock-btn" onclick="app.changeStock(${product.id}, -1)">−</button>
                        <input type="number" class="stock-input" value="${product.stock}" min="0" onchange="app.setStock(${product.id}, this.value)">
                        <button class="stock-btn" onclick="app.changeStock(${product.id}, 1)">+</button>
                    </div>
                    <button class="admin-delete-btn" onclick="app.deleteProduct(${product.id})">🗑️ Eliminar</button>
                </div>
            `).join('');
        }
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = 'toast show';
        if (type === 'error') {
            toast.classList.add('error');
        }

        setTimeout(() => {
            toast.classList.remove('show');
            if (type === 'error') {
                toast.classList.remove('error');
            }
        }, 3000);
    }
}

let app;
document.addEventListener('DOMContentLoaded', async () => {
    app = new TechStore();
    await app.init();
});
