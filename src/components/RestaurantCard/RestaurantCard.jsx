import React, { useState } from 'react';
import { Card, Badge } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import './RestaurantCard.css';

const RestaurantCard = ({ restaurant, externalRating = null, review = null }) => {
  const [imgError, setImgError] = useState(false);
  const [imgSrc, setImgSrc] = useState(() => {
    if (restaurant?.image?.trim()) {
      return restaurant.image.trim();
    }
    // Используем реальный путь к папке
    const totalImages = 3; // Количество доступных изображений
    const idx = restaurant?.id ? ((restaurant.id - 1) % totalImages) + 1 : 1;
    return `/images/restaraunts/restaraunt-${idx}.jpg`;
  });

  const handleImageError = (e) => {
    if (!imgError && e.target.src !== '/images/restaraunts/default.jpg') {
      // Первая ошибка - пробуем default.jpg
      setImgError(true);
      setImgSrc('/images/restaraunts/default.jpg');
    } else {
      // Если и default.jpg не загрузился - используем data URI placeholder
      e.target.style.display = 'none';
      const placeholder = e.target.parentElement.querySelector('.img-placeholder');
      if (placeholder) placeholder.style.display = 'flex';
    }
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < fullStars; i++) {
      stars.push(<i key={i} className="fas fa-star text-warning"></i>);
    }
    if (hasHalfStar) {
      stars.push(<i key="half" className="fas fa-star-half-alt text-warning"></i>);
    }
    for (let i = stars.length; i < 5; i++) {
      stars.push(<i key={i} className="far fa-star text-warning"></i>);
    }
    return stars;
  };

  return (
    <Card className="restaurant-card h-100">
      <div className="restaurant-image" style={{ position: 'relative', minHeight: '200px', backgroundColor: '#f8f9fa' }}>
        <img
          src={imgSrc}
          alt={restaurant.name}
          className="card-img-top"
          onError={handleImageError}
          style={{ display: imgError && imgSrc === '/images/restaraunts/default.jpg' ? 'none' : 'block' }}
        />
        <div 
          className="img-placeholder" 
          style={{ 
            display: 'none',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#e9ecef'
          }}
        >
          <i className="fas fa-utensils fa-3x text-muted"></i>
        </div>
        {(externalRating !== null || restaurant.rating) && (
          <Badge bg="primary" className="rating-badge" style={{ fontSize: '0.9rem', padding: '6px 10px' }}>
            <i className="fas fa-star me-1"></i>
            {(externalRating !== null ? externalRating : restaurant.rating).toFixed(1)}
            {renderStars(externalRating !== null ? externalRating : restaurant.rating)}
          </Badge>
        )}
      </div>
      <Card.Body>
        <div className="d-flex justify-content-between align-items-start mb-2">
          <Card.Title className="mb-0">{restaurant.name}</Card.Title>
          {(externalRating !== null || restaurant.rating) && (
            <div className="text-end">
              <div className="d-flex align-items-center">
                <span className="text-warning me-1">
                  {renderStars(externalRating !== null ? externalRating : restaurant.rating)}
                </span>
                <strong className="text-primary">
                  {(externalRating !== null ? externalRating : restaurant.rating).toFixed(1)}
                </strong>
              </div>
            </div>
          )}
        </div>
        
        <Card.Text className="text-muted">
          <i className="fas fa-utensils me-2"></i>
          {restaurant.cuisine || 'Международная кухня'}
        </Card.Text>
        
        <Card.Text>
          <small className="text-muted">
            <i className="fas fa-clock me-2"></i>
            {restaurant.deliveryTime || '30'} мин
          </small>
        </Card.Text>
        
        {review && review.comment && (
          <div className="mt-3" style={{ 
            fontSize: '0.9rem', 
            borderLeft: '3px solid #28a745',
            paddingLeft: '10px'
          }}>
            <div className="mb-1" style={{ color: '#6c757d', fontSize: '0.85rem' }}>
              <i className="fas fa-user me-1"></i>
              <strong>{review.userName || 'Анонимный пользователь'}</strong>
            </div>
            <Card.Text style={{ 
              color: '#495057',
              fontStyle: 'italic',
              marginBottom: '0',
              maxHeight: '50px',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>
              <i className="fas fa-quote-left me-2 text-success"></i>
              "{review.comment.length > 80 ? review.comment.substring(0, 80) + '...' : review.comment}"
            </Card.Text>
          </div>
        )}
        
        <Link
          to={`/restaurants/${restaurant.id}`}
          className="btn btn-primary w-100 mt-3"
        >
          Смотреть меню
        </Link>
      </Card.Body>
    </Card>
  );
};

export default RestaurantCard;
