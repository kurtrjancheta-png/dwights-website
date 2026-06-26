// --- Data Models ---
const products = [
    { id: 'c1', name: 'Classic Chocolate Chip', price: 35, image: 'images/classic_choc_chip.png' },
    { id: 'c2', name: 'Biscoff delight', price: 55, image: 'images/biscoff_delight.png' },
    { id: 'c3', name: 'Classic Matcha', price: 45, image: 'images/classic_matcha.png' }
];

const reviews = [
    { name: 'Anonymous', rating: 5, text: 'Absolutely the best cookies in Isabela! So chewy and perfect.' },
    { name: 'Sarah Jane', rating: 5, text: 'Delivery was fast and the cookies were still warm. Will order again!' }
];

const isabelaLocations = {
    'Cauayan City': ['San Fermin', 'Cabaruan', 'District 1', 'District 2', 'District 3'],
    'Santiago City': ['Centro East', 'Centro West', 'Calaocan', 'Mabini'],
    'Ilagan City': ['Alibagu', 'Bliss Village', 'San Vicente', 'Calamagui'],
    'Alicia': ['Antonino', 'Maddarulug', 'Poblacion', 'San Antonio'],
    'San Mateo': ['Poblacion', 'Dagupan', 'San Marcos']
};

let cart = [];
let map, marker;

// --- DOM Elements ---
const productList = document.getElementById('product-list');
const reviewList = document.getElementById('review-list');
const cartModal = document.getElementById('cart-modal');
const openCartBtn = document.getElementById('open-cart-btn');
const closeCartBtn = document.getElementById('close-cart-btn');
const cartItemsContainer = document.getElementById('cart-items-container');
const cartCount = document.getElementById('cart-count');
const cartTotalPrice = document.getElementById('cart-total-price');

const muniSelect = document.getElementById('municipality');
const brgySelect = document.getElementById('barangay');

// --- Initialization ---
function init() {
    renderProducts();
    renderReviews();
    populateMunicipalities();
    
    // Event Listeners
    openCartBtn.addEventListener('click', openCart);
    closeCartBtn.addEventListener('click', () => cartModal.classList.remove('active'));
    
    muniSelect.addEventListener('change', handleMunicipalityChange);
    
    document.getElementById('review-form').addEventListener('submit', handleReviewSubmit);
    document.getElementById('checkout-form').addEventListener('submit', handleCheckout);
}

// --- Render Functions ---
function renderProducts() {
    productList.innerHTML = products.map(p => `
        <div class="product-card">
            <img src="${p.image}" alt="${p.name}">
            <h3>${p.name}</h3>
            <div class="price">₱${p.price.toFixed(2)}</div>
            <button class="primary-btn" onclick="addToCart('${p.id}')">Add to Cart</button>
        </div>
    `).join('');
}

function renderReviews() {
    reviewList.innerHTML = reviews.map(r => `
        <div class="review-card">
            <div class="stars">${'⭐'.repeat(r.rating)}</div>
            <p>"${r.text}"</p>
            <div class="author">- ${r.name || 'Anonymous'}</div>
        </div>
    `).join('');
}

// --- Cart Logic ---
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    const existing = cart.find(item => item.id === productId);
    
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    
    updateCartUI();
    
    // Tiny animation feedback on button
    openCartBtn.style.transform = 'scale(1.1)';
    setTimeout(() => openCartBtn.style.transform = 'scale(1)', 200);
}

function updateQuantity(productId, delta) {
    const item = cart.find(i => i.id === productId);
    if (!item) return;
    
    item.quantity += delta;
    if (item.quantity <= 0) {
        cart = cart.filter(i => i.id !== productId);
    }
    updateCartUI();
}

function updateCartUI() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    cartCount.innerText = totalItems;
    cartTotalPrice.innerText = `₱${totalPrice.toFixed(2)}`;
    
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p style="text-align:center; color:#777; margin: 2rem 0;">Your cart is empty.</p>';
        return;
    }
    
    cartItemsContainer.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="${item.image}" alt="${item.name}">
            <div class="cart-item-details">
                <div class="cart-item-title">${item.name}</div>
                <div class="cart-item-price">₱${item.price.toFixed(2)}</div>
            </div>
            <div class="cart-controls">
                <button type="button" onclick="updateQuantity('${item.id}', -1)">-</button>
                <span>${item.quantity}</span>
                <button type="button" onclick="updateQuantity('${item.id}', 1)">+</button>
            </div>
        </div>
    `).join('');
}

// --- Forms & Location Logic ---
function populateMunicipalities() {
    Object.keys(isabelaLocations).forEach(muni => {
        const option = document.createElement('option');
        option.value = muni;
        option.textContent = muni;
        muniSelect.appendChild(option);
    });
}

function handleMunicipalityChange(e) {
    const muni = e.target.value;
    brgySelect.innerHTML = '<option value="">Select Barangay</option>';
    
    if (muni && isabelaLocations[muni]) {
        brgySelect.disabled = false;
        isabelaLocations[muni].forEach(brgy => {
            const option = document.createElement('option');
            option.value = brgy;
            option.textContent = brgy;
            brgySelect.appendChild(option);
        });
        
        // Approximate map center for demo (Isabela center)
        if(map) {
             map.setView([16.9, 121.7], 10);
        }
    } else {
        brgySelect.disabled = true;
    }
}

function openCart() {
    cartModal.classList.add('active');
    
    // Initialize map only when modal opens to avoid sizing issues
    if (!map) {
        // Delay slightly for modal transition
        setTimeout(() => {
            // Default to Isabela coords
            map = L.map('map').setView([16.9200, 121.7740], 9);
            
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors'
            }).addTo(map);

            marker = L.marker([16.9200, 121.7740], {draggable: true}).addTo(map);
            
            marker.on('dragend', function(e) {
                const pos = marker.getLatLng();
                document.getElementById('map-lat').value = pos.lat;
                document.getElementById('map-lng').value = pos.lng;
            });
            
            // Fix Leaflet container sizing inside modal
            map.invalidateSize();
        }, 400);
    }
}

function handleReviewSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('review-name').value || 'Anonymous';
    const rating = document.getElementById('review-rating').value;
    const text = document.getElementById('review-text').value;
    
    reviews.unshift({ name, rating: parseInt(rating), text });
    renderReviews();
    e.target.reset();
    alert('Thank you for your review!');
}

function handleCheckout(e) {
    e.preventDefault();
    if(cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }
    
    // In a real app, this data would be sent to the backend/Google Sheets API
    const orderData = {
        name: document.getElementById('customer-name').value,
        email: document.getElementById('customer-email').value,
        municipality: document.getElementById('municipality').value,
        barangay: document.getElementById('barangay').value,
        purok: document.getElementById('purok').value,
        houseNumber: document.getElementById('house-number').value,
        landmarks: document.getElementById('landmarks').value,
        coordinates: {
            lat: document.getElementById('map-lat').value,
            lng: document.getElementById('map-lng').value
        },
        items: cart,
        total: cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
    };
    
    console.log("Submitting Order to Google Sheets:", orderData);
    
    alert(`Order placed successfully!\n\nAn automated confirmation will be sent to ${orderData.email}. \nWe will deliver to ${orderData.barangay}, ${orderData.municipality}.`);
    
    // Reset
    cart = [];
    updateCartUI();
    e.target.reset();
    cartModal.classList.remove('active');
}

// Start app
init();
