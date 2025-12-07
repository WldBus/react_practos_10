import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Card, Badge, Button } from 'react-bootstrap';
import { orderService } from '../../services/orders';
import { ratingService } from '../../services/rating';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import RatingModal from '../../components/RatingModal/RatingModal';
import './Orders.css';

const OrderHistory = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderRatings, setOrderRatings] = useState({});
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      navigate('/auth/login');
      return;
    }
    loadOrders(true); // Первая загрузка с индикатором
    
    // Автообновление каждые 10 секунд, чтобы видеть изменения статусов в реальном времени
    let interval;
    if (autoRefreshEnabled) {
      interval = setInterval(() => {
        loadOrders(false); // Фоновое обновление без индикатора загрузки
      }, 10000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id, autoRefreshEnabled]); // Используем user?.id вместо user, чтобы избежать множественных загрузок

  const loadOrders = async (showLoading = false) => {
    if (!isAuthenticated || !user) {
      return;
    }
    
    if (showLoading) {
      setLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const data = await orderService.getByCustomerId(user.id);
      // Убеждаемся, что data - это массив
      const ordersArray = Array.isArray(data) ? data : [];
      // Убрали избыточное логирование - только при необходимости отладки
      setOrders(ordersArray);

      // Загружаем рейтинги для доставленных заказов
      const deliveredOrders = ordersArray.filter(o => o.status === 'DELIVERED');
      if (deliveredOrders.length > 0) {
        try {
          const ratingsMap = {};
          for (const order of deliveredOrders) {
            try {
              const ratings = await ratingService.getByOrderId(order.id);
              ratingsMap[order.id] = ratings.length > 0;
            } catch (error) {
              console.warn(`Could not load ratings for order ${order.id}:`, error);
              ratingsMap[order.id] = false;
            }
          }
          setOrderRatings(ratingsMap);
        } catch (error) {
          console.warn('Could not load ratings:', error);
        }
      }
    } catch (error) {
      console.error('OrderHistory: Error loading orders:', error);
      
      if (error.response?.status === 503) {
        toast.error('Сервис заказов недоступен. Проверьте, что order-service запущен.');
      } else if (error.response?.status === 404) {
        toast.error('Заказы не найдены.');
      } else if (error.response?.status === 400) {
        toast.error('Неверный запрос. Проверьте ID пользователя.');
        console.error('OrderHistory: 400 Bad Request - возможно проблема с customerId:', user.id);
      } else {
        toast.error(`Ошибка загрузки заказов: ${error.message || 'Неизвестная ошибка'}`);
      }
      setOrders([]);
    } finally {
      if (showLoading) {
        setLoading(false);
      } else {
        setIsRefreshing(false);
      }
    }
  };

  const handleRateOrder = (order) => {
    setSelectedOrder(order);
    setShowRatingModal(true);
  };

  const handleRatingSuccess = () => {
    // Обновляем статус рейтинга для заказа
    if (selectedOrder) {
      setOrderRatings(prev => ({
        ...prev,
        [selectedOrder.id]: true
      }));
    }
    loadOrders();
  };

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm('Вы уверены, что хотите удалить этот заказ?')) {
      return;
    }

    try {
      await orderService.delete(orderId);
      toast.success('Заказ удален');
      loadOrders(); // Перезагружаем список
    } catch (error) {
      console.error('Error deleting order:', error);
      toast.error('Ошибка при удалении заказа');
    }
  };

  const handleDeleteAllOrders = async () => {
    if (!window.confirm(`Вы уверены, что хотите удалить все заказы (${orders.length} шт.)? Это действие нельзя отменить!`)) {
      return;
    }

    try {
      await orderService.deleteAllByCustomer(user.id);
      toast.success('Все заказы удалены');
      loadOrders(); // Перезагружаем список
    } catch (error) {
      console.error('Error deleting all orders:', error);
      toast.error('Ошибка при удалении заказов');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      PENDING: { variant: 'warning', text: 'В обработке' },
      CONFIRMED: { variant: 'info', text: 'Подтвержден' },
      PREPARING: { variant: 'info', text: 'Готовится' },
      READY_FOR_DELIVERY: { variant: 'primary', text: 'Готов к доставке' },
      READY: { variant: 'primary', text: 'Готов' }, // Для совместимости
      OUT_FOR_DELIVERY: { variant: 'success', text: 'В пути' },
      IN_DELIVERY: { variant: 'success', text: 'В пути' }, // Для совместимости
      DELIVERED: { variant: 'success', text: 'Доставлен' },
      CANCELLED: { variant: 'danger', text: 'Отменен' }
    };
    const badge = badges[status] || { variant: 'secondary', text: status };
    return <Badge bg={badge.variant}>{badge.text}</Badge>;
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
        <div className="d-flex align-items-center gap-3">
          <h2 className="mb-0">История заказов</h2>
          {isRefreshing && (
            <div className="spinner-border spinner-border-sm text-primary" role="status">
              <span className="visually-hidden">Обновление...</span>
            </div>
          )}
        </div>
        <div className="d-flex gap-2 align-items-center">
          <Button
            variant={autoRefreshEnabled ? "success" : "secondary"}
            size="sm"
            onClick={() => setAutoRefreshEnabled(!autoRefreshEnabled)}
            title={autoRefreshEnabled ? "Отключить автообновление" : "Включить автообновление"}
          >
            <i className={`fas fa-${autoRefreshEnabled ? 'sync-alt' : 'pause'} ${isRefreshing && autoRefreshEnabled ? 'fa-spin' : ''}`}></i>
            <span className="ms-1">{autoRefreshEnabled ? 'Автообновление' : 'Обновить вручную'}</span>
          </Button>
          {!autoRefreshEnabled && (
            <Button
              variant="outline-primary"
              size="sm"
              onClick={() => loadOrders(false)}
              title="Обновить сейчас"
            >
              <i className="fas fa-sync"></i>
            </Button>
          )}
          {orders.length > 0 && (
            <Button 
              variant="danger" 
              size="sm"
              onClick={handleDeleteAllOrders}
            >
              <i className="fas fa-trash me-2"></i>
              Удалить все заказы ({orders.length})
            </Button>
          )}
        </div>
      </div>
      {orders.length === 0 ? (
        <Card>
          <Card.Body className="text-center py-5">
            <i className="fas fa-shopping-bag fa-5x text-muted mb-4"></i>
            <h4>У вас пока нет заказов</h4>
            <p className="text-muted mb-4">Сделайте первый заказ!</p>
            <Button variant="primary" onClick={() => navigate('/restaurants')}>
              Выбрать ресторан
            </Button>
          </Card.Body>
        </Card>
      ) : (
        <div className="orders-list">
          {orders.map(order => (
            <Card key={order.id} className="mb-3">
              <Card.Body>
                <div className="d-flex justify-content-between align-items-start">
                  <div>
                    <h5>Заказ #{order.id}</h5>
                    <p className="text-muted mb-2">
                      <i className="fas fa-calendar me-2"></i>
                      {order.createdAt 
                        ? new Date(order.createdAt).toLocaleString('ru-RU', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        : 'Дата не указана'}
                    </p>
                    {order.deliveryAddress && (
                      <p className="mb-2">
                        <i className="fas fa-map-marker-alt me-2"></i>
                        {order.deliveryAddress}
                      </p>
                    )}
                    {getStatusBadge(order.status)}
                  </div>
                  <div className="text-end">
                    <h4 className="text-primary mb-3">
                      {order.totalAmount?.toFixed(2)} ₽
                    </h4>
                    <div className="d-flex gap-2 justify-content-end flex-wrap">
                      <Button
                        variant="outline-primary"
                        size="sm"
                        onClick={() => navigate(`/orders/track/${order.id}`)}
                      >
                        Отследить
                      </Button>
                      {order.status === 'DELIVERED' && !orderRatings[order.id] && (
                        <Button
                          variant="warning"
                          size="sm"
                          onClick={() => handleRateOrder(order)}
                        >
                          <i className="fas fa-star me-1"></i>
                          Оценить
                        </Button>
                      )}
                      {order.status === 'DELIVERED' && orderRatings[order.id] && (
                        <Badge bg="success" className="d-inline-flex align-items-center">
                          <i className="fas fa-check-circle me-1"></i>
                          Оценено
                        </Badge>
                      )}
                      <Button
                        variant="outline-danger"
                        size="sm"
                        onClick={() => handleDeleteOrder(order.id)}
                      >
                        <i className="fas fa-trash"></i>
                      </Button>
                    </div>
                  </div>
                </div>
              </Card.Body>
            </Card>
          ))}
        </div>
      )}

      <RatingModal
        show={showRatingModal}
        onHide={() => setShowRatingModal(false)}
        order={selectedOrder}
        restaurantId={selectedOrder?.restaurantId}
        onSuccess={handleRatingSuccess}
      />
    </Container>
  );
};

export default OrderHistory;
