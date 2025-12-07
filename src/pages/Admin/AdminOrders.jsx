import React, { useState, useEffect } from 'react';
import { Card, Table, Badge, Button, Spinner, InputGroup, Form } from 'react-bootstrap';
import { orderService } from '../../services/orders';
import { toast } from 'react-toastify';

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    loadOrders();
    // Обновляем каждые 30 секунд
    const interval = setInterval(loadOrders, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    filterOrders();
  }, [orders, searchTerm, statusFilter]);

  const loadOrders = async () => {
    try {
      const data = await orderService.getAll();
      // Сортируем по дате создания (новые сверху)
      const sorted = data.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0);
        const dateB = new Date(b.createdAt || 0);
        return dateB - dateA;
      });
      setOrders(sorted);
    } catch (error) {
      console.error('Error loading orders:', error);
      toast.error('Ошибка загрузки заказов');
    } finally {
      setLoading(false);
    }
  };

  const filterOrders = () => {
    let filtered = [...orders];

    // Фильтр по статусу
    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(order => order.status === statusFilter);
    }

    // Поиск по ID заказа, адресу или ID пользователя
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(order =>
        order.id?.toString().includes(term) ||
        order.customerId?.toString().includes(term) ||
        order.deliveryAddress?.toLowerCase().includes(term)
      );
    }

    setFilteredOrders(filtered);
  };

  const getStatusBadge = (status) => {
    const badges = {
      PENDING: { variant: 'warning', text: 'В обработке' },
      CONFIRMED: { variant: 'info', text: 'Подтвержден' },
      PREPARING: { variant: 'info', text: 'Готовится' },
      READY_FOR_DELIVERY: { variant: 'primary', text: 'Готов к доставке' },
      OUT_FOR_DELIVERY: { variant: 'success', text: 'В пути' },
      DELIVERED: { variant: 'success', text: 'Доставлен' },
      CANCELLED: { variant: 'danger', text: 'Отменен' },
      // Для совместимости со старыми данными
      READY: { variant: 'primary', text: 'Готов к доставке' },
      IN_DELIVERY: { variant: 'success', text: 'В пути' }
    };
    const badge = badges[status] || { variant: 'secondary', text: status };
    return <Badge bg={badge.variant}>{badge.text}</Badge>;
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      // Передаем manual=true, чтобы отключить автоматическое обновление статуса
      await orderService.updateStatus(orderId, newStatus, true);
      toast.success('Статус заказа обновлен');
      loadOrders();
    } catch (error) {
      console.error('Error updating order status:', error);
      toast.error('Ошибка обновления статуса заказа');
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3">Загрузка заказов...</p>
      </div>
    );
  }

  // Статистика по статусам
  const statusStats = {
    PENDING: orders.filter(o => o.status === 'PENDING').length,
    CONFIRMED: orders.filter(o => o.status === 'CONFIRMED').length,
    PREPARING: orders.filter(o => o.status === 'PREPARING').length,
    READY_FOR_DELIVERY: orders.filter(o => o.status === 'READY_FOR_DELIVERY' || o.status === 'READY').length,
    OUT_FOR_DELIVERY: orders.filter(o => o.status === 'OUT_FOR_DELIVERY' || o.status === 'IN_DELIVERY').length,
    DELIVERED: orders.filter(o => o.status === 'DELIVERED').length,
    CANCELLED: orders.filter(o => o.status === 'CANCELLED').length,
  };

  const totalAmount = orders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);

  return (
    <>
      {/* Статистика */}
      <div className="row mb-4">
        <div className="col-md-3">
          <Card className="text-center">
            <Card.Body>
              <h6 className="text-muted">Всего заказов</h6>
              <h3>{orders.length}</h3>
            </Card.Body>
          </Card>
        </div>
        <div className="col-md-3">
          <Card className="text-center">
            <Card.Body>
              <h6 className="text-muted">Общая сумма</h6>
              <h3>{totalAmount.toFixed(2)} ₽</h3>
            </Card.Body>
          </Card>
        </div>
        <div className="col-md-3">
          <Card className="text-center">
            <Card.Body>
              <h6 className="text-muted">В обработке</h6>
              <h3 className="text-warning">{statusStats.PENDING}</h3>
            </Card.Body>
          </Card>
        </div>
        <div className="col-md-3">
          <Card className="text-center">
            <Card.Body>
              <h6 className="text-muted">Доставлено</h6>
              <h3 className="text-success">{statusStats.DELIVERED}</h3>
            </Card.Body>
          </Card>
        </div>
      </div>

      <Card>
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">
              <i className="fas fa-shopping-bag me-2"></i>
              Управление заказами
            </h5>
            <Badge bg="secondary">Всего: {orders.length}</Badge>
          </div>
        </Card.Header>
        <Card.Body>
          {/* Фильтры и поиск */}
          <div className="row mb-4">
            <div className="col-md-6">
              <InputGroup>
                <InputGroup.Text>
                  <i className="fas fa-search"></i>
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Поиск по ID заказа, клиенту или адресу..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </InputGroup>
            </div>
            <div className="col-md-6">
              <Form.Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">Все статусы</option>
                <option value="PENDING">В обработке</option>
                <option value="CONFIRMED">Подтвержден</option>
                <option value="PREPARING">Готовится</option>
                <option value="READY_FOR_DELIVERY">Готов к доставке</option>
                <option value="OUT_FOR_DELIVERY">В пути</option>
                <option value="DELIVERED">Доставлен</option>
                <option value="CANCELLED">Отменен</option>
              </Form.Select>
            </div>
          </div>

          {/* Таблица заказов */}
          <div className="table-responsive">
            <Table striped bordered hover>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Клиент ID</th>
                  <th>Ресторан ID</th>
                  <th>Статус</th>
                  <th>Адрес доставки</th>
                  <th>Сумма</th>
                  <th>Дата создания</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center text-muted py-4">
                      <i className="fas fa-inbox fa-3x mb-3 d-block"></i>
                      Заказы не найдены
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => (
                    <tr key={order.id}>
                      <td>{order.id}</td>
                      <td>{order.customerId}</td>
                      <td>{order.restaurantId}</td>
                      <td>{getStatusBadge(order.status)}</td>
                      <td>{order.deliveryAddress || '-'}</td>
                      <td className="fw-bold">{order.totalAmount?.toFixed(2)} ₽</td>
                      <td>
                        {order.createdAt
                          ? new Date(order.createdAt).toLocaleString('ru-RU', {
                              year: 'numeric',
                              month: '2-digit',
                              day: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          : '-'}
                      </td>
                      <td>
                        <Form.Select
                          size="sm"
                          value={order.status}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                        >
                          <option value="PENDING">В обработке</option>
                          <option value="CONFIRMED">Подтвержден</option>
                          <option value="PREPARING">Готовится</option>
                          <option value="READY_FOR_DELIVERY">Готов к доставке</option>
                          <option value="OUT_FOR_DELIVERY">В пути</option>
                          <option value="DELIVERED">Доставлен</option>
                          <option value="CANCELLED">Отменен</option>
                        </Form.Select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>
    </>
  );
};

export default AdminOrders;

