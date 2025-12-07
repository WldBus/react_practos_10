import api from './api';
import axios from 'axios';

// Прямое подключение к restaurant-service как fallback
const RESTAURANT_SERVICE_DIRECT = 'http://localhost:8083';

const tryDirectConnection = async (method, endpoint, data = null) => {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    
    const config = {
      method,
      url: `${RESTAURANT_SERVICE_DIRECT}${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
      },
      data
    };
    
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await axios(config);
    return response;
  } catch (error) {
    console.warn('Direct connection to restaurant-service failed:', error);
    throw error;
  }
};

export const restaurantService = {
  // Получить все рестораны
  getAll: async () => {
    try {
      const response = await api.get('/api/restaurants');
      const data = response.data;
      return Array.isArray(data) ? data : [];
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к restaurant-service');
        try {
          const directResponse = await tryDirectConnection('GET', '/api/restaurants');
          const data = directResponse.data;
          return Array.isArray(data) ? data : [];
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Получить ресторан по ID
  getById: async (id) => {
    try {
      const response = await api.get(`/api/restaurants/${id}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к restaurant-service');
        try {
          const directResponse = await tryDirectConnection('GET', `/api/restaurants/${id}`);
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Получить меню ресторана
  getMenu: async (restaurantId) => {
    try {
      const response = await api.get(`/api/restaurants/${restaurantId}/menu-items`);
      const data = response.data;
      return Array.isArray(data) ? data : [];
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к restaurant-service');
        try {
          const directResponse = await tryDirectConnection('GET', `/api/restaurants/${restaurantId}/menu-items`);
          const data = directResponse.data;
          return Array.isArray(data) ? data : [];
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Получить категории меню
  getCategories: async (restaurantId) => {
    try {
      const response = await api.get(`/api/restaurants/${restaurantId}/menu-categories`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к restaurant-service');
        try {
          const directResponse = await tryDirectConnection('GET', `/api/restaurants/${restaurantId}/menu-categories`);
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  }
};
