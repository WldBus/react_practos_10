import api from './api';
import axios from 'axios';

// Прямое подключение к payment-service как fallback
const PAYMENT_SERVICE_DIRECT = 'http://localhost:8085';

const tryDirectConnection = async (method, endpoint, data = null) => {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    
    const config = {
      method,
      url: `${PAYMENT_SERVICE_DIRECT}${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
      },
      data,
      timeout: 5000
    };
    
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await axios(config);
    return response;
  } catch (error) {
    if (error.code === 'ERR_NETWORK' || error.message?.includes('ERR_CONNECTION_REFUSED')) {
      // Не логируем, просто пробрасываем
    }
    throw error;
  }
};

export const paymentService = {
  // Обработать платеж
  processPayment: async (paymentData) => {
    try {
      const response = await api.post('/api/payments', paymentData);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к payment-service');
        try {
          const directResponse = await tryDirectConnection('POST', '/api/payments', paymentData);
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Получить все платежи
  getAll: async () => {
    try {
      const response = await api.get('/api/payments');
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к payment-service');
        try {
          const directResponse = await tryDirectConnection('GET', '/api/payments');
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          return [];
        }
      }
      return [];
    }
  },

  // Получить платеж по ID
  getById: async (id) => {
    try {
      const response = await api.get(`/api/payments/${id}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к payment-service');
        try {
          const directResponse = await tryDirectConnection('GET', `/api/payments/${id}`);
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          throw error;
        }
      }
      throw error;
    }
  },

  // Получить платежи по заказу
  getByOrderId: async (orderId) => {
    try {
      const response = await api.get(`/api/payments/order/${orderId}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к payment-service');
        try {
          const directResponse = await tryDirectConnection('GET', `/api/payments/order/${orderId}`);
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          return [];
        }
      }
      return [];
    }
  },

  // Получить платежи по статусу
  getByStatus: async (status) => {
    try {
      const response = await api.get(`/api/payments/status/${status}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к payment-service');
        try {
          const directResponse = await tryDirectConnection('GET', `/api/payments/status/${status}`);
          return directResponse.data;
        } catch (directError) {
          console.error('Both Gateway and direct connection failed');
          return [];
        }
      }
      return [];
    }
  }
};

export default paymentService;











