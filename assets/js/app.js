
import { products, categories } from './data.js';
import { Cart } from './cart.js';

const cart = new Cart();

let activeCategory = 'all';

const productsContainer = document.getElementById('products');
const categoriesContainer = document.getElementById('categories');

const cartOverlay = document.getElementById('cart-overlay');
const cartItemsContainer = document.getElementById('cart-items');

const cartCount = document.getElementById('cart-count');
const cartTotal = document.getElementById('cart-total');

// ОТОБРАЖЕНИЕ КАТЕГОРИЙ

function renderCategories() {
    categoriesContainer.innerHTML = categories.map(category => `
        <button
            class="category-button ${activeCategory === category.id ? 'active' : ''}"
            data-category="${category.id}"
        >
            ${category.name}
        </button>
    `).join('');
}

// ОТОБРАЖЕНИЕ БЛЮД

function renderProducts() {
    const filteredProducts = products.filter(product => {
        return activeCategory === 'all' ||
            product.category === activeCategory;
    });

    productsContainer.innerHTML = filteredProducts.map(product => `
        <article class="product-card ${!product.available ? 'unavailable' : ''}">

            <div class="product-image">

                <span class="product-emoji">
                    ${product.emoji}
                </span>

                <img
                    src="${product.image}"
                    alt="${product.name}"
                    class="product-photo"
                >

                ${product.badge ? `
                    <span class="product-badge">
                        ${product.badge}
                    </span>
                ` : ''}

                ${!product.available ? `
                    <div class="unavailable-label">
                        Временно нет в наличии
                    </div>
                ` : ''}

            </div>

            <div class="product-info">
                <h3>${product.name}</h3>
                <p>${product.description}</p>

                <div class="product-bottom">

                    <div class="product-price">
                        ${product.price} ₽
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
    `).join('');

    // Если фотография не загрузилась, оставляем эмодзи

    productsContainer.querySelectorAll('.product-photo').forEach(image => {
        image.addEventListener('load', () => {
            image.classList.add('loaded');
        });

        image.addEventListener('error', () => {
            image.style.display = 'none';
        });
    });

    if (!filteredProducts.length) {
        productsContainer.innerHTML =
            '<p>В этой категории пока ничего нет.</p>';
    }
}

// ДОБАВЛЕНИЕ В КОРЗИНУ

function addToCart(id) {
    const product = products.find(item => item.id === id);

    if (!product || !product.available) return;

    cart.add(product);
    renderCart();
}

// ОТОБРАЖЕНИЕ КОРЗИНЫ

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
                <strong>${item.emoji} ${item.name}</strong>
                <span>${item.price} ₽ за штуку</span>
            </div>

            <div class="quantity-controls">
                <button data-minus="${item.id}">−</button>
                <span>${item.quantity}</span>
                <button data-plus="${item.id}">+</button>
            </div>

        </div>
    `).join('');
}

// ПЕРЕКЛЮЧЕНИЕ КАТЕГОРИЙ

categoriesContainer.addEventListener('click', event => {
    const button = event.target.closest('[data-category]');

    if (!button) return;

    activeCategory = button.dataset.category;

    renderCategories();
    renderProducts();
});

// ДОБАВЛЕНИЕ ТОВАРОВ

productsContainer.addEventListener('click', event => {
    const button = event.target.closest('[data-add]');

    if (!button) return;

    addToCart(Number(button.dataset.add));
});

// ИЗМЕНЕНИЕ КОЛИЧЕСТВА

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

// ОТКРЫТИЕ КОРЗИНЫ

document.getElementById('cart-toggle').addEventListener('click', () => {
    cartOverlay.classList.add('open');
});

// ЗАКРЫТИЕ КОРЗИНЫ

document.getElementById('cart-close').addEventListener('click', () => {
    cartOverlay.classList.remove('open');
});

cartOverlay.addEventListener('click', event => {
    if (event.target === cartOverlay) {
        cartOverlay.classList.remove('open');
    }
});

// ОФОРМЛЕНИЕ ЗАКАЗА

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

// ЗАПУСК САЙТА

renderCategories();
renderProducts();
renderCart();

// МОБИЛЬНАЯ НАВИГАЦИЯ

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