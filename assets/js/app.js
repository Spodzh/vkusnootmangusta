(function () {
  'use strict';


const { categories } = window.VkusnoData;
const { Cart } = window.VkusnoCart;

// ==========================================
// НАСТРОЙКИ
// ==========================================

const API_URL = 'https://vkusnootmangusta.ernest-chanel.workers.dev/api/products';
const ORDERS_API_URL = API_URL.replace(/\/products\/?$/, '/orders');
const LAST_ORDER_KEY = 'vkusno_last_order_v1';
const ORDER_STATUS_LABELS = {
    new: '🆕 Новый',
    cooking: '🍳 Готовится',
    delivered: '🚚 Доставлен',
    cancelled: '❌ Отменён'
};

const cart = new Cart();

let products = [];
let activeCategory = 'all';
let isLoading = true;
let loadError = false;

// ==========================================
// ЭЛЕМЕНТЫ СТРАНИЦЫ
// ==========================================

const productsContainer = document.getElementById('products');
const categoriesContainer = document.getElementById('categories');

const cartOverlay = document.getElementById('cart-overlay');
const cartItemsContainer = document.getElementById('cart-items');

const cartCount = document.getElementById('cart-count');
const cartTotal = document.getElementById('cart-total');
const orderButton = document.getElementById('order-button');
const orderStatus = document.getElementById('cart-order-status');
const customerNameInput = document.getElementById('customer-name');
const orderCommentInput = document.getElementById('order-comment');

const lastOrder = document.getElementById('last-order');
const lastOrderBody = document.getElementById('last-order-body');
const lastOrderRefresh = document.getElementById('last-order-refresh');
const lastOrderForget = document.getElementById('last-order-forget');

const menuSearch = document.getElementById('menu-search');
const toastContainer = document.getElementById('toast-container');
const backToTop = document.getElementById('back-to-top');

let isSubmittingOrder = false;
let lastOrderRequest = 0;
let formStartedAt = null;
let searchQuery = '';

function setOrderStatus(text, type) {
    if (!orderStatus) return;
    orderStatus.textContent = text;
    orderStatus.className = 'cart-order-status' + (type ? ' ' + type : '');
}

function showToast(message) {
    if (!toastContainer) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('hide');
        setTimeout(() => toast.remove(), 200);
    }, 2500);
}

// ==========================================
// БЕЗОПАСНОЕ ОТОБРАЖЕНИЕ ТЕКСТА
// ==========================================

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

function safeImageURL(value) {
    try {
        const url = new URL(value, window.location.href);

        if (url.protocol === 'https:' || url.protocol === 'http:') {
            return url.href;
        }
    } catch (error) {
        // Некорректная ссылка
    }

    return '';
}

// ==========================================
// ПОСЛЕДНИЙ ЗАКАЗ
// ==========================================

function forgetLastOrder() {
    lastOrderRequest += 1;

    try {
        localStorage.removeItem(LAST_ORDER_KEY);
    } catch (error) {
        console.error('Не удалось очистить последний заказ:', error);
    }

    if (lastOrder) {
        lastOrder.hidden = true;
    }

    if (lastOrderBody) {
        lastOrderBody.textContent = '';
    }
}

function renderLastOrder(data) {
    if (!lastOrderBody) return;

    const status = ORDER_STATUS_LABELS[data.status] || data.status || 'Неизвестен';
    const itemsSource = Array.isArray(data.items)
        ? data.items.map(item => {
            const emoji = item.emoji || '🍽️';
            const name = item.name || 'Блюдо';
            const quantity = Number(item.quantity) || 0;
            return `${emoji} ${name} × ${quantity}`;
        }).join(', ')
        : '—';

    const itemChars = Array.from(itemsSource || '—');
    const itemsText = itemChars.length > 120
        ? itemChars.slice(0, 119).join('') + '…'
        : itemChars.join('');

    lastOrderBody.innerHTML = `
        <strong>№${escapeHTML(data.id)}</strong> · ${escapeHTML(status)} · ${escapeHTML(data.total ?? 0)} ₽<br>
        <span>${escapeHTML(itemsText)}</span>
    `;
}

async function loadLastOrder() {
    if (!lastOrder || !lastOrderBody) return;

    let stored = null;

    try {
        stored = localStorage.getItem(LAST_ORDER_KEY);
    } catch (error) {
        console.error('Не удалось прочитать последний заказ:', error);
        lastOrder.hidden = true;
        return;
    }

    if (!stored) {
        lastOrder.hidden = true;
        return;
    }

    let saved = null;

    try {
        saved = JSON.parse(stored);
    } catch (error) {
        forgetLastOrder();
        return;
    }

    const id = Number(saved?.id);

    if (!Number.isInteger(id) || id <= 0) {
        forgetLastOrder();
        return;
    }

    const requestId = ++lastOrderRequest;

    lastOrder.hidden = false;
    lastOrderBody.textContent = 'Загружаем статус...';

    try {
        const response = await fetch(`${ORDERS_API_URL}/${id}`, {
            method: 'GET',
            cache: 'no-store'
        });

        if (requestId !== lastOrderRequest) return;

        if (response.status === 404) {
            lastOrderBody.textContent = 'Заказ не найден';
            return;
        }

        if (!response.ok) {
            lastOrderBody.textContent = 'Не удалось загрузить статус';
            return;
        }

        let data = null;

        try {
            data = await response.json();
        } catch (error) {
            throw new Error('Некорректный ответ сервера');
        }

        if (requestId !== lastOrderRequest) return;

        renderLastOrder(data);
    } catch (error) {
        if (requestId !== lastOrderRequest) return;

        console.error('Ошибка загрузки статуса заказа:', error);
        lastOrderBody.textContent = 'Не удалось загрузить статус';
    }
}

if (lastOrderRefresh) {
    lastOrderRefresh.addEventListener('click', () => {
        loadLastOrder();
    });
}

if (lastOrderForget) {
    lastOrderForget.addEventListener('click', () => {
        forgetLastOrder();
    });
}

// ==========================================
// ЗАГРУЗКА МЕНЮ ИЗ CLOUDFLARE
// ==========================================

async function loadProducts() {
    isLoading = true;
    loadError = false;

    renderProducts();

    try {
        const response = await fetch(API_URL, {
            method: 'GET',
            cache: 'no-store'
        });

        if (!response.ok) {
            throw new Error(`Ошибка сервера: ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error('Сервер вернул некорректное меню');
        }

        products = data.map(product => ({
            ...product,
            id: Number(product.id),
            price: Number(product.price),
            available: Boolean(product.available),
            emoji: product.emoji || '🍽️',
            image: product.image || product.image_url || '',
            badge: product.badge || '',
            description: product.description || ''
        }));

        isLoading = false;
        loadError = false;

        renderCategories();
        renderProducts();

    } catch (error) {
        console.error('Ошибка загрузки меню:', error);

        isLoading = false;
        loadError = true;

        renderProducts();
    }
}

// ==========================================
// КАТЕГОРИИ
// ==========================================

function renderCategories() {
    categoriesContainer.innerHTML = categories.map(category => `
        <button
            class="category-button ${activeCategory === category.id ? 'active' : ''}"
            data-category="${escapeHTML(category.id)}"
        >
            ${escapeHTML(category.name)}
        </button>
    `).join('');
}

// ==========================================
// КАРТОЧКИ БЛЮД
// ==========================================

function renderProducts() {

    if (isLoading) {
        productsContainer.innerHTML = `
            <div class="menu-state">
                <div class="menu-state-icon">🐾</div>
                <h3>Мангуст накрывает на стол...</h3>
                <p>Загружаем свежее меню.</p>
            </div>
        `;
        return;
    }

    if (loadError) {
        productsContainer.innerHTML = `
            <div class="menu-state">
                <div class="menu-state-icon">😿</div>
                <h3>Не удалось загрузить меню</h3>
                <p>Попробуй обновить страницу чуть позже.</p>
                <button
                    class="primary-button"
                    id="retry-menu"
                >
                    Повторить загрузку ↻
                </button>
            </div>
        `;
        return;
    }

    const filteredProducts = products.filter(product => {
        return (activeCategory === 'all' || product.category === activeCategory) &&
            (!searchQuery || `${product.name} ${product.description || ''}`.toLowerCase().includes(searchQuery.toLowerCase()));
    });

    if (!filteredProducts.length) {
        if (searchQuery) {
            productsContainer.innerHTML = `
                <div class="menu-state">
                    <div class="menu-state-icon">🔍</div>
                    <h3>Ничего не найдено</h3>
                    <p>Попробуй изменить запрос</p>
                </div>
            `;
        } else {
            productsContainer.innerHTML = `
                <div class="menu-state">
                    <div class="menu-state-icon">🍽️</div>
                    <h3>Пока здесь пусто</h3>
                    <p>Мангуст скоро приготовит что-нибудь вкусное!</p>
                </div>
            `;
        }
        return;
    }

    productsContainer.innerHTML = filteredProducts.map(product => {

        const imageURL = safeImageURL(product.image);

        return `
            <article class="product-card ${!product.available ? 'unavailable' : ''}">

                <div class="product-image">

                    <span class="product-emoji">
                        ${escapeHTML(product.emoji)}
                    </span>

                    ${imageURL ? `
                        <img
                            src="${escapeHTML(imageURL)}"
                            alt="${escapeHTML(product.name)}"
                            class="product-photo"
                            loading="lazy"
                        >
                    ` : ''}

                    ${product.badge ? `
                        <span class="product-badge">
                            ${escapeHTML(product.badge)}
                        </span>
                    ` : ''}

                    ${!product.available ? `
                        <div class="unavailable-label">
                            Временно нет в наличии
                        </div>
                    ` : ''}

                </div>

                <div class="product-info">

                    <h3>${escapeHTML(product.name)}</h3>

                    <p>${escapeHTML(product.description)}</p>

                    <div class="product-bottom">

                        <div class="product-price">
                            ${escapeHTML(product.price)} ₽
                        </div>

                        <button
                            class="add-button"
                            data-add="${product.id}"
                            ${!product.available ? 'disabled' : ''}
                        >
                            ${product.available ? '+ Добавить' : 'Недоступно'}
                        </button>

                    </div>

                </div>

            </article>
        `;
    }).join('');

    // Если фотография не загрузилась, оставляем эмодзи

    productsContainer.querySelectorAll('.product-photo').forEach(image => {
        image.addEventListener('load', () => {
            image.classList.add('loaded');
        });

        image.addEventListener('error', () => {
            image.style.display = 'none';
        });
    });
}

// ==========================================
// ДОБАВЛЕНИЕ В КОРЗИНУ
// ==========================================

function addToCart(id) {
    const product = products.find(item => item.id === id);

    if (!product || !product.available) return;

    cart.add(product);
    renderCart();
    showToast(`Добавлено: ${product.name}`);
}

// ==========================================
// КОРЗИНА
// ==========================================

function renderCart() {

    cartCount.textContent = cart.getCount();
    cartTotal.textContent = `${cart.getTotal()} ₽`;

    if (!cart.items.length) {
        cartItemsContainer.innerHTML = `
            <div class="empty-cart">
                <div style="font-size: 45px">🛒</div>
                <p>Корзина пока пустая</p>
            </div>
        `;
        return;
    }

    cartItemsContainer.innerHTML = cart.items.map(item => `
        <div class="cart-item">

            <div class="cart-item-info">
                <strong>
                    ${escapeHTML(item.emoji)} ${escapeHTML(item.name)}
                </strong>

                <span>${escapeHTML(item.price)} ₽ за штуку</span>
            </div>

            <div class="quantity-controls">
                <button data-minus="${item.id}">−</button>
                <span>${item.quantity}</span>
                <button data-plus="${item.id}">+</button>
            </div>

        </div>
    `).join('');
}

// ==========================================
// ПЕРЕКЛЮЧЕНИЕ КАТЕГОРИЙ
// ==========================================

categoriesContainer.addEventListener('click', event => {

    const button = event.target.closest('[data-category]');

    if (!button) return;

    activeCategory = button.dataset.category;

    renderCategories();
    renderProducts();
});

if (menuSearch) {
    menuSearch.addEventListener('input', () => {
        searchQuery = menuSearch.value.trim();
        renderProducts();
    });
}

// ==========================================
// ДОБАВЛЕНИЕ ТОВАРОВ
// ==========================================

productsContainer.addEventListener('click', event => {

    if (event.target.closest('#retry-menu')) {
        loadProducts();
        return;
    }

    const button = event.target.closest('[data-add]');

    if (!button) return;

    addToCart(Number(button.dataset.add));
});

// ==========================================
// ИЗМЕНЕНИЕ КОЛИЧЕСТВА
// ==========================================

cartItemsContainer.addEventListener('click', event => {

    const plus = event.target.closest('[data-plus]');
    const minus = event.target.closest('[data-minus]');

    if (plus) {
        cart.changeQuantity(Number(plus.dataset.plus), 1);
    }

    if (minus) {
        cart.changeQuantity(Number(minus.dataset.minus), -1);
    }

    renderCart();
});

// ==========================================
// ОТКРЫТИЕ КОРЗИНЫ
// ==========================================

document.getElementById('cart-toggle').addEventListener('click', () => {
    cartOverlay.classList.add('open');

    if (formStartedAt === null) {
        formStartedAt = Date.now();
    }

    loadLastOrder();
});

[customerNameInput, orderCommentInput].forEach(input => {
    if (!input) return;

    input.addEventListener('focus', () => {
        if (formStartedAt === null) {
            formStartedAt = Date.now();
        }
    });
});

// ==========================================
// ЗАКРЫТИЕ КОРЗИНЫ
// ==========================================

document.getElementById('cart-close').addEventListener('click', () => {
    cartOverlay.classList.remove('open');
});

cartOverlay.addEventListener('click', event => {
    if (event.target === cartOverlay) {
        cartOverlay.classList.remove('open');
    }
});

// ==========================================
// ОФОРМЛЕНИЕ ЗАКАЗА
// ==========================================

orderButton.addEventListener('click', async () => {
    if (isSubmittingOrder) {
        return;
    }

    if (!cart.items.length) {
        setOrderStatus('Сначала добавь что-нибудь в корзину!', 'error');
        return;
    }

    const name = customerNameInput.value.trim();

    if (!name) {
        setOrderStatus('Ошибка, напиши своё имя.', 'error');
        return;
    }

    const comment = orderCommentInput.value.trim();
    const items = cart.items.map(item => ({
        id: item.id,
        quantity: item.quantity
    }));

    isSubmittingOrder = true;
    orderButton.disabled = true;
    orderButton.textContent = 'Отправляем...';
    setOrderStatus('', '');

    try {
        const response = await fetch(ORDERS_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name,
                comment,
                items,
                website: document.getElementById('order-website').value,
                formStartedAt
            })
        });

        let data = null;
        try {
            data = await response.json();
        } catch (error) {
            data = null;
        }

        if (!response.ok || !data || !data.ok) {
            throw new Error(data?.error || 'Не удалось оформить заказ');
        }

        cart.clear();
        renderCart();
        customerNameInput.value = '';
        orderCommentInput.value = '';
        setOrderStatus(`Заказ №${data.orderId} оформлен! Сумма: ${data.total} ₽. Родион уже получил заказ.`, 'success');
        formStartedAt = null;

        try {
            localStorage.setItem(LAST_ORDER_KEY, JSON.stringify({
                id: data.orderId,
                total: data.total
            }));
        } catch (error) {
            console.error('Не удалось сохранить последний заказ:', error);
        }

        loadLastOrder();
        console.log('Ответ заказа:', data);
    } catch (error) {
        console.error('Ошибка заказа:', error);
        setOrderStatus('Не удалось оформить заказ: ' + error.message, 'error');
    } finally {
        isSubmittingOrder = false;
        orderButton.disabled = false;
        orderButton.innerHTML = 'Оформить заказ <span>→</span>';
    }
});

if (backToTop) {
    const updateBackToTop = () => {
        backToTop.classList.toggle('visible', window.scrollY > 400);
    };

    window.addEventListener('scroll', updateBackToTop, { passive: true });

    backToTop.addEventListener('click', () => {
        const reduceMotion = window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        window.scrollTo({
            top: 0,
            behavior: reduceMotion ? 'auto' : 'smooth'
        });
    });

    updateBackToTop();
}

const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
const mainNavigation = document.getElementById('main-navigation');

mobileMenuToggle.addEventListener('click', () => {

    const isOpen = mainNavigation.classList.toggle('open');

    mobileMenuToggle.classList.toggle('active', isOpen);
    mobileMenuToggle.setAttribute('aria-expanded', String(isOpen));
});

mainNavigation.querySelectorAll('a').forEach(link => {

    link.addEventListener('click', () => {

        mainNavigation.classList.remove('open');
        mobileMenuToggle.classList.remove('active');

        mobileMenuToggle.setAttribute('aria-expanded', 'false');
    });
});

// ==========================================
// ЗАПУСК
// ==========================================

renderCategories();
renderCart();
loadProducts();
loadLastOrder();
})();
