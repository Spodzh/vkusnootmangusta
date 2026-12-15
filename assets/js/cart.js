export class Cart {
    constructor() {
        this.items = [];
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
    }

    remove(id) {
        this.items = this.items.filter(
            item => item.id !== id
        );
    }

    changeQuantity(id, amount) {
        const item = this.items.find(
            item => item.id === id
        );

        if (!item) return;

        item.quantity += amount;

        if (item.quantity <= 0) {
            this.remove(id);
        }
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
    }
}