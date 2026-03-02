import { db } from './firebase-config.js';
import { ref, push, set, update } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';

const menuData = [
    {
        category: "SANDWICHES",
        items: [
            { id: "s1", name: "OG Veg Sandwich", price: 45 },
            { id: "s2", name: "Cheese Veg Sandwich", price: 50 },
            { id: "s3", name: "OG Chicken Sandwich", price: 80 },
            { id: "s4", name: "Cheese Chicken Sandwich", price: 85 },
            { id: "s5", name: "Chocolate Sandwich", price: 50 }
        ]
    },
    {
        category: "CHAAT CORNER",
        items: [
            { id: "c1", name: "Pani Puri (6 pcs)", price: 25 },
            { id: "c2", name: "Bhel Puri", price: 35 }
        ]
    },
    {
        category: "MAGGIE SPECIAL",
        items: [
            { id: "m1", name: "OG Maggie", price: 45 },
            { id: "m2", name: "Cheese Maggie", price: 50 }
        ]
    },
    {
        category: "DESSERT",
        items: [
            { id: "d1", name: "Brownie", price: 70 }
        ]
    }
];

let cart = {};
let placedOrderId = null;

const menuContainer = document.getElementById('menu-container');
const cartSection = document.getElementById('cart-section');
const cartItemsContainer = document.getElementById('cart-items');
const totalPriceEl = document.getElementById('total-price');
const orderForm = document.getElementById('order-form');
const formError = document.getElementById('form-error');
const successModal = document.getElementById('success-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const themeToggle = document.getElementById('theme-toggle');

const toggleTheme = () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    themeToggle.textContent = newTheme === 'light' ? '🌙' : '☀️';
    localStorage.setItem('nova-theme', newTheme);
};

const savedTheme = localStorage.getItem('nova-theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
themeToggle.textContent = savedTheme === 'light' ? '🌙' : '☀️';
themeToggle.addEventListener('click', toggleTheme);

function renderMenu() {
    if (!menuContainer) return;

    menuData.forEach(category => {
        const catDiv = document.createElement('div');
        catDiv.className = 'menu-category';

        const title = document.createElement('h3');
        title.className = 'menu-category-title';
        title.textContent = category.category;
        catDiv.appendChild(title);

        const list = document.createElement('div');
        list.className = 'menu-list';

        category.items.forEach(item => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'menu-item';

            const info = document.createElement('div');
            info.className = 'item-info';
            info.innerHTML = `<span class="item-name">${item.name}</span><span class="item-price">₹${item.price}</span>`;

            const controls = document.createElement('div');
            controls.className = 'qty-controls';

            const minusBtn = document.createElement('button');
            minusBtn.className = 'qty-btn';
            minusBtn.textContent = '-';
            minusBtn.type = 'button';
            minusBtn.onclick = () => updateCart(item, -1);

            const qtySpan = document.createElement('span');
            qtySpan.className = 'qty-value';
            qtySpan.id = `qty-${item.id}`;
            qtySpan.textContent = '0';

            const plusBtn = document.createElement('button');
            plusBtn.className = 'qty-btn';
            plusBtn.textContent = '+';
            plusBtn.type = 'button';
            plusBtn.onclick = () => updateCart(item, 1);

            controls.appendChild(minusBtn);
            controls.appendChild(qtySpan);
            controls.appendChild(plusBtn);

            itemDiv.appendChild(info);
            itemDiv.appendChild(controls);
            list.appendChild(itemDiv);
        });

        catDiv.appendChild(list);
        menuContainer.appendChild(catDiv);
    });
}

function updateCart(item, change) {
    const currentQty = cart[item.id] || 0;
    const newQty = currentQty + change;

    if (newQty < 0) return;

    if (newQty === 0) {
        delete cart[item.id];
    } else {
        cart[item.id] = newQty;
    }

    const qtySpan = document.getElementById(`qty-${item.id}`);
    if (qtySpan) qtySpan.textContent = newQty;

    renderCart();
}

function renderCart() {
    let total = 0;
    let hasItems = false;
    cartItemsContainer.innerHTML = '';

    menuData.forEach(category => {
        category.items.forEach(item => {
            if (cart[item.id]) {
                hasItems = true;
                const qty = cart[item.id];
                const itemTotal = qty * item.price;
                total += itemTotal;

                const cartRow = document.createElement('div');
                cartRow.className = 'cart-item';
                cartRow.innerHTML = `
                    <span>${qty}x ${item.name}</span>
                    <span>₹${itemTotal}</span>
                `;
                cartItemsContainer.appendChild(cartRow);
            }
        });
    });

    totalPriceEl.textContent = total;

    if (hasItems) {
        cartSection.classList.remove('hidden');
        if (formError) formError.classList.add('hidden');
    } else {
        cartSection.classList.add('hidden');
    }
}

if (menuContainer) {
    renderMenu();
}

orderForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (Object.keys(cart).length === 0) {
        formError.textContent = 'Please choose at least one item before ordering!';
        formError.classList.remove('hidden');
        return;
    }

    const name = document.getElementById('customer-name').value.trim();
    const submitBtn = document.getElementById('place-order-btn');

    let orderItemsParts = [];
    let totalPrice = 0;

    menuData.forEach(category => {
        category.items.forEach(item => {
            if (cart[item.id]) {
                const qty = cart[item.id];
                orderItemsParts.push(`${qty}x ${item.name}`);
                totalPrice += qty * item.price;
            }
        });
    });

    const orderData = {
        name,
        item: orderItemsParts.join(', '),
        totalPrice,
        timestamp: Date.now(),
        status: 'Pending'
    };

    try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>Connecting to Database...</span>';

        const ordersRef = ref(db, 'orders');
        const newOrderRef = push(ordersRef);
        placedOrderId = newOrderRef.key;

        const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('TIMEOUT_ERROR')), 6000)
        );

        await Promise.race([
            set(newOrderRef, orderData),
            timeoutPromise
        ]);

        const upiUrl = `upi://pay?pa=sanjaimohanraj008@oksbi&pn=Sanjai%20MM&am=${totalPrice}&cu=INR&tn=Energy%20Edge%20Order`;
        document.getElementById('modal-totalPrice').textContent = totalPrice;
        document.getElementById('gpay-btn').href = upiUrl;

        document.getElementById('feedback-section').classList.remove('hidden');
        document.getElementById('success-title').textContent = 'Order Placed Successfully!';
        document.getElementById('success-message').textContent = 'Redirecting to GPay/UPI...';

        // Reset feedback buttons text if changed prior
        document.querySelectorAll('.feedback-btn').forEach(btn => {
            btn.innerHTML = btn.innerText.includes('Amazing') ? '🤩 Amazing' : (btn.innerText.includes('Good') ? '😊 Good' : '😕 Needs Help');
        });

        successModal.classList.remove('hidden');

        orderForm.reset();
        cart = {};
        renderCart();
        // Reset quantities to 0 in UI
        document.querySelectorAll('.qty-value').forEach(span => span.textContent = '0');

        // Automatically trigger UPI app
        window.location.href = upiUrl;
    } catch (error) {
        console.error("Error:", error);
        formError.classList.remove('hidden');

        if (error.message === 'TIMEOUT_ERROR') {
            formError.textContent = "CRITICAL ERROR: No Database Found! You must create a Realtime Database in Firebase and paste your databaseURL into firebase-config.js.";
        } else {
            formError.textContent = "Error: Permission Denied. Go to Firebase -> Realtime Database -> Rules and set read and write to 'true'.";
        }

    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<span>Place Order</span>';
    }
});

closeModalBtn.addEventListener('click', () => {
    successModal.classList.add('hidden');
});

document.querySelectorAll('.feedback-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
        if (!placedOrderId) return;

        try {
            const rating = btn.getAttribute('data-rating');
            btn.innerHTML = '<span>Saving...</span>';
            const orderRef = ref(db, `orders/${placedOrderId}`);
            await update(orderRef, { feedback: rating });

            document.getElementById('feedback-section').classList.add('hidden');
            document.getElementById('success-title').textContent = 'Thank You! 💖';
            document.getElementById('success-message').textContent = 'We appreciate your feedback.';
        } catch (e) {
            console.error('Feedback error:', e);
            btn.innerHTML = 'Error';
        }
    });
});
