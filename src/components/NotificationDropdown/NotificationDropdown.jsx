import React, { useState, useEffect } from 'react';
import { Dropdown, Badge, ListGroup, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { notificationService } from '../../services/notification';
import { useAuth } from '../../context/AuthContext';
import './NotificationDropdown.css';

const NotificationDropdown = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (user?.id) {
      loadNotifications();
      
      // Автообновление каждые 30 секунд
      const interval = setInterval(() => {
        loadNotifications(false); // Тихая загрузка без спиннера
      }, 30000);

      return () => clearInterval(interval);
    }
  }, [user?.id]);

  // Помечаем уведомления как прочитанные при открытии dropdown
  useEffect(() => {
    if (show && user?.id) {
      // Помечаем все непрочитанные как прочитанные при открытии dropdown
      const unreadCount = notifications.filter(n => n && !n.read).length;
      if (unreadCount > 0) {
        notificationService.markAllAsRead(user.id).then(() => {
          // Обновляем локальное состояние - помечаем все как прочитанные
          setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        }).catch(err => {
          console.warn('Failed to mark notifications as read:', err);
        });
      }
    }
  }, [show, user?.id]); // Зависим только от show и user?.id, не от notifications чтобы избежать циклов

  const loadNotifications = async (showLoading = true) => {
    if (!user?.id) return;

    if (showLoading) {
      setLoading(true);
    }

    try {
      const data = await notificationService.getByUserId(user.id);
      // Сортируем по дате (новые сверху)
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

  // Считаем непрочитанные уведомления (где read === false или null)
  const unreadCount = notifications.filter(n => n && !n.read).length;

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
        month: 'short',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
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

  if (!user) return null;

  return (
    <Dropdown show={show} onToggle={setShow} align="end">
      <Dropdown.Toggle variant="link" className="notification-toggle position-relative" id="notification-dropdown">
        <i className="fas fa-bell fs-4"></i>
        {unreadCount > 0 && (
          <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle notification-badge">
            {unreadCount > 99 ? '99+' : unreadCount}
          </Badge>
        )}
      </Dropdown.Toggle>

      <Dropdown.Menu className="notification-dropdown-menu">
        <Dropdown.Header>
          <div className="d-flex justify-content-between align-items-center">
            <span>Уведомления</span>
            <button
              className="btn btn-sm btn-link p-0"
              onClick={(e) => {
                e.stopPropagation();
                loadNotifications();
              }}
              disabled={loading}
            >
              <i className={`fas fa-sync-alt ${loading ? 'fa-spin' : ''}`}></i>
            </button>
          </div>
        </Dropdown.Header>
        
        <Dropdown.Divider />

        {loading && notifications.length === 0 ? (
          <div className="text-center py-3">
            <Spinner size="sm" variant="primary" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-4 text-muted">
            <i className="fas fa-bell-slash fa-2x mb-2"></i>
            <p className="mb-0">Нет уведомлений</p>
          </div>
        ) : (
          <ListGroup variant="flush" className="notification-list">
            {notifications.slice(0, 10).map((notification) => (
              <ListGroup.Item
                key={notification.id}
                className="notification-item"
                action
              >
                <div className="d-flex align-items-start">
                  <div className="notification-icon me-2">
                    <i className={getNotificationIcon(notification.type)}></i>
                  </div>
                  <div className="flex-grow-1">
                    <div className="d-flex justify-content-between align-items-start mb-1">
                      <strong className="notification-subject">
                        {notification.subject || 'Уведомление'}
                      </strong>
                      <small className="text-muted ms-2">
                        {formatDate(notification.createdAt)}
                      </small>
                    </div>
                    <p className="notification-message mb-0">
                      {notification.message}
                    </p>
                  </div>
                </div>
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}

        {notifications.length > 0 && (
          <>
            <Dropdown.Divider />
            <Dropdown.Item 
              as={Link} 
              to="/notifications" 
              className="text-center text-primary fw-bold"
              onClick={() => setShow(false)}
            >
              <i className="fas fa-list me-2"></i>
              {notifications.length > 10 
                ? `Показать все (${notifications.length})` 
                : `Все уведомления (${notifications.length})`}
            </Dropdown.Item>
          </>
        )}
      </Dropdown.Menu>
    </Dropdown>
  );
};

export default NotificationDropdown;

