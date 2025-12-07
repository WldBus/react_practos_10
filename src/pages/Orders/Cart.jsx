import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Card, Button, Form, Table, Row, Col } from 'react-bootstrap';
import { orderService } from '../../services/orders';
import { authService } from '../../services/auth';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import './Orders.css';

const Cart = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [cart, setCart] = useState([]);
  const [orderData, setOrderData] = useState({
    deliveryAddress: '',
    specialInstructions: ''
  });
  const [loading, setLoading] = useState(false);
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);
  const addressSaveTimeoutRef = useRef(null);

  useEffect(() => {
    // Проверяем авторизацию при загрузке страницы корзины
    if (!isAuthenticated) {
      toast.warning('Для просмотра корзины необходимо войти в систему');
      navigate('/auth/login', { state: { from: '/orders/cart' } });
      return;
    }

    const loadCart = () => {
      const savedCart = localStorage.getItem('cart');
      if (savedCart) {
        try {
          setCart(JSON.parse(savedCart));
        } catch (error) {
          console.error('Ошибка загрузки корзины:', error);
          setCart([]);
        }
      }
    };
    
    // Загружаем адрес пользователя из профиля
    const loadUserAddress = async () => {
      if (!user || !user.id) return;
      
      try {
        setIsLoadingAddress(true);
        const userData = await authService.getUserById(user.id);
        if (userData && userData.address) {
          setOrderData(prev => ({
            ...prev,
            deliveryAddress: userData.address
          }));
        }
      } catch (error) {
        console.warn('Не удалось загрузить адрес пользователя:', error);
      } finally {
        setIsLoadingAddress(false);
      }
    };
    
    loadCart();
    loadUserAddress();
    
    // Слушаем изменения в localStorage от других вкладок/компонентов
    const handleStorageChange = () => {
      loadCart();
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    // Также слушаем кастомное событие для обновления в той же вкладке
    window.addEventListener('cartUpdated', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('cartUpdated', handleStorageChange);
      // Очищаем таймер при размонтировании
      if (addressSaveTimeoutRef.current) {
        clearTimeout(addressSaveTimeoutRef.current);
      }
    };
  }, [isAuthenticated, navigate, user]);

  const updateQuantity = (itemId, newQuantity) => {
    if (newQuantity <= 0) {
      removeItem(itemId);
      return;
    }
    const updatedCart = cart.map(item =>
      item.id === itemId ? { ...item, quantity: newQuantity } : item
    );
    setCart(updatedCart);
    localStorage.setItem('cart', JSON.stringify(updatedCart));
    // Обновляем счетчик корзины в Header
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new Event('cartUpdated'));
  };

  const removeItem = (itemId) => {
    const updatedCart = cart.filter(item => item.id !== itemId);
    setCart(updatedCart);
    localStorage.setItem('cart', JSON.stringify(updatedCart));
    // Обновляем счетчик корзины в Header
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new Event('cartUpdated'));
  };

  const calculateTotal = () => {
    return cart.reduce((total, item) => total + (item.price || 0) * item.quantity, 0);
  };

  const handleOrder = async (e) => {
    e.preventDefault();
    if (!isAuthenticated || !user) {
      toast.error('Необходимо войти в систему');
      navigate('/auth/login');
      return;
    }

    if (cart.length === 0) {
      toast.error('Корзина пуста');
      return;
    }

    if (!orderData.deliveryAddress || orderData.deliveryAddress.trim() === '') {
      toast.error('Пожалуйста, укажите адрес доставки');
      return;
    }

    setLoading(true);
    try {
      // Проверяем, что все товары из одного ресторана
      const restaurantIds = [...new Set(cart.map(item => item.restaurantId).filter(id => id != null))];
      if (restaurantIds.length > 1) {
        toast.error('Все товары в корзине должны быть из одного ресторана');
        return;
      }
      
      if (!restaurantIds[0]) {
        toast.error('Не удалось определить ресторан для заказа');
        return;
      }

      const order = {
        customerId: user.id,
        restaurantId: restaurantIds[0],
        items: cart.map(item => {
          if (!item.id) {
            throw new Error('У товара отсутствует ID');
          }
          if (!item.quantity || item.quantity <= 0) {
            throw new Error(`Неверное количество для товара: ${item.name}`);
          }
          if (item.price == null) {
            throw new Error(`Не указана цена для товара: ${item.name}`);
          }
          
          return {
            menuItemId: item.id,
            menuItemName: item.name || 'Блюдо',
            quantity: item.quantity,
            price: item.price
          };
        }),
        deliveryAddress: orderData.deliveryAddress.trim(),
        specialInstructions: orderData.specialInstructions?.trim() || '',
        totalAmount: calculateTotal()
      };

      await orderService.create(order);
      // Очищаем корзину после успешного создания заказа
      setCart([]);
      localStorage.removeItem('cart');
      // Обновляем счетчик корзины в Header
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('cartUpdated'));
      toast.success('Заказ успешно оформлен!');
      navigate('/orders/history');
    } catch (error) {
      console.error('Order creation error:', error);
      
      let errorMessage = 'Ошибка оформления заказа';
      
      if (error.response?.status === 503) {
        errorMessage = 'Сервис заказов недоступен. Убедитесь, что order-service запущен и зарегистрирован в Eureka.';
      } else if (error.response?.status === 404) {
        errorMessage = 'Сервис не найден. Проверьте, что API Gateway и order-service запущены.';
      } else if (error.response?.status === 400) {
        errorMessage = error.response?.data?.message || 'Неверные данные заказа. Проверьте все поля.';
      } else if (error.response?.status === 500) {
        errorMessage = error.response?.data?.message || 'Внутренняя ошибка сервера. Проверьте логи order-service.';
      } else if (error.code === 'ERR_NETWORK' || error.message?.includes('Network')) {
        errorMessage = 'Ошибка сети. Проверьте, что backend сервисы запущены.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage);
      
      // Логируем детали ошибки для отладки
      if (error.response?.data) {
        console.error('Error details:', error.response.data);
      }
      if (error.response) {
        console.error('Response status:', error.response.status);
        console.error('Response headers:', error.response.headers);
      }
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) {
    return (
      <Container className="page-container text-center">
        <i className="fas fa-shopping-cart fa-5x text-muted mb-4"></i>
        <h3>Корзина пуста</h3>
        <p className="text-muted mb-4">Добавьте блюда из ресторанов</p>
        <Button variant="primary" onClick={() => navigate('/restaurants')}>
          Посмотреть рестораны
        </Button>
      </Container>
    );
  }

  return (
    <Container className="page-container">
      <h2 className="mb-4">Корзина</h2>
      <Row>
        <Col md={8}>
          <Card>
            <Card.Body>
              <Table responsive>
                <thead>
                  <tr>
                    <th>Блюдо</th>
                    <th>Цена</th>
                    <th>Количество</th>
                    <th>Итого</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map(item => (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td>{item.price?.toFixed(2)} ₽</td>
                      <td>
                        <div className="d-flex align-items-center">
                          <Button
                            size="sm"
                            variant="outline-primary"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          >
                            -
                          </Button>
                          <span className="mx-3">{item.quantity}</span>
                          <Button
                            size="sm"
                            variant="outline-primary"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          >
                            +
                          </Button>
                        </div>
                      </td>
                      <td>{(item.price * item.quantity).toFixed(2)} ₽</td>
                      <td>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => removeItem(item.id)}
                        >
                          <i className="fas fa-trash"></i>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card>
            <Card.Body>
              <h5>Оформить заказ</h5>
              <Form onSubmit={handleOrder}>
                <Form.Group className="mb-3">
                  <Form.Label>
                    Адрес доставки
                    {isLoadingAddress && (
                      <span className="ms-2 text-muted">
                        <i className="fas fa-spinner fa-spin"></i> Загрузка...
                      </span>
                    )}
                  </Form.Label>
                  <Form.Control
                    type="text"
                    value={orderData.deliveryAddress}
                    onChange={(e) => {
                      const newAddress = e.target.value;
                      setOrderData({ ...orderData, deliveryAddress: newAddress });
                      
                      // Автоматически сохраняем адрес в профиле с задержкой (debounce)
                      if (user && user.id) {
                        // Очищаем предыдущий таймер
                        if (addressSaveTimeoutRef.current) {
                          clearTimeout(addressSaveTimeoutRef.current);
                        }
                        
                        // Устанавливаем новый таймер на сохранение через 1.5 секунды после последнего изменения
                        addressSaveTimeoutRef.current = setTimeout(async () => {
                          try {
                            await authService.updateAddress(user.id, newAddress.trim() || null);
                            console.log('Адрес сохранен в профиле');
                          } catch (error) {
                            console.warn('Не удалось сохранить адрес в профиле:', error);
                          }
                        }, 1500);
                      }
                    }}
                    placeholder="Введите адрес"
                    required
                  />
                  {orderData.deliveryAddress && (
                    <Form.Text className="text-muted">
                      Адрес автоматически сохраняется в вашем профиле
                    </Form.Text>
                  )}
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Особые пожелания</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    value={orderData.specialInstructions}
                    onChange={(e) => setOrderData({ ...orderData, specialInstructions: e.target.value })}
                    placeholder="Дополнительные инструкции..."
                  />
                </Form.Group>
                <div className="d-grid gap-2">
                  <div className="d-flex justify-content-between mb-3">
                    <strong>Итого:</strong>
                    <strong className="text-primary fs-4">{calculateTotal().toFixed(2)} ₽</strong>
                  </div>
                  <Button type="submit" variant="primary" size="lg" disabled={loading}>
                    {loading ? 'Оформление...' : 'Оформить заказ'}
                  </Button>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Cart;
