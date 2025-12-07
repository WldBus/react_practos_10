import React, { useState, useEffect } from 'react';
import { Container, Card, Button, Badge, Row, Col, Spinner } from 'react-bootstrap';
import { orderService } from '../../services/orders';
import { deliveryService } from '../../services/delivery';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import './Delivery.css';

const CourierDashboard = () => {
  const { user, isAuthenticated } = useAuth();
  const [availableOrders, setAvailableOrders] = useState([]);
  const [myDeliveries, setMyDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      return;
    }
    if (user.role !== 'COURIER') {
      return;
    }
    if (user && user.id) {
      loadDeliveries();
      // Автообновление каждые 30 секунд
      const interval = setInterval(loadDeliveries, 30000);
      return () => clearInterval(interval);
    }
  }, [user, isAuthenticated]);

  const loadDeliveries = async () => {
    try {
      setLoading(true);
      
      // Получаем все заказы
      const allOrders = await orderService.getAll();
      console.log('CourierDashboard: All orders loaded:', allOrders.length, allOrders);
      
      // Получаем все доставки, чтобы узнать какие заказы уже назначены
      let assignedOrderIds = new Set();
      try {
        const allDeliveries = await deliveryService.getAll();
        console.log('CourierDashboard: All deliveries loaded:', allDeliveries.length, allDeliveries);
        assignedOrderIds = new Set(allDeliveries.map(d => d.orderId).filter(id => id != null));
      } catch (error) {
        console.warn('Could not load deliveries, assuming none assigned:', error);
      }
      
      // Доступные заказы - готовые к доставке или готовящиеся и еще не назначенные курьеру
      const readyOrders = allOrders.filter(order => {
        // Показываем заказы в статусах: PENDING, CONFIRMED, PREPARING, READY_FOR_DELIVERY
        // Это заказы, которые могут быть приняты курьером
        const isReady = order.status === 'PENDING' ||
                       order.status === 'CONFIRMED' ||
                       order.status === 'PREPARING' ||
                       order.status === 'READY_FOR_DELIVERY' || 
                       order.status === 'READY';
        const isNotAssigned = !assignedOrderIds.has(order.id);
        // Исключаем завершенные и отмененные заказы
        const isNotCompleted = order.status !== 'DELIVERED' && order.status !== 'CANCELLED';
        console.log(`CourierDashboard: Order ${order.id}: status=${order.status}, isReady=${isReady}, isNotAssigned=${isNotAssigned}, isNotCompleted=${isNotCompleted}`);
        return isReady && isNotAssigned && isNotCompleted;
      });
      console.log('CourierDashboard: Ready orders:', readyOrders.length, readyOrders);
      setAvailableOrders(readyOrders);

      // Получаем доставки курьера через delivery-service
      let courierDeliveries = [];
      try {
        courierDeliveries = await deliveryService.getByCourier(user.id);
        console.log('Loaded courier deliveries:', courierDeliveries);
      } catch (error) {
        console.warn('Could not load courier deliveries from delivery-service:', error);
        // Продолжаем без доставок из delivery-service
      }

      if (courierDeliveries.length > 0) {
        // Объединяем данные доставок с данными заказов
        const deliveriesWithOrders = await Promise.all(
          courierDeliveries.map(async (delivery) => {
            try {
              const order = await orderService.getById(delivery.orderId);
              return {
                ...delivery,
                orderId: delivery.orderId,
                status: order?.status || delivery.status,
                deliveryAddress: order?.deliveryAddress || delivery.deliveryAddress,
                totalAmount: order?.totalAmount
              };
            } catch (error) {
              console.warn('Could not load order for delivery:', delivery.orderId, error);
              return {
                ...delivery,
                orderId: delivery.orderId,
                status: delivery.status,
                deliveryAddress: delivery.deliveryAddress
              };
            }
          })
        );
        setMyDeliveries(deliveriesWithOrders);
      } else {
        // Если delivery-service недоступен или пуст, используем заказы со статусом OUT_FOR_DELIVERY
        console.log('CourierDashboard: No deliveries from service, filtering orders by OUT_FOR_DELIVERY status');
        const myOrders = allOrders.filter(order => {
          // Используем правильные статусы из enum: OUT_FOR_DELIVERY вместо IN_DELIVERY
          const isInDelivery = order.status === 'OUT_FOR_DELIVERY' || order.status === 'IN_DELIVERY';
          console.log(`CourierDashboard: Order ${order.id}: status=${order.status}, isInDelivery=${isInDelivery}`);
          return isInDelivery;
        });
        console.log('CourierDashboard: My orders (IN_DELIVERY):', myOrders.length, myOrders);
        setMyDeliveries(myOrders.map(order => ({
          id: order.id,
          orderId: order.id,
          status: order.status,
          deliveryAddress: order.deliveryAddress,
          totalAmount: order.totalAmount
        })));
      }
    } catch (error) {
      console.error('Error loading deliveries:', error);
      // Если это сетевая ошибка или 503, не показываем toast - это нормально
      if (error.response?.status !== 503 && error.code !== 'ERR_NETWORK') {
        toast.error('Ошибка загрузки доставок');
      }
      // Устанавливаем пустые массивы, чтобы интерфейс не был пустым
      setAvailableOrders([]);
      setMyDeliveries([]);
    } finally {
      setLoading(false);
    }
  };

  const handleTakeOrder = async (orderId) => {
    try {
      // Сначала обновляем статус до READY_FOR_DELIVERY, если заказ еще готовится
      const order = await orderService.getById(orderId);
      if (order && (order.status === 'PREPARING' || order.status === 'CONFIRMED' || order.status === 'PENDING')) {
        await orderService.updateStatus(orderId, 'READY_FOR_DELIVERY');
      }
      
      // Назначаем курьера на заказ - обновляем статус на OUT_FOR_DELIVERY
      await orderService.updateStatus(orderId, 'OUT_FOR_DELIVERY');
      
      // Пытаемся создать или обновить доставку через delivery-service
      try {
        await deliveryService.assign(orderId, user.id);
      } catch (error) {
        console.warn('Delivery service unavailable, continuing with order status update');
      }
      
      toast.success('Заказ принят к доставке!');
      loadDeliveries();
    } catch (error) {
      console.error('Error taking order:', error);
      toast.error('Ошибка принятия заказа: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleCompleteOrder = async (orderId) => {
    try {
      console.log(`CourierDashboard: Completing order ${orderId}`);
      
      // Обновляем статус заказа на DELIVERED
      const updatedOrder = await orderService.updateStatus(orderId, 'DELIVERED');
      console.log(`CourierDashboard: Order status updated to DELIVERED:`, updatedOrder);
      
      // Проверяем, что статус действительно обновился
      if (updatedOrder && updatedOrder.status !== 'DELIVERED') {
        console.warn(`CourierDashboard: Warning - Status not updated correctly. Expected DELIVERED, got ${updatedOrder.status}`);
      }
      
      // Обновляем статус доставки через delivery-service
      try {
        await deliveryService.updateStatus(orderId, 'DELIVERED');
      } catch (error) {
        console.warn('Delivery service unavailable, continuing with order status update');
      }
      
      toast.success('Заказ доставлен!');
      
      // Небольшая задержка перед обновлением, чтобы дать серверу время сохранить изменения
      setTimeout(() => {
        loadDeliveries();
      }, 500);
    } catch (error) {
      console.error('CourierDashboard: Error completing order:', error);
      console.error('CourierDashboard: Error response:', error.response);
      console.error('CourierDashboard: Error details:', error.response?.data);
      const errorMessage = error.response?.data?.message || error.message || 'Неизвестная ошибка';
      toast.error('Ошибка обновления статуса: ' + errorMessage);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      PENDING: { variant: 'warning', text: 'В обработке' },
      CONFIRMED: { variant: 'info', text: 'Подтвержден' },
      PREPARING: { variant: 'info', text: 'Готовится' },
      READY_FOR_DELIVERY: { variant: 'primary', text: 'Готов к доставке' },
      READY: { variant: 'primary', text: 'Готов к доставке' }, // Для совместимости
      OUT_FOR_DELIVERY: { variant: 'success', text: 'В пути' },
      IN_DELIVERY: { variant: 'success', text: 'В пути' }, // Для совместимости
      DELIVERED: { variant: 'success', text: 'Доставлен' },
      CANCELLED: { variant: 'danger', text: 'Отменен' }
    };
    const badge = badges[status] || { variant: 'secondary', text: status };
    return <Badge bg={badge.variant}>{badge.text}</Badge>;
  };

  const canTakeOrder = (status) => {
    // Можно взять заказ, если он в статусе PENDING, CONFIRMED, PREPARING или READY_FOR_DELIVERY
    return status === 'PREPARING' || 
           status === 'CONFIRMED' || 
           status === 'PENDING' || 
           status === 'READY_FOR_DELIVERY' || 
           status === 'READY';
  };

  if (loading && availableOrders.length === 0 && myDeliveries.length === 0) {
    return (
      <Container className="page-container text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3">Загрузка...</p>
      </Container>
    );
  }

  return (
    <Container className="page-container">
      <h2 className="mb-4">Панель курьера</h2>
      
      <Row className="mb-4">
        <Col md={6}>
          <Card>
            <Card.Header>
              <h5>Мои доставки</h5>
            </Card.Header>
            <Card.Body>
              {myDeliveries.length === 0 ? (
                <p className="text-muted">У вас нет активных доставок</p>
              ) : (
                myDeliveries.map(delivery => (
                  <div key={delivery.id || delivery.orderId} className="mb-3 p-3 border rounded">
                    <div className="d-flex justify-content-between">
                      <div>
                        <h6>Заказ #{delivery.orderId || delivery.id}</h6>
                        <p className="mb-1">
                          {getStatusBadge(delivery.status)}
                        </p>
                        <p className="text-muted small">
                          <i className="fas fa-map-marker-alt me-1"></i>
                          {delivery.deliveryAddress || 'Адрес не указан'}
                        </p>
                        {delivery.totalAmount && (
                          <p className="mb-0">
                            <strong>{delivery.totalAmount.toFixed(2)} ₽</strong>
                          </p>
                        )}
                      </div>
                      <div>
                        {delivery.status !== 'DELIVERED' && (
                          <Button
                            size="sm"
                            variant="success"
                            onClick={() => {
                              console.log(`CourierDashboard: Button clicked for order ${delivery.orderId || delivery.id}, current status: ${delivery.status}`);
                              handleCompleteOrder(delivery.orderId || delivery.id);
                            }}
                          >
                            Доставлено
                          </Button>
                        )}
                        {delivery.status === 'DELIVERED' && (
                          <Badge bg="success">Доставлен</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </Card.Body>
          </Card>
        </Col>
        <Col md={6}>
          <Card>
            <Card.Header>
              <h5>Доступные заказы</h5>
            </Card.Header>
            <Card.Body>
              {availableOrders.length === 0 ? (
                <p className="text-muted">Нет доступных заказов для доставки</p>
              ) : (
                availableOrders.map(order => (
                  <div key={order.id} className="mb-3 p-3 border rounded">
                    <div className="d-flex justify-content-between align-items-start">
                      <div>
                        <h6>Заказ #{order.id}</h6>
                        <p className="mb-1">
                          {getStatusBadge(order.status)}
                        </p>
                        <p className="text-muted small mb-1">
                          <i className="fas fa-map-marker-alt me-1"></i>
                          {order.deliveryAddress || 'Адрес не указан'}
                        </p>
                        {order.totalAmount && (
                          <p className="mb-1">
                            <strong>{order.totalAmount.toFixed(2)} ₽</strong>
                          </p>
                        )}
                        {order.createdAt && (
                          <p className="text-muted small mb-0">
                            <i className="fas fa-clock me-1"></i>
                            {new Date(order.createdAt).toLocaleString('ru-RU', {
                              day: '2-digit',
                              month: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        )}
                      </div>
                      <div>
                        {canTakeOrder(order.status) ? (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => handleTakeOrder(order.id)}
                          >
                            {order.status === 'PREPARING' || order.status === 'PENDING' || order.status === 'CONFIRMED' 
                              ? 'Принять к доставке' 
                              : 'Взять заказ'}
                          </Button>
                        ) : (
                          <Badge bg="secondary">Недоступен</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Заглушка для карты маршрута */}
      <Card>
        <Card.Header>
          <h5>Карта маршрута</h5>
        </Card.Header>
        <Card.Body>
          <div className="map-placeholder bg-light p-5 text-center rounded">
            <i className="fas fa-route fa-3x text-muted mb-3"></i>
            <p className="text-muted">
              Карта маршрута будет отображаться здесь
            </p>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default CourierDashboard;
