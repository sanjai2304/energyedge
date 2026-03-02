import { db } from './firebase-config.js';
import { ref, onValue, update, remove } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';

if (sessionStorage.getItem('adminAuth') !== 'true') {
    window.location.href = 'admin.html';
}

const pendingContainer = document.getElementById('pending-orders-container');
const completedContainer = document.getElementById('completed-orders-container');
const pendingCountEl = document.getElementById('pending-count');
const themeToggle = document.getElementById('theme-toggle');
const enableSoundBtn = document.getElementById('enable-sound-btn');
const notificationSound = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');

let initialLoad = true;
let previousPendingCount = 0;
let userInteractionRecorded = false;

enableSoundBtn.addEventListener('click', () => {
    userInteractionRecorded = true;
    notificationSound.play().catch(() => { });
    notificationSound.pause();
    notificationSound.currentTime = 0;
    enableSoundBtn.textContent = '🔊 Audio Enabled';
    enableSoundBtn.style.color = 'var(--success)';
});
document.body.addEventListener('click', () => {
    userInteractionRecorded = true;
});

const toggleTheme = () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    themeToggle.textContent = newTheme === 'light' ? '🌙' : '☀️';
    localStorage.setItem('nova-admin-theme', newTheme);
};

const savedTheme = localStorage.getItem('nova-admin-theme') || 'dark';
document.documentElement.setAttribute('data-theme', savedTheme);
themeToggle.textContent = savedTheme === 'light' ? '🌙' : '☀️';
themeToggle.addEventListener('click', toggleTheme);

const ordersRef = ref(db, 'orders');

onValue(ordersRef, (snapshot) => {
    const data = snapshot.val();

    pendingContainer.innerHTML = '';
    completedContainer.innerHTML = '';

    if (!data) {
        pendingCountEl.textContent = '0';
        pendingContainer.innerHTML = `<div class="empty-state">No pending orders. Waiting for customers! 🎯</div>`;
        completedContainer.innerHTML = `<div class="empty-state">No completed orders yet.</div>`;
        initialLoad = false;
        previousPendingCount = 0;
        return;
    }

    const ordersArray = Object.entries(data)
        .map(([id, order]) => ({ id, ...order }))
        .sort((a, b) => b.timestamp - a.timestamp);

    let currentPendingCount = 0;
    let completedCount = 0;

    ordersArray.forEach(order => {
        if (order.status === 'Pending') currentPendingCount++;
        else completedCount++;
    });

    if (!initialLoad && currentPendingCount > previousPendingCount) {
        if (userInteractionRecorded) {
            notificationSound.play().catch(e => console.log('Audio playback blocked.', e));
        }
    }

    previousPendingCount = currentPendingCount;
    initialLoad = false;
    pendingCountEl.textContent = currentPendingCount;

    ordersArray.forEach(order => {
        const timeString = new Date(order.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const isPending = order.status === 'Pending';

        const card = document.createElement('div');
        card.className = `order-card ${isPending ? '' : 'completed'}`;
        card.innerHTML = `
            <div class="order-header">
                <div class="order-name">Customer: ${escapeHtml(order.name)}</div>
                <div class="order-time">${timeString}</div>
            </div>
            <div class="order-details">
                <strong>Order:</strong> ${escapeHtml(order.item)} ${order.flavor && order.flavor !== 'Standard' ? `(${escapeHtml(order.flavor)})` : ''}<br>
                ${order.totalPrice !== undefined ? `<strong>Total Price:</strong> ₹${order.totalPrice}<br>` : ''}
                <strong>Status:</strong> <span style="color: ${isPending ? 'var(--warning)' : 'var(--success)'}">${order.status}</span><br>
                ${order.feedback ? `<strong>Feedback:</strong> <span style="background:var(--background); padding:2px 8px; border-radius:12px; font-size:0.9em; border: 1px solid var(--border);">${escapeHtml(order.feedback)}</span>` : ''}
            </div>
            <div class="order-actions">
                ${isPending ? `<button class="btn-small btn-complete" onclick="window.markCompleted('${order.id}')">Complete ✅</button>` : ''}
                <button class="btn-small btn-delete" onclick="window.deleteOrder('${order.id}')">Delete 🗑️</button>
            </div>
        `;

        if (isPending) {
            pendingContainer.appendChild(card);
        } else {
            completedContainer.appendChild(card);
        }
    });

    if (currentPendingCount === 0) {
        pendingContainer.innerHTML = `<div class="empty-state">No pending orders. Waiting for customers! 🎯</div>`;
    }
    if (completedCount === 0) {
        completedContainer.innerHTML = `<div class="empty-state">No completed orders yet.</div>`;
    }
});

function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe
        .toString()
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

window.markCompleted = async (id) => {
    try {
        const orderRef = ref(db, `orders/${id}`);
        await update(orderRef, { status: 'Completed' });
    } catch (e) {
        console.error("Error updating order:", e);
        alert("Permission Denied: Check Firebase Rules");
    }
};

window.deleteOrder = async (id) => {
    if (confirm('Are you sure you want to permanently delete this order?')) {
        try {
            const orderRef = ref(db, `orders/${id}`);
            await remove(orderRef);
        } catch (e) {
            console.error("Error deleting order:", e);
            alert("Permission Denied: Check Firebase Rules");
        }
    }
};
