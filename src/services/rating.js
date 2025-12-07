import api from './api';
import axios from 'axios';

// Прямое подключение к rating-service как fallback
const RATING_SERVICE_DIRECT = 'http://localhost:8087';

const tryDirectConnection = async (method, endpoint, data = null) => {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');

    const config = {
      method,
      url: `${RATING_SERVICE_DIRECT}${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
      },
      data,
      timeout: 5000 // 5 секунд таймаут
    };

    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await axios(config);
    return response;
  } catch (error) {
    // Не логируем ERR_CONNECTION_REFUSED - это нормально когда сервис не запущен в режиме разработки
    if (error.code !== 'ERR_CONNECTION_REFUSED' && error.code !== 'ECONNREFUSED') {
      if (error.code === 'ERR_NETWORK' || error.code === 'ETIMEDOUT') {
        // Логируем только сетевые ошибки, не связанные с отсутствием сервиса
        console.warn('Direct connection to rating-service failed:', error.message || error.code);
      }
    }
    throw error;
  }
};

export const ratingService = {
  // Создать рейтинг
  create: async (ratingData) => {
    try {
      const response = await api.post('/api/ratings', ratingData);
      return response.data;
    } catch (error) {
      
      if (error.response?.status === 503 || error.response?.status === 500 || error.code === 'ERR_NETWORK') {
        try {
          const directResponse = await tryDirectConnection('POST', '/api/ratings', ratingData);
          return directResponse.data;
        } catch (directError) {
          if (directError.code === 'ERR_CONNECTION_REFUSED' || directError.code === 'ECONNREFUSED') {
            throw new Error('Rating-service не запущен. Пожалуйста, запустите rating-service на порту 8087.');
          }
          throw new Error(`Не удалось создать рейтинг. ${directError.response?.data?.message || directError.message}`);
        }
      }
      throw error;
    }
  },

  // Получить все рейтинги
  getAll: async () => {
    try {
      const response = await api.get('/api/ratings');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      if (error.response?.status === 503 || error.response?.status === 500 || error.code === 'ERR_NETWORK') {
        try {
          const directResponse = await tryDirectConnection('GET', '/api/ratings');
          return Array.isArray(directResponse.data) ? directResponse.data : [];
        } catch (directError) {
          if (directError.code !== 'ERR_CONNECTION_REFUSED' && directError.code !== 'ECONNREFUSED') {
            console.warn('Прямое подключение к rating-service не удалось для getAll');
          }
          return [];
        }
      }
      return [];
    }
  },

  // Получить рейтинг по ID
  getById: async (id) => {
    try {
      const response = await api.get(`/api/ratings/${id}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к rating-service');
        const directResponse = await tryDirectConnection('GET', `/api/ratings/${id}`);
        return directResponse.data;
      }
      throw error;
    }
  },

  // Получить рейтинги пользователя
  getByUserId: async (userId) => {
    try {
      const response = await api.get(`/api/ratings/user/${userId}`);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к rating-service');
        const directResponse = await tryDirectConnection('GET', `/api/ratings/user/${userId}`);
        return Array.isArray(directResponse.data) ? directResponse.data : [];
      }
      throw error;
    }
  },

  // Получить рейтинги ресторана
  getByRestaurantId: async (restaurantId) => {
    try {
      const response = await api.get(`/api/ratings/restaurant/${restaurantId}`);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      if (error.response?.status === 503 || error.response?.status === 500 || error.code === 'ERR_NETWORK') {
        try {
          const directResponse = await tryDirectConnection('GET', `/api/ratings/restaurant/${restaurantId}`);
          return Array.isArray(directResponse.data) ? directResponse.data : [];
        } catch (directError) {
          // Если сервис не запущен - возвращаем пустой массив без логов
          return [];
        }
      }
      // Для других ошибок также возвращаем пустой массив, чтобы не ломать UI
      return [];
    }
  },

  // Получить средний рейтинг ресторана
  getAverageRatingByRestaurantId: async (restaurantId) => {
    try {
      const response = await api.get(`/api/ratings/restaurant/${restaurantId}/average`);
      return response.data || 0;
    } catch (error) {
      if (error.response?.status === 503 || error.response?.status === 500 || error.code === 'ERR_NETWORK') {
        try {
          const directResponse = await tryDirectConnection('GET', `/api/ratings/restaurant/${restaurantId}/average`);
          return directResponse.data || 0;
        } catch (directError) {
          // Если сервис не запущен - возвращаем 0 без логов
          return 0;
        }
      }
      // Для других ошибок также возвращаем 0, чтобы не ломать UI
      return 0;
    }
  },

  // Получить рейтинги заказа
  getByOrderId: async (orderId) => {
    try {
      const response = await api.get(`/api/ratings/order/${orderId}`);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      if (error.response?.status === 503 || error.response?.status === 500 || error.code === 'ERR_NETWORK') {
        try {
          const directResponse = await tryDirectConnection('GET', `/api/ratings/order/${orderId}`);
          return Array.isArray(directResponse.data) ? directResponse.data : [];
        } catch (directError) {
          // Если сервис не запущен - возвращаем пустой массив без логов
          return [];
        }
      }
      return [];
    }
  },

  // Получить рейтинги по типу
  getByType: async (type) => {
    try {
      const response = await api.get(`/api/ratings/type/${type}`);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к rating-service');
        const directResponse = await tryDirectConnection('GET', `/api/ratings/type/${type}`);
        return Array.isArray(directResponse.data) ? directResponse.data : [];
      }
      throw error;
    }
  }
};

