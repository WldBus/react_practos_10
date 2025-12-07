import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Container, Row, Col, Card } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import './Home.css';

const Home = () => {
  const { isAuthenticated } = useAuth();
  const [hasCartItems, setHasCartItems] = useState(false);

  useEffect(() => {
    // Проверяем, есть ли товары в корзине
    const checkCart = () => {
      const savedCart = localStorage.getItem('cart');
      if (savedCart) {
        try {
          const cart = JSON.parse(savedCart);
          setHasCartItems(cart.length > 0);
        } catch (error) {
          setHasCartItems(false);
        }
      } else {
        setHasCartItems(false);
      }
    };

    checkCart();
    
    // Слушаем изменения корзины
    const handleStorageChange = () => {
      checkCart();
    };
    
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('cartUpdated', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('cartUpdated', handleStorageChange);
    };
  }, []);

  const features = [
    {
      icon: 'fa-bolt',
      title: 'Быстрая доставка',
      description: 'Доставляем заказы за 30 минут в любую точку города'
    },
    {
      icon: 'fa-award',
      title: 'Качество',
      description: 'Только свежие продукты и проверенные рестораны'
    },
    {
      icon: 'fa-shield-alt',
      title: 'Надежность',
      description: 'Гарантия свежести и безопасности вашего заказа'
    }
  ];

  // Определяем, куда ведет кнопка "Сделать заказ"
  const getOrderButtonLink = () => {
    if (isAuthenticated) {
      // Если авторизован и есть товары в корзине - ведем в корзину
      if (hasCartItems) {
        return '/orders/cart';
      }
      // Если авторизован, но корзина пуста - ведем к ресторанам
      return '/restaurants';
    }
    // Если не авторизован - ведем на регистрацию
    return '/auth/register';
  };

  const getOrderButtonText = () => {
    if (isAuthenticated && hasCartItems) {
      return 'Оформить заказ';
    }
    if (isAuthenticated) {
      return 'Выбрать ресторан';
    }
    return 'Сделать заказ';
  };

  return (
    <div>
      <section className="hero-section">
        <Container>
          <h1>FastFeet</h1>
          <p>Доставка еды за 30 минут</p>
          <div className="hero-buttons">
            <Link to="/restaurants" className="btn btn-light btn-lg me-3 px-5">
              Посмотреть рестораны
            </Link>
            <Link to={getOrderButtonLink()} className="btn btn-outline-light btn-lg px-5">
              {getOrderButtonText()}
            </Link>
          </div>
        </Container>
      </section>

      <Container className="my-5">
        <Row className="mb-5">
          <Col md={12} className="text-center">
            <h2 className="mb-4">Почему выбирают нас?</h2>
          </Col>
        </Row>
        <Row>
          {features.map((feature, index) => (
            <Col md={4} key={index}>
              <Card className="feature-card">
                <i className={`fas ${feature.icon}`}></i>
                <h4>{feature.title}</h4>
                <p>{feature.description}</p>
              </Card>
            </Col>
          ))}
        </Row>
      </Container>

      <section className="cta-section py-5">
        <Container className="text-center">
          <h2 className="mb-4">Готовы заказать?</h2>
          <p className="lead mb-4">Выберите ресторан и оформите заказ прямо сейчас</p>
          <Link to="/restaurants" className="btn btn-primary btn-lg px-5">
            Выбрать ресторан
          </Link>
        </Container>
      </section>
    </div>
  );
};

export default Home;

