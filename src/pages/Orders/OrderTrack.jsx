import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Container, Card, Row, Col } from 'react-bootstrap';
import { orderService } from '../../services/orders';
import { deliveryService } from '../../services/delivery';
import OrderTracker from '../../components/OrderTracker/OrderTracker';
import { toast } from 'react-toastify';
import './Orders.css';

const OrderTrack = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [delivery, setDelivery] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrder();
    loadDelivery();
    // Обновление каждые 5 секунд
    const interval = setInterval(() => {
      loadOrder();
      loadDelivery();
    }, 5000);

    return () => clearInterval(interval);
  }, [id]);

  const loadOrder = async () => {
    try {
      const data = await orderService.getById(id);
      setOrder(data);
    } catch (error) {
      toast.error('Ошибка загрузки заказа');
    }
  };

  const loadDelivery = async () => {
    try {
      const data = await deliveryService.getByOrderId(id);
      setDelivery(data);
    } catch (error) {
      // Доставка может быть еще не создана
    }
  };

  if (loading && !order) {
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
      {order && (
        <>
          <h2 className="mb-4">Отслеживание заказа #{order.id}</h2>
          <OrderTracker order={order} />
          
          <Row className="mt-4">
            <Col md={6}>
              <Card>
                <Card.Body>
                  <h5>Детали заказа</h5>
                  <p><strong>Адрес доставки:</strong> {order.deliveryAddress}</p>
                  <p><strong>Сумма:</strong> {order.totalAmount?.toFixed(2)} ₽</p>
                  {order.specialInstructions && (
                    <p><strong>Пожелания:</strong> {order.specialInstructions}</p>
                  )}
                </Card.Body>
              </Card>
            </Col>
            <Col md={6}>
              <Card>
                <Card.Body>
                  <h5>Доставка</h5>
                  {delivery ? (
                    <>
                      {delivery.courierId && (
                        <p><strong>Курьер:</strong> ID {delivery.courierId}</p>
                      )}
                      <p><strong>Статус:</strong> {delivery.status}</p>
                      {delivery.estimatedDeliveryTime && (
                        <p>
                          <strong>Ожидаемое время:</strong>{' '}
                          {delivery.estimatedDeliveryTime} минут
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-muted">Доставка еще не назначена</p>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>
          
          {/* Заглушка для карты */}
          <Card className="mt-4">
            <Card.Body>
              <h5>Карта доставки</h5>
              <div className="map-placeholder bg-light p-5 text-center rounded">
                <i className="fas fa-map-marked-alt fa-3x text-muted mb-3"></i>
                <p className="text-muted">
                  Карта отслеживания курьера появится здесь
                </p>
              </div>
            </Card.Body>
          </Card>
        </>
      )}
    </Container>
  );
};

export default OrderTrack;







