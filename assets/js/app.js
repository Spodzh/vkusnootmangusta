
import { categories } from './data.js';
import { Cart } from './cart.js';

// ==========================================
// НАСТРОЙКИ
// ==========================================

const API_URL = 'https://vkusnootmangusta.ernest-chanel.workers.dev/api/products';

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
            <div style="grid-column: 1 / -1; text-align: center; padding: 50px 20px;">
                <div style="font-size: 40px; margin-bottom: 15px;">🐾</div>
                <h3>Мангуст накрывает на стол...</h3>
                <p>Загружаем свежее меню.</p>
            </div>
        `;
        return;
    }

    if (loadError) {
        productsContainer.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 50px 20px;">
                <div style="font-size: 40px; margin-bottom: 15px;">😿</div>
                <h3>Не удалось загрузить меню</h3>
                <p>Попробуй обновить страницу чуть позже.</p>
                <button
                    class="primary-button"
                    id="retry-menu"
                    style="margin-top: 20px;"
                >
                    Повторить загрузку ↻
                </button>
            </div>
        `;
        return;
    }

    const filteredProducts = products.filter(product => {
        return activeCategory === 'all' ||
            product.category === activeCategory;
    });

    if (!filteredProducts.length) {
        productsContainer.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 50px 20px;">
                <div style="font-size: 40px; margin-bottom: 15px;">🍽️</div>
                <h3>Пока здесь пусто</h3>
                <p>Мангуст скоро приготовит что-нибудь вкусное!</p>
            </div>
        `;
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

document.getElementById('order-button').addEventListener('click', () => {

    if (!cart.items.length) {
        alert('Сначала добавь что-нибудь в корзину!');
        return;
    }

    const name = document.getElementById('customer-name').value.trim();

    if (!name) {
        alert('Пожалуйста, укажи своё имя.');
        return;
    }

    const comment = document.getElementById('order-comment').value.trim();

    alert(
        'Отлично, ' + name + '!\n' +
        'Сумма заказа: ' + cart.getTotal() + ' ₽\n' +
        'Отправка заказов в Telegram появится на следующем этапе.'
    );

    console.log('Заказ:', {
        name,
        comment,
        items: cart.items,
        total: cart.getTotal()
    });
});

// ==========================================
// МОБИЛЬНАЯ НАВИГАЦИЯ
// ==========================================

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
