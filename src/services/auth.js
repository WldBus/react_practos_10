import api from './api';
import axios from 'axios';

// Прямое подключение к user-service как fallback
const USER_SERVICE_DIRECT = 'http://localhost:8081';

const tryDirectConnection = async (method, endpoint, data = null) => {
  try {
    const config = {
      method,
      url: `${USER_SERVICE_DIRECT}${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
      },
      data
    };

    const response = await axios(config);
    return response;
  } catch (error) {
    console.warn('Direct connection to user-service failed:', error);
    throw error;
  }
};

export const authService = {
  // Регистрация
  register: async (userData) => {
    // Убеждаемся, что роль всегда передается
    const dataToSend = {
      ...userData,
      role: userData.role || 'CUSTOMER' // Дефолтная роль, если не указана
    };
    console.log('Registering user with role:', dataToSend.role);
    
    try {
      const response = await api.post('/api/users/register', dataToSend);
      console.log('Registration response:', response.data);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к user-service');
        try {
          const directResponse = await tryDirectConnection('POST', '/api/users/register', dataToSend);
          console.log('Registration via direct connection response:', directResponse.data);
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Вход
  login: async (email, password, rememberMe = false) => {
    try {
      const response = await api.post('/api/users/login', { email, password });
      if (response.data && response.data.token) {
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem('token', response.data.token);
        storage.setItem('user', JSON.stringify(response.data));
      }
      return response.data;
    } catch (error) {
      // Если Gateway недоступен (503), пробуем прямое подключение
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен для входа, пробую прямое подключение к user-service');
        try {
          const directResponse = await tryDirectConnection('POST', '/api/users/login', { email, password });
          if (directResponse.data && directResponse.data.token) {
            const storage = rememberMe ? localStorage : sessionStorage;
            storage.setItem('token', directResponse.data.token);
            storage.setItem('user', JSON.stringify(directResponse.data));
          }
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed for login');
          // Пробрасываем оригинальную ошибку с сообщением
          if (directError.response?.data?.message) {
            throw new Error(directError.response.data.message);
          }
          throw error;
        }
      }
      
      // Если это другая ошибка (например, 401 - неверные credentials)
      if (error.response?.data?.message) {
        throw new Error(error.response.data.message);
      }
      throw error;
    }
  },

  // Выход
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
  },

  // Получить текущего пользователя
  getCurrentUser: () => {
    const user = localStorage.getItem('user') || sessionStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  // Проверить аутентификацию
  isAuthenticated: () => {
    return !!(localStorage.getItem('token') || sessionStorage.getItem('token'));
  },

  // Получить данные пользователя по ID
  getUserById: async (userId) => {
    try {
      const response = await api.get(`/api/users/${userId}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к user-service');
        try {
          const directResponse = await tryDirectConnection('GET', `/api/users/${userId}`);
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Обновить адрес пользователя
  updateAddress: async (userId, address) => {
    try {
      const response = await api.put(`/api/users/${userId}/address`, { address: address || null });
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к user-service');
        try {
          const directResponse = await tryDirectConnection('PUT', `/api/users/${userId}/address`, { address: address || null });
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Забыли пароль - запрос токена восстановления
  forgotPassword: async (email) => {
    try {
      const response = await api.post('/api/users/forgot-password', { email });
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к user-service');
        try {
          const directResponse = await tryDirectConnection('POST', '/api/users/forgot-password', { email });
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Сброс пароля по токену
  resetPassword: async (token, newPassword) => {
    try {
      const response = await api.post('/api/users/reset-password', { token, newPassword });
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к user-service');
        try {
          const directResponse = await tryDirectConnection('POST', '/api/users/reset-password', { token, newPassword });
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
