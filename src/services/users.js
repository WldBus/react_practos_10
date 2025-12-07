import api from './api';
import axios from 'axios';

// Прямое подключение к user-service как fallback
const USER_SERVICE_DIRECT = 'http://localhost:8081';

const tryDirectConnection = async (method, endpoint, data = null) => {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');

    const config = {
      method,
      url: `${USER_SERVICE_DIRECT}${endpoint}`,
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
    console.warn('Direct connection to user-service failed:', error);
    throw error;
  }
};

export const userService = {
  // Получить всех пользователей (для админа)
  getAll: async () => {
    try {
      const response = await api.get('/api/users');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к user-service');
        try {
          const directResponse = await tryDirectConnection('GET', '/api/users');
          return Array.isArray(directResponse.data) ? directResponse.data : [];
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Получить пользователя по ID
  getById: async (id) => {
    try {
      const response = await api.get(`/api/users/${id}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к user-service');
        try {
          const directResponse = await tryDirectConnection('GET', `/api/users/${id}`);
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Обновить пользователя
  update: async (id, userData) => {
    try {
      const response = await api.put(`/api/users/${id}`, userData);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к user-service');
        try {
          const directResponse = await tryDirectConnection('PUT', `/api/users/${id}`, userData);
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Удалить пользователя
  delete: async (id) => {
    try {
      await api.delete(`/api/users/${id}`);
      return true;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к user-service');
        try {
          await tryDirectConnection('DELETE', `/api/users/${id}`);
          return true;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Получить пользователей по роли
  getByRole: async (role) => {
    try {
      const response = await api.get(`/api/users/role/${role}`);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к user-service');
        try {
          const directResponse = await tryDirectConnection('GET', `/api/users/role/${role}`);
          return Array.isArray(directResponse.data) ? directResponse.data : [];
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  }
};







