import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Container, Card, Form, Button, Row, Col } from 'react-bootstrap';
import { authService } from '../../services/auth';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import './Auth.css';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      toast.error('Заполните все поля');
      return;
    }

    setLoading(true);
    try {
      const response = await authService.login(formData.email, formData.password, formData.rememberMe);
      if (response && response.token) {
        // Обновляем глобальное состояние аутентификации
        login(response);
        toast.success(`Добро пожаловать, ${response.firstName || response.email}!`);
        
        // Перенаправляем на страницу, откуда пришел пользователь, или на главную
        const from = location.state?.from || '/';
        navigate(from, { replace: true });
      } else {
        toast.error('Ошибка при входе. Попробуйте снова.');
      }
    } catch (error) {
      const errorMessage = error.message || error.response?.data?.message || 'Неверный email или пароль';
      toast.error(errorMessage);
      console.error('Login error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="page-container">
      <Row className="justify-content-center">
        <Col md={5}>
          <Card className="auth-card">
            <Card.Body className="p-5">
              <h2 className="text-center mb-4">Войти в систему</h2>
              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="example@mail.com"
                    required
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Пароль</Form.Label>
                  <Form.Control
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Введите пароль"
                    required
                  />
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Check
                    type="checkbox"
                    name="rememberMe"
                    checked={formData.rememberMe}
                    onChange={handleChange}
                    label="Запомнить меня"
                  />
                  <div className="text-end mt-2">
                    <Link to="/auth/forgot-password" className="text-muted small">
                      Забыли пароль?
                    </Link>
                  </div>
                </Form.Group>

                <Button
                  variant="primary"
                  type="submit"
                  className="w-100 mb-3"
                  disabled={loading}
                >
                  {loading ? 'Вход...' : 'Войти в систему'}
                </Button>

                <div className="text-center">
                  <span className="text-muted">Нет аккаунта? </span>
                  <Link to="/auth/register">Зарегистрироваться</Link>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Login;
