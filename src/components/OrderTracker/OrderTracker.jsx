import React from 'react';
import { Card } from 'react-bootstrap';
import './OrderTracker.css';

const OrderTracker = ({ order }) => {
  // Определяем правильную последовательность статусов заказа
  const statusSequence = [
    'PENDING',
    'CONFIRMED', 
    'PREPARING',
    'READY_FOR_DELIVERY',
    'OUT_FOR_DELIVERY',
    'DELIVERED'
  ];
  
  // Маппинг альтернативных названий статусов
  const statusMapping = {
    'READY': 'READY_FOR_DELIVERY',
    'IN_DELIVERY': 'OUT_FOR_DELIVERY'
  };
  
  const statuses = [
    { key: 'PENDING', label: 'В обработке', icon: 'fa-hourglass-half' },
    { key: 'CONFIRMED', label: 'Подтвержден', icon: 'fa-check' },
    { key: 'PREPARING', label: 'Готовится', icon: 'fa-utensils' },
    { key: 'READY_FOR_DELIVERY', label: 'Готов к доставке', icon: 'fa-check-circle' },
    { key: 'OUT_FOR_DELIVERY', label: 'В пути', icon: 'fa-shipping-fast' },
    { key: 'DELIVERED', label: 'Доставлен', icon: 'fa-check-double' }
  ];

  // Получаем реальный статус (с учетом маппинга)
  const actualStatus = statusMapping[order.status] || order.status;
  
  // Находим индекс текущего статуса в последовательности
  let currentStatusIndex = statusSequence.indexOf(actualStatus);
  
  // Если статус не найден, пробуем найти его напрямую
  if (currentStatusIndex === -1) {
    currentStatusIndex = statusSequence.findIndex(s => s === order.status);
  }
  
  // Если все еще не найден, устанавливаем индекс по умолчанию
  if (currentStatusIndex === -1) {
    console.warn(`OrderTracker: Unknown status "${order.status}", showing as pending`);
    currentStatusIndex = 0; // Показываем как PENDING
  }
  
  console.log(`OrderTracker: Order ${order.id} status: ${order.status}, mapped: ${actualStatus}, index: ${currentStatusIndex}`);

  return (
    <Card className="order-tracker">
      <Card.Body>
        <h5 className="mb-4">Статус заказа #{order.id}</h5>
        <div className="tracker-steps">
          {statuses.map((status, index) => {
            const isCompleted = currentStatusIndex > index;
            const isActive = currentStatusIndex === index;
            const isPending = currentStatusIndex < index;

            return (
              <div
                key={status.key}
                className={`tracker-step ${isCompleted ? 'completed' : ''} ${isActive ? 'active' : ''} ${isPending ? 'pending' : ''}`}
              >
                <div className="step-icon">
                  <i className={`fas ${status.icon} ${isCompleted || isActive ? 'text-primary' : 'text-muted'}`}></i>
                </div>
                <div className="step-content">
                  <div className="step-label">{status.label}</div>
                  {isActive && (
                    <div className="step-time">
                      {order.updatedAt 
                        ? new Date(order.updatedAt).toLocaleString('ru-RU')
                        : order.createdAt 
                        ? new Date(order.createdAt).toLocaleString('ru-RU')
                        : ''}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {(order.status === 'IN_DELIVERY' || order.status === 'OUT_FOR_DELIVERY') && (
          <div className="mt-4 p-3 bg-light rounded">
            <h6><i className="fas fa-route me-2"></i>Курьер в пути</h6>
            <p className="mb-0">Ваш заказ доставляется. Ожидаемое время: {order.estimatedDeliveryTime || '30 минут'}</p>
          </div>
        )}
      </Card.Body>
    </Card>
  );
};

export default OrderTracker;
