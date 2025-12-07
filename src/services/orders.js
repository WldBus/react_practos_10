import api from './api';
import axios from 'axios';

// Прямое подключение к order-service как fallback
const ORDER_SERVICE_DIRECT = 'http://localhost:8082';

const tryDirectConnection = async (method, endpoint, data = null) => {
  try {
    // Получаем токен для авторизации
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    
    const config = {
      method,
      url: `${ORDER_SERVICE_DIRECT}${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
      },
      data
    };
    
    // Добавляем токен, если есть
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await axios(config);
    return response;
  } catch (error) {
    console.warn('Direct connection failed:', error);
    throw error;
  }
};

export const orderService = {
  // Создать заказ
  create: async (orderData) => {
    try {
      // Сначала пробуем через Gateway
      const response = await api.post('/api/orders', orderData);
      return response.data;
    } catch (error) {
      // Если Gateway недоступен (503), пробуем прямое подключение
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к order-service');
        try {
          const directResponse = await tryDirectConnection('POST', '/api/orders', orderData);
          return directResponse.data;
        } catch (directError) {
          // Если и прямое подключение не работает, пробрасываем оригинальную ошибку
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Получить заказ по ID
  getById: async (id) => {
    try {
      // Сначала пробуем через Gateway
      const response = await api.get(`/api/orders/${id}`);
      return response.data;
    } catch (error) {
      // Если Gateway недоступен (503), пробуем прямое подключение
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен для получения заказа, пробую прямое подключение к order-service');
        try {
          const directResponse = await tryDirectConnection('GET', `/api/orders/${id}`);
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed for getById');
          throw error;
        }
      }
      throw error;
    }
  },

  // Получить заказы пользователя
  getByCustomerId: async (customerId) => {
    try {
      // Сначала пробуем через Gateway
      const response = await api.get(`/api/orders/customer/${customerId}`);
      
      // Если ответ пришел как строка (из-за проблемы с сериализацией), пробуем распарсить
      let data = response.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch (e) {
          console.error('orderService: Failed to parse string data:', e);
          throw new Error('Invalid response format');
        }
      }
      
      // Убеждаемся, что возвращаем массив
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error('orderService: Error in getByCustomerId:', error);
      
      // Если Gateway недоступен (503), пробуем прямое подключение
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен для получения заказов, пробую прямое подключение к order-service');
        try {
          const directResponse = await tryDirectConnection('GET', `/api/orders/customer/${customerId}`);
          console.log('orderService: Direct connection response:', directResponse.data);
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed for getByCustomerId');
          console.error('Direct error:', directError);
          throw error;
        }
      }
      throw error;
    }
  },

  // Обновить статус заказа
  updateStatus: async (orderId, status, manual = false) => {
    console.log(`orderService: Updating order ${orderId} status to ${status} (manual: ${manual})`);
    try {
      const response = await api.put(`/api/orders/${orderId}/status?status=${status}&manual=${manual}`);
      console.log(`orderService: Status updated successfully:`, response.data);
      return response.data;
    } catch (error) {
      console.error(`orderService: Error updating status:`, error);
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к order-service');
        try {
          const directResponse = await tryDirectConnection('PUT', `/api/orders/${orderId}/status?status=${status}&manual=${manual}`);
          console.log(`orderService: Direct connection - status updated:`, directResponse.data);
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

      // Добавить item в заказ
  addItem: async (orderId, item) => {
    const response = await api.post(`/api/orders/${orderId}/items`, item);
    return response.data;
  },

  // Получить все заказы (для админа)
  getAll: async () => {
    try {
      const response = await api.get('/api/orders');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к order-service');
        try {
          const directResponse = await tryDirectConnection('GET', '/api/orders');
          return Array.isArray(directResponse.data) ? directResponse.data : [];
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Удалить заказ
  delete: async (orderId) => {
    try {
      await api.delete(`/api/orders/${orderId}`);
      return true;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к order-service');
        try {
          await tryDirectConnection('DELETE', `/api/orders/${orderId}`);
          return true;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Удалить все заказы пользователя
  deleteAllByCustomer: async (customerId) => {
    try {
      await api.delete(`/api/orders/customer/${customerId}/all`);
      return true;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к order-service');
        try {
          await tryDirectConnection('DELETE', `/api/orders/customer/${customerId}/all`);
          return true;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  }
};
