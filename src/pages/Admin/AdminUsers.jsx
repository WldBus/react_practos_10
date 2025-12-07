import React, { useState, useEffect } from 'react';
import { Card, Table, Badge, Button, Spinner, InputGroup, Form } from 'react-bootstrap';
import { userService } from '../../services/users';
import { toast } from 'react-toastify';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [users, searchTerm, roleFilter]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await userService.getAll();
      setUsers(data);
    } catch (error) {
      console.error('Error loading users:', error);
      toast.error('Ошибка загрузки пользователей');
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = [...users];

    // Фильтр по роли
    if (roleFilter !== 'ALL') {
      filtered = filtered.filter(user => user.role === roleFilter);
    }

    // Поиск по имени, email или телефону
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(user =>
        user.email?.toLowerCase().includes(term) ||
        user.firstName?.toLowerCase().includes(term) ||
        user.lastName?.toLowerCase().includes(term) ||
        user.phone?.toLowerCase().includes(term)
      );
    }

    setFilteredUsers(filtered);
  };

  const getRoleBadge = (role) => {
    const badges = {
      ADMIN: { variant: 'danger', text: 'Администратор' },
      COURIER: { variant: 'info', text: 'Курьер' },
      CUSTOMER: { variant: 'primary', text: 'Клиент' }
    };
    const badge = badges[role] || { variant: 'secondary', text: role };
    return <Badge bg={badge.variant}>{badge.text}</Badge>;
  };

  const getStatusBadge = (active) => {
    return active ? (
      <Badge bg="success">Активен</Badge>
    ) : (
      <Badge bg="danger">Заблокирован</Badge>
    );
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3">Загрузка пользователей...</p>
      </div>
    );
  }

  return (
    <Card>
      <Card.Header>
        <div className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0">
            <i className="fas fa-users me-2"></i>
            Управление пользователями
          </h5>
          <Badge bg="secondary">Всего: {users.length}</Badge>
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
                placeholder="Поиск по имени, email или телефону..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </InputGroup>
          </div>
          <div className="col-md-6">
            <Form.Select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="ALL">Все роли</option>
              <option value="ADMIN">Администратор</option>
              <option value="COURIER">Курьер</option>
              <option value="CUSTOMER">Клиент</option>
            </Form.Select>
          </div>
        </div>

        {/* Таблица пользователей */}
        <div className="table-responsive">
          <Table striped bordered hover>
            <thead>
              <tr>
                <th>ID</th>
                <th>Имя</th>
                <th>Email</th>
                <th>Телефон</th>
                <th>Роль</th>
                <th>Статус</th>
                <th>Дата регистрации</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center text-muted py-4">
                    <i className="fas fa-inbox fa-3x mb-3 d-block"></i>
                    Пользователи не найдены
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>{user.id}</td>
                    <td>
                      {user.firstName} {user.lastName}
                    </td>
                    <td>{user.email}</td>
                    <td>{user.phone || '-'}</td>
                    <td>{getRoleBadge(user.role)}</td>
                    <td>{getStatusBadge(user.active)}</td>
                    <td>
                      {user.createdAt
                        ? new Date(user.createdAt).toLocaleString('ru-RU', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </div>
      </Card.Body>
    </Card>
  );
};

export default AdminUsers;







