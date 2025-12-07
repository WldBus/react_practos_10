import React, { useState, useEffect } from 'react';
import { Container, Card, Badge, Spinner, Button } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { notificationService } from '../../services/notification';
import { useNavigate } from 'react-router-dom';
import './Notifications.css';

const Notifications = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/auth/login');
      return;
    }
    loadNotifications();
    
    // Помечаем все уведомления как прочитанные при загрузке страницы
    if (user?.id) {
      notificationService.markAllAsRead(user.id).catch(err => {
        console.warn('Failed to mark notifications as read:', err);
      });
    }
    
    // Автообновление каждые 30 секунд
    const interval = setInterval(() => {
      loadNotifications(false);
    }, 30000);

    return () => clearInterval(interval);
  }, [user, navigate]);

  const loadNotifications = async (showLoading = true) => {
    if (!user?.id) return;

    if (showLoading) {
      setLoading(true);
    }

    try {
      const data = await notificationService.getByUserId(user.id);
      const sorted = Array.isArray(data) 
        ? data.sort((a, b) => {
            const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
            const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
            return dateB - dateA;
          })
        : [];
      setNotifications(sorted);
    } catch (error) {
      console.warn('Error loading notifications:', error);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'Только что';
      if (diffMins < 60) return `${diffMins} мин назад`;
      if (diffHours < 24) return `${diffHours} ч назад`;
      if (diffDays < 7) return `${diffDays} дн назад`;
      
      return date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return '';
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'EMAIL':
        return 'fas fa-envelope';
      case 'SMS':
        return 'fas fa-sms';
      default:
        return 'fas fa-bell';
    }
  };

  const getNotificationTypeBadge = (type) => {
    switch (type) {
      case 'EMAIL':
        return <Badge bg="info" className="me-2">Email</Badge>;
      case 'SMS':
        return <Badge bg="success" className="me-2">SMS</Badge>;
      default:
        return null;
    }
  };

  const isUnread = (notification) => {
    // Уведомление считается непрочитанным, если read === false или null
    return notification && !notification.read;
  };

  if (loading) {
    return (
      <Container className="page-container text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Загрузка...</span>
        </div>
      </Container>
    );
  }

  return (
    <Container className="page-container">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>
          <i className="fas fa-bell me-2"></i>
          Мои уведомления
        </h2>
        <Button 
          variant="outline-primary" 
          onClick={() => loadNotifications()}
          disabled={loading}
        >
          <i className={`fas fa-sync-alt ${loading ? 'fa-spin' : ''} me-2`}></i>
          Обновить
        </Button>
      </div>

      {notifications.length === 0 ? (
        <Card className="text-center py-5">
          <Card.Body>
            <i className="fas fa-bell-slash fa-3x text-muted mb-3"></i>
            <h5 className="text-muted">Нет уведомлений</h5>
            <p className="text-muted">Когда появятся новые уведомления, они будут отображаться здесь</p>
          </Card.Body>
        </Card>
      ) : (
        <div className="notifications-list">
          {notifications.map((notification) => (
            <Card 
              key={notification.id} 
              className={`mb-3 notification-card ${isUnread(notification) ? 'unread' : ''}`}
            >
              <Card.Body>
                <div className="d-flex align-items-start">
                  <div className="notification-icon-large me-3">
                    <i className={getNotificationIcon(notification.type)}></i>
                  </div>
                  <div className="flex-grow-1">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div>
                        <h5 className="mb-1">
                          {getNotificationTypeBadge(notification.type)}
                          {isUnread(notification) && (
                            <Badge bg="danger" pill className="me-2">Новое</Badge>
                          )}
                          <span>{notification.subject || 'Уведомление'}</span>
                        </h5>
                      </div>
                      <small className="text-muted">
                        {formatDate(notification.createdAt)}
                      </small>
                    </div>
                    <p className="notification-message mb-0">
                      {notification.message}
                    </p>
                  </div>
                </div>
              </Card.Body>
            </Card>
          ))}
        </div>
      )}
    </Container>
  );
};

export default Notifications;

