import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import './Footer.css';

const Footer = () => {
  return (
    <footer className="footer bg-dark text-light mt-5">
      <Container>
        <Row className="py-5">
          <Col md={4}>
            <h5>
              <i className="fas fa-shipping-fast me-2"></i>
              FastFeet
            </h5>
            <p>Доставка еды за 30 минут. Быстро, качественно, надежно!</p>
            <div className="social-links">
              <a href="#" className="me-3" title="Telegram"><i className="fab fa-telegram"></i></a>
              <a href="#" className="me-3" title="YouTube"><i className="fab fa-youtube"></i></a>
              <a href="#" className="me-3 rutube-icon" title="Rutube">RT</a>
              <a href="#" title="VK"><i className="fab fa-vk"></i></a>
            </div>
          </Col>
          <Col md={2}>
            <h6>Навигация</h6>
            <ul className="list-unstyled">
              <li><Link to="/">Главная</Link></li>
              <li><Link to="/restaurants">Рестораны</Link></li>
              <li><Link to="/orders/history">Заказы</Link></li>
            </ul>
          </Col>
          <Col md={2}>
            <h6>Пользователь</h6>
            <ul className="list-unstyled">
              <li><Link to="/auth/register">Регистрация</Link></li>
              <li><Link to="/auth/login">Войти</Link></li>
              <li><Link to="/profile">Профиль</Link></li>
            </ul>
          </Col>
          <Col md={4}>
            <h6>Контакты</h6>
            <ul className="list-unstyled">
              <li><i className="fas fa-phone me-2"></i>+7 (999) 123-45-67</li>
              <li><i className="fas fa-envelope me-2"></i>info@fastfeet.ru</li>
              <li><i className="fas fa-map-marker-alt me-2"></i>Москва, ул. Ленина, 1</li>
            </ul>
          </Col>
        </Row>
        <Row>
          <Col className="text-center py-3 border-top">
            <p className="mb-0">&copy; 2025 FastFeet. Все права защищены.</p>
          </Col>
        </Row>
      </Container>
    </footer>
  );
};

export default Footer;



