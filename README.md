# FastFeet Frontend

Современный фронтенд для сервиса доставки еды FastFeet.

## 🚀 Технологии

- **React 18** - UI библиотека
- **React Router 6** - Маршрутизация
- **Bootstrap 5** - CSS фреймворк
- **Axios** - HTTP клиент
- **Vite** - Сборщик
- **React Toastify** - Уведомления
- **Font Awesome** - Иконки

## 📦 Установка

```bash
cd frontend
npm install
```

## 🏃 Запуск

```bash
npm run dev
```

Приложение будет доступно по адресу: `http://localhost:3001`

## 🏗️ Сборка для продакшена

```bash
npm run build
```

## 📁 Структура проекта

```
frontend/
├── src/
│   ├── components/      # Переиспользуемые компоненты
│   │   ├── Header/
│   │   ├── Footer/
│   │   ├── RestaurantCard/
│   │   └── OrderTracker/
│   ├── pages/            # Страницы приложения
│   │   ├── Home/
│   │   ├── Auth/
│   │   ├── Restaurants/
│   │   ├── Orders/
│   │   └── Delivery/
│   ├── services/         # API сервисы
│   │   ├── api.js
│   │   ├── auth.js
│   │   ├── restaurants.js
│   │   ├── orders.js
│   │   └── delivery.js
│   ├── styles/           # Глобальные стили
│   ├── App.jsx           # Главный компонент
│   └── main.jsx          # Точка входа
├── public/               # Статические файлы
├── package.json
└── vite.config.js
```

## 🔗 API Интеграция

Фронтенд интегрирован с микросервисами через API Gateway (порт 8080):

- **User Service** - `http://localhost:8081/api/users`
- **Restaurant Service** - `http://localhost:8083/api/restaurants`
- **Order Service** - `http://localhost:8082/api/orders`
- **Delivery Service** - `http://localhost:8084/api/deliveries`

## 🎨 Дизайн

Цветовая схема:
- **Primary:** #FF6B35 (оранжевый)
- **Secondary:** #F7931E
- **Background:** #F5F5F5
- **Text:** #333333

## 📱 Адаптивность

Приложение полностью адаптивно и работает на:
- Десктопах (1920px+)
- Планшетах (768px - 1024px)
- Мобильных устройствах (320px - 767px)

## 🔐 Аутентификация

Используется JWT токен, который сохраняется в localStorage.
Вход осуществляется через `/auth/login`.

## 🛒 Корзина

Корзина хранится в localStorage и синхронизируется между компонентами.

## 📝 Функционал

- ✅ Регистрация и вход пользователей
- ✅ Просмотр ресторанов и меню
- ✅ Добавление блюд в корзину
- ✅ Оформление заказов
- ✅ Отслеживание заказов
- ✅ История заказов
- ✅ Панель курьера
