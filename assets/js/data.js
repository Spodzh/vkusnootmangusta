(function () {
  'use strict';

const categories = [
    { id: 'all', name: 'Всё меню' },
    { id: 'drinks', name: '🥤 Напитки' },
    { id: 'food', name: '🍲 Еда' },
    { id: 'snacks', name: '🍪 Перекусы' }
];

const products = [
    {
        id: 1,
        name: 'Чёрный чай',
        description: 'Ароматный горячий чай. Идеально для уютного вечера.',
        price: 50,
        category: 'drinks',
        emoji: '🍵',
        image: 'assets/images/tea.jpg',
        badge: 'Хит',
        available: true
    },
    {
        id: 2,
        name: 'Кофе',
        description: 'Бодрящий кофе для хорошего начала дня.',
        price: 100,
        category: 'drinks',
        emoji: '☕',
        image: 'assets/images/coffee.jpg',
        badge: '',
        available: true
    },
    {
        id: 3,
        name: 'Домашний суп',
        description: 'Сытный домашний суп, приготовленный с любовью.',
        price: 150,
        category: 'food',
        emoji: '🍲',
        image: 'assets/images/soup.jpg',
        badge: 'Хит',
        available: true
    },
    {
        id: 4,
        name: 'Жареная картошка',
        description: 'Золотистая картошечка с хрустящей корочкой.',
        price: 120,
        category: 'food',
        emoji: '🍟',
        image: 'assets/images/potatoes.jpg',
        badge: 'Новинка',
        available: true
    },
    {
        id: 5,
        name: 'Печенье',
        description: 'Вкусное печенье к чаю или кофе.',
        price: 40,
        category: 'snacks',
        emoji: '🍪',
        image: 'assets/images/cookies.jpg',
        badge: '',
        available: true
    },
    {
        id: 6,
        name: 'Бутерброд',
        description: 'Простой и вкусный перекус на каждый день.',
        price: 80,
        category: 'snacks',
        emoji: '🥪',
        image: 'assets/images/sandwich.jpg',
        badge: '',
        available: true
    }
];

window.VkusnoData = { categories, products };
})();
