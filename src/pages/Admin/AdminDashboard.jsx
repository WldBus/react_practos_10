import React, { useState } from 'react';
import { Container, Tabs, Tab } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import AdminUsers from './AdminUsers';
import AdminOrders from './AdminOrders';
import './Admin.css';

const AdminDashboard = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('users');

  // Проверка доступа только для админов
  React.useEffect(() => {
    if (!isAuthenticated || !user) {
      navigate('/auth/login');
      return;
    }
    if (user.role !== 'ADMIN') {
      navigate('/');
      return;
    }
  }, [isAuthenticated, user, navigate]);

  if (!isAuthenticated || !user || user.role !== 'ADMIN') {
    return null;
  }

  return (
    <Container className="page-container">
      <div className="admin-header mb-4">
        <h1 className="mb-0">
          <i className="fas fa-cog me-2"></i>
          Панель администратора
        </h1>
        <p className="text-muted">Управление пользователями и заказами</p>
      </div>

      <Tabs
        activeKey={activeTab}
        onSelect={(k) => setActiveTab(k)}
        className="admin-tabs mb-4"
      >
        <Tab eventKey="users" title={
          <>
            <i className="fas fa-users me-2"></i>
            Пользователи
          </>
        }>
          <AdminUsers />
        </Tab>
        <Tab eventKey="orders" title={
          <>
            <i className="fas fa-shopping-bag me-2"></i>
            Заказы
          </>
        }>
          <AdminOrders />
        </Tab>
      </Tabs>
    </Container>
  );
};

export default AdminDashboard;







