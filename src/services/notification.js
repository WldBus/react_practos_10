import api from './api';

const NOTIFICATION_SERVICE_URL = 'http://localhost:8086';

/**
 * Пытается выполнить прямое подключение к notification-service
 */
const tryDirectConnection = async (method, url, data = null) => {
  try {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'omit', // Не отправляем cookies для прямого подключения
    };

    if (data) {
      options.body = JSON.stringify(data);
    }

    const fullUrl = `${NOTIFICATION_SERVICE_URL}${url}`;
    
    const response = await fetch(fullUrl, options);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    } else {
      return await response.text();
    }
  } catch (error) {
    // Улучшенная обработка ошибок - не логируем ERR_CONNECTION_REFUSED, это нормально когда сервис не запущен
    if (error.message && !error.message.includes('Failed to fetch') && !error.message.includes('ERR_CONNECTION_REFUSED')) {
      console.warn('Direct connection to notification-service failed:', error.message);
    }
    throw error;
  }
};

export const notificationService = {
  /**
   * Получить все уведомления
   */
  getAll: async () => {
    try {
      const response = await api.get('/api/notifications');
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к notification-service');
        try {
          return await tryDirectConnection('GET', '/api/notifications');
        } catch (directError) {
          console.warn('Прямое подключение к notification-service тоже не удалось');
          return [];
        }
      }
      console.warn('Error getting notifications:', error);
      return [];
    }
  },

  /**
   * Получить уведомления для конкретного пользователя
   */
  getByUserId: async (userId) => {
    try {
      const response = await api.get(`/api/notifications/user/${userId}`);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      if (error.response?.status === 503 || error.response?.status === 500 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен или ошибка сервера, пробую прямое подключение к notification-service');
        try {
          const data = await tryDirectConnection('GET', `/api/notifications/user/${userId}`);
          return Array.isArray(data) ? data : [];
        } catch (directError) {
          // Не логируем, если это просто отсутствие сервиса - это нормально в режиме разработки
          if (directError.message && !directError.message.includes('Failed to fetch')) {
            console.warn('Прямое подключение к notification-service не удалось');
          }
          return [];
        }
      }
      console.warn(`Error getting notifications for user ${userId}:`, error);
      return []; // Всегда возвращаем пустой массив при ошибке, чтобы UI не ломался
    }
  },

  /**
   * Получить уведомление по ID
   */
  getById: async (id) => {
    try {
      const response = await api.get(`/api/notifications/${id}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к notification-service');
        try {
          return await tryDirectConnection('GET', `/api/notifications/${id}`);
        } catch (directError) {
          console.warn('Прямое подключение к notification-service тоже не удалось');
          return null;
        }
      }
      console.warn(`Error getting notification ${id}:`, error);
      return null;
    }
  },

  /**
   * Отправить уведомление
   */
  send: async (notificationRequest) => {
    try {
      const response = await api.post('/api/notifications/send', notificationRequest);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к notification-service');
        try {
          return await tryDirectConnection('POST', '/api/notifications/send', notificationRequest);
        } catch (directError) {
          console.warn('Прямое подключение к notification-service тоже не удалось');
          throw directError;
        }
      }
      throw error;
    }
  },

  /**
   * Пометить уведомление как прочитанное
   */
  markAsRead: async (id) => {
    try {
      const response = await api.put(`/api/notifications/${id}/read`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.response?.status === 500 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к notification-service');
        try {
          return await tryDirectConnection('PUT', `/api/notifications/${id}/read`);
        } catch (directError) {
          console.warn('Прямое подключение к notification-service тоже не удалось');
          throw directError;
        }
      }
      throw error;
    }
  },

  /**
   * Пометить все уведомления пользователя как прочитанные
   */
  markAllAsRead: async (userId) => {
    try {
      const response = await api.put(`/api/notifications/user/${userId}/read-all`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 503 || error.response?.status === 500 || error.code === 'ERR_NETWORK') {
        console.warn('Gateway недоступен, пробую прямое подключение к notification-service');
        try {
          return await tryDirectConnection('PUT', `/api/notifications/user/${userId}/read-all`);
        } catch (directError) {
          console.warn('Прямое подключение к notification-service тоже не удалось');
          throw directError;
        }
      }
      throw error;
    }
  },
};

