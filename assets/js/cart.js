(function () {
  'use strict';

const CART_STORAGE_KEY = 'vkusno_cart_v1';

class Cart {
    constructor() {
        // Восстанавливаем корзину из localStorage
        this.items = this._load();
    }

    // Загружает и нормализует корзину из localStorage
    _load() {
        try {
            const raw = localStorage.getItem(CART_STORAGE_KEY);

            if (raw === null) {
                return [];
            }

            const data = JSON.parse(raw);

            if (!Array.isArray(data)) {
                return [];
            }

            return data
                .filter(item => {
                    if (!item || typeof item !== 'object') return false;

                    const id = Number(item.id);
                    const price = Number(item.price);
                    const quantity = Number(item.quantity);

                    return Number.isFinite(id)
                        && typeof item.name === 'string'
                        && item.name.trim() !== ''
                        && Number.isFinite(price)
                        && price >= 0
                        && Number.isFinite(quantity)
                        && Math.floor(quantity) >= 1;
                })
                .map(item => {
                    const { id, name, price, quantity, ...rest } = item;

                    return {
                        ...rest,
                        id: Number(id),
                        name,
                        price: Number(price),
                        quantity: Math.max(1, Math.floor(Number(quantity)))
                    };
                });
        } catch (error) {
            // При ошибке чтения/парсинга начинаем с пустой корзины
            return [];
        }
    }

    // Сохраняет корзину в localStorage
    _save() {
        try {
            localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(this.items));
        } catch (error) {
            // Игнорируем ошибки хранилища (квота, приватный режим)
        }
    }

    add(product) {
        const existing = this.items.find(
            item => item.id === product.id
        );

        if (existing) {
            existing.quantity++;
        } else {
            this.items.push({
                ...product,
                quantity: 1
            });
        }

        this._save();
    }

    remove(id) {
        this.items = this.items.filter(
            item => item.id !== id
        );

        this._save();
    }

    changeQuantity(id, amount) {
        const item = this.items.find(
            item => item.id === id
        );

        if (!item) return;

        item.quantity += amount;

        if (item.quantity <= 0) {
            this.remove(id);
            return;
        }

        this._save();
    }

    getTotal() {
        return this.items.reduce(
            (total, item) =>
                total + item.price * item.quantity,
            0
        );
    }

    getCount() {
        return this.items.reduce(
            (total, item) => total + item.quantity,
            0
        );
    }

    clear() {
        this.items = [];
        this._save();
    }
}

window.VkusnoCart = { Cart };
})();
