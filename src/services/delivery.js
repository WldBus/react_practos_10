import api from './api';
import axios from 'axios';

// Прямое подключение к delivery-service как fallback
const DELIVERY_SERVICE_DIRECT = 'http://localhost:8084';

const tryDirectConnection = async (method, endpoint, data = null) => {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');

    const config = {
      method,
      url: `${DELIVERY_SERVICE_DIRECT}${endpoint}`,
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
    console.warn('Direct connection to delivery-service failed:', error);
    throw error;
  }
};

export const deliveryService = {
  // Получить доставку по ID
  getById: async (id) => {
    try {
      const response = await api.get(`/api/deliveries/${id}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        const directResponse = await tryDirectConnection('GET', `/api/deliveries/${id}`);
        return directResponse.data;
      }
      throw error;
    }
  },

  // Получить доставку по заказу
  getByOrderId: async (orderId) => {
    try {
      const response = await api.get(`/api/deliveries/order/${orderId}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        const directResponse = await tryDirectConnection('GET', `/api/deliveries/order/${orderId}`);
        return directResponse.data;
      }
      throw error;
    }
  },

  // Получить все доставки
  getAll: async () => {
    try {
      const response = await api.get('/api/deliveries');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        const directResponse = await tryDirectConnection('GET', '/api/deliveries');
        return Array.isArray(directResponse.data) ? directResponse.data : [];
      }
      throw error;
    }
  },

  // Получить доставки курьера
  getByCourier: async (courierId) => {
    try {
      const response = await api.get(`/api/deliveries/courier/${courierId}`);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        const directResponse = await tryDirectConnection('GET', `/api/deliveries/courier/${courierId}`);
        return Array.isArray(directResponse.data) ? directResponse.data : [];
      }
      throw error;
    }
  },

  // Назначить курьера на заказ (создает или обновляет доставку)
  assign: async (orderId, courierId) => {
    try {
      // Сначала пытаемся получить существующую доставку для этого заказа
      try {
        const existingDelivery = await deliveryService.getByOrderId(orderId);
        if (existingDelivery && existingDelivery.id) {
          // Если доставка существует, назначаем курьера
          const response = await api.put(`/api/deliveries/${existingDelivery.id}/assign?courierId=${courierId}`);
          return response.data;
        }
      } catch (error) {
        // Доставка не найдена, создаем новую
      }

      // Создаем новую доставку
      const newDelivery = {
        orderId: orderId,
        courierId: courierId,
        status: 'ASSIGNED'
      };
      const response = await api.post('/api/deliveries', newDelivery);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        // Fallback на прямое подключение
        try {
          const existingDelivery = await tryDirectConnection('GET', `/api/deliveries/order/${orderId}`);
          if (existingDelivery.data && existingDelivery.data.id) {
            const directResponse = await tryDirectConnection('PUT', `/api/deliveries/${existingDelivery.data.id}/assign?courierId=${courierId}`);
            return directResponse.data;
          }
        } catch (err) {
          // Создаем новую
        }
        const newDelivery = {
          orderId: orderId,
          courierId: courierId,
          status: 'ASSIGNED'
        };
        const directResponse = await tryDirectConnection('POST', '/api/deliveries', newDelivery);
        return directResponse.data;
      }
      throw error;
    }
  },

  // Назначить курьера (старый метод для совместимости)
  assignCourier: async (deliveryId, courierId) => {
    try {
      const response = await api.put(`/api/deliveries/${deliveryId}/assign?courierId=${courierId}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        const directResponse = await tryDirectConnection('PUT', `/api/deliveries/${deliveryId}/assign?courierId=${courierId}`);
        return directResponse.data;
      }
      throw error;
    }
  },

  // Обновить статус доставки
  updateStatus: async (deliveryId, status) => {
    try {
      const response = await api.put(`/api/deliveries/${deliveryId}/status?status=${status}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        const directResponse = await tryDirectConnection('PUT', `/api/deliveries/${deliveryId}/status?status=${status}`);
        return directResponse.data;
      }
      throw error;
    }
  }
};
