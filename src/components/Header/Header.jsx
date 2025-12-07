import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar, Nav, Container, Badge, Dropdown } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import NotificationDropdown from '../NotificationDropdown/NotificationDropdown';
import './Header.css';

const Header = ({ cartItemCount = 0 }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <Navbar bg="light" expand="lg" className="fixed-top shadow-sm">
      <Container>
        <Navbar.Brand as={Link} to="/" className="fw-bold text-primary">
          <i className="fas fa-shipping-fast me-2"></i>
          FastFeet
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto">
            <Nav.Link as={Link} to="/">Главная</Nav.Link>
            <Nav.Link as={Link} to="/restaurants">Рестораны</Nav.Link>
            {user && (
              <>
                <Nav.Link as={Link} to="/orders/history">Мои заказы</Nav.Link>
                {user.role === 'COURIER' && (
                  <Nav.Link as={Link} to="/delivery/courier">Доставка</Nav.Link>
                )}
                {user.role === 'ADMIN' && (
                  <Nav.Link as={Link} to="/admin">
                    <i className="fas fa-cog me-1"></i>
                    Админ-панель
                  </Nav.Link>
                )}
              </>
            )}
          </Nav>
          <Nav>
            {!user ? (
              <>
                <Nav.Link as={Link} to="/auth/login" className="me-2">
                  Войти
                </Nav.Link>
                <Nav.Link as={Link} to="/auth/register" className="btn btn-primary text-white rounded-pill px-4">
                  Регистрация
                </Nav.Link>
              </>
            ) : (
              <>
                <Nav.Link as={Link} to="/orders/cart" className="position-relative me-3">
                  <i className="fas fa-shopping-cart fs-4"></i>
                  {cartItemCount > 0 && (
                    <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle">
                      {cartItemCount}
                    </Badge>
                  )}
                </Nav.Link>
                <div className="me-3 d-flex align-items-center">
                  <NotificationDropdown />
                </div>
                <Dropdown>
                  <Dropdown.Toggle variant="link" className="text-decoration-none text-dark">
                    <i className="fas fa-user-circle fs-4"></i>
                    <span className="ms-2">{user.email}</span>
                  </Dropdown.Toggle>
                  <Dropdown.Menu>
                    <Dropdown.Item as={Link} to="/profile">
                      <i className="fas fa-user me-2"></i>Профиль
                    </Dropdown.Item>
                    {user.role === 'ADMIN' && (
                      <Dropdown.Item as={Link} to="/admin">
                        <i className="fas fa-cog me-2"></i>Админ-панель
                      </Dropdown.Item>
                    )}
                    <Dropdown.Item onClick={handleLogout}>
                      <i className="fas fa-sign-out-alt me-2"></i>Выйти
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown>
              </>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default Header;
