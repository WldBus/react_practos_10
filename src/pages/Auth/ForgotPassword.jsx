import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { Container, Card, Form, Button, Row, Col, Alert } from 'react-bootstrap';
import { authService } from '../../services/auth';
import { toast } from 'react-toastify';
import './Auth.css';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const [step, setStep] = useState(token ? 'reset' : 'request'); // 'request' или 'reset'
  const [formData, setFormData] = useState({
    email: '',
    token: token || '',
    newPassword: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    if (!formData.email) {
      toast.error('Введите email');
      return;
    }

    setLoading(true);
    try {
      const response = await authService.forgotPassword(formData.email);
      if (response.success) {
        setSubmittedEmail(formData.email);
        // В реальном приложении токен отправляется по email
        // Здесь для упрощения показываем токен в ответе
        if (response.token) {
          toast.success('Токен восстановления отправлен! Проверьте консоль браузера или используйте ссылку ниже.');
          console.log('Reset token:', response.token);
          setStep('reset');
          setFormData({ ...formData, token: response.token });
        } else {
          toast.info('Если email существует, инструкции отправлены на почту');
        }
      } else {
        toast.error(response.message || 'Ошибка при запросе восстановления пароля');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Ошибка при запросе восстановления пароля');
      console.error('Forgot password error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!formData.token || !formData.newPassword || !formData.confirmPassword) {
      toast.error('Заполните все поля');
      return;
    }

    if (formData.newPassword.length < 6) {
      toast.error('Пароль должен содержать минимум 6 символов');
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      toast.error('Пароли не совпадают');
      return;
    }

    setLoading(true);
    try {
      const response = await authService.resetPassword(formData.token, formData.newPassword);
      if (response.success) {
        toast.success('Пароль успешно изменен! Теперь вы можете войти в систему.');
        setTimeout(() => {
          navigate('/auth/login');
        }, 2000);
      } else {
        toast.error(response.message || 'Ошибка при смене пароля');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Ошибка при смене пароля');
      console.error('Reset password error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (step === 'request') {
    return (
      <Container className="page-container">
        <Row className="justify-content-center">
          <Col md={5}>
            <Card className="auth-card">
              <Card.Body className="p-5">
                <h2 className="text-center mb-4">Забыли пароль?</h2>
                <p className="text-center text-muted mb-4">
                  Введите ваш email, и мы отправим вам инструкции для восстановления пароля.
                </p>
                
                <Form onSubmit={handleRequestReset}>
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

                  <Button
                    variant="primary"
                    type="submit"
                    className="w-100 mb-3"
                    disabled={loading}
                  >
                    {loading ? 'Отправка...' : 'Отправить'}
                  </Button>

                  <div className="text-center">
                    <Link to="/auth/login">Вернуться к входу</Link>
                  </div>
                </Form>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    );
  }

  // Шаг сброса пароля
  return (
    <Container className="page-container">
      <Row className="justify-content-center">
        <Col md={5}>
          <Card className="auth-card">
            <Card.Body className="p-5">
              <h2 className="text-center mb-4">Сброс пароля</h2>
              
              {submittedEmail && (
                <Alert variant="info" className="mb-3">
                  Инструкции отправлены на <strong>{submittedEmail}</strong>
                </Alert>
              )}

              <Form onSubmit={handleResetPassword}>
                <Form.Group className="mb-3">
                  <Form.Label>Токен восстановления</Form.Label>
                  <Form.Control
                    type="text"
                    name="token"
                    value={formData.token}
                    onChange={handleChange}
                    placeholder="Введите токен из письма"
                    required
                  />
                  <Form.Text className="text-muted">
                    Токен можно найти в консоли браузера после запроса восстановления пароля
                  </Form.Text>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Новый пароль</Form.Label>
                  <Form.Control
                    type="password"
                    name="newPassword"
                    value={formData.newPassword}
                    onChange={handleChange}
                    placeholder="Минимум 6 символов"
                    required
                    minLength={6}
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Подтвердите пароль</Form.Label>
                  <Form.Control
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Повторите новый пароль"
                    required
                    minLength={6}
                  />
                </Form.Group>

                <Button
                  variant="primary"
                  type="submit"
                  className="w-100 mb-3"
                  disabled={loading}
                >
                  {loading ? 'Смена пароля...' : 'Сменить пароль'}
                </Button>

                <div className="text-center">
                  <Link to="/auth/login">Вернуться к входу</Link>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default ForgotPassword;















