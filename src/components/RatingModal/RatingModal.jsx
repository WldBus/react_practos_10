import React, { useState } from 'react';
import { Modal, Button, Form, Row, Col } from 'react-bootstrap';
import { ratingService } from '../../services/rating';
import { toast } from 'react-toastify';
import './RatingModal.css';

const RatingModal = ({ show, onHide, order, restaurantId, onSuccess }) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [hoveredStar, setHoveredStar] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!order || !restaurantId) {
      toast.error('Ошибка: отсутствуют данные о заказе или ресторане');
      return;
    }

    setLoading(true);
    try {
      // Создаем рейтинг для заказа
      await ratingService.create({
        userId: order.customerId,
        orderId: order.id,
        restaurantId: restaurantId,
        type: 'ORDER',
        rating: rating,
        comment: comment || null
      });

      // Также создаем рейтинг для ресторана, если пользователь еще не оценивал этот ресторан
      // (можно добавить проверку, но для простоты создаем всегда)
      if (restaurantId) {
        try {
          await ratingService.create({
            userId: order.customerId,
            orderId: order.id,
            restaurantId: restaurantId,
            type: 'RESTAURANT',
            rating: rating,
            comment: comment || null
          });
        } catch (error) {
          console.warn('Could not create restaurant rating:', error);
          // Не показываем ошибку, если не удалось создать рейтинг ресторана
        }
      }

      toast.success('Спасибо за оценку!');
      setRating(5);
      setComment('');
      onHide();
      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error('Error submitting rating:', error);
      toast.error('Ошибка при отправке оценки: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setRating(5);
      setComment('');
      onHide();
    }
  };

  const renderStars = () => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <button
          key={i}
          type="button"
          className={`star-btn ${i <= (hoveredStar || rating) ? 'active' : ''}`}
          onClick={() => setRating(i)}
          onMouseEnter={() => setHoveredStar(i)}
          onMouseLeave={() => setHoveredStar(null)}
          disabled={loading}
        >
          <i className={`fas ${i <= (hoveredStar || rating) ? 'fa-star' : 'fa-star'}`}></i>
        </button>
      );
    }
    return stars;
  };

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>
          <i className="fas fa-star me-2 text-warning"></i>
          Оцените заказ
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Form.Group className="mb-4">
            <Form.Label className="d-block mb-3">
              <strong>Ваша оценка:</strong>
            </Form.Label>
            <div className="rating-stars d-flex justify-content-center gap-2">
              {renderStars()}
            </div>
            <div className="text-center mt-2">
              <span className="rating-text">
                {rating === 1 && 'Очень плохо'}
                {rating === 2 && 'Плохо'}
                {rating === 3 && 'Нормально'}
                {rating === 4 && 'Хорошо'}
                {rating === 5 && 'Отлично'}
              </span>
            </div>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>
              <strong>Комментарий (необязательно):</strong>
            </Form.Label>
            <Form.Control
              as="textarea"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Расскажите о вашем опыте..."
              disabled={loading}
            />
          </Form.Group>

          {order && (
            <div className="order-info p-3 bg-light rounded">
              <small className="text-muted">
                Заказ #{order.id} от {order.createdAt 
                  ? new Date(order.createdAt).toLocaleDateString('ru-RU')
                  : ''}
              </small>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleClose} disabled={loading}>
            Отмена
          </Button>
          <Button variant="primary" type="submit" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                Отправка...
              </>
            ) : (
              <>
                <i className="fas fa-paper-plane me-2"></i>
                Отправить
              </>
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default RatingModal;








