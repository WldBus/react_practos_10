import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Form, InputGroup } from 'react-bootstrap';
import { restaurantService } from '../../services/restaurants';
import { ratingService } from '../../services/rating';
import { authService } from '../../services/auth';
import RestaurantCard from '../../components/RestaurantCard/RestaurantCard';
import { toast } from 'react-toastify';
import './Restaurants.css';

const RestaurantList = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [filteredRestaurants, setFilteredRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [restaurantRatings, setRestaurantRatings] = useState({});
  const [restaurantReviews, setRestaurantReviews] = useState({});
  const [filters, setFilters] = useState({
    cuisine: '',
    minRating: 0,
    maxDeliveryTime: 60
  });

  useEffect(() => {
    loadRestaurants();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [restaurants, searchTerm, filters]);

  const loadRestaurants = async () => {
    try {
      setLoading(true);
      const data = await restaurantService.getAll();
      setRestaurants(data);
      setFilteredRestaurants(data);
      
      // Загружаем рейтинги и первые положительные отзывы для всех ресторанов
      const ratingsMap = {};
      const reviewsMap = {};
      
      // Загружаем данные параллельно для всех ресторанов
      const ratingPromises = data.map(async (restaurant) => {
        try {
          // Загружаем средний рейтинг
          let avgRating = null;
          try {
            avgRating = await ratingService.getAverageRatingByRestaurantId(restaurant.id);
            if (avgRating && avgRating > 0) {
              ratingsMap[restaurant.id] = avgRating;
            }
          } catch (ratingError) {
            // Игнорируем ошибки загрузки рейтингов - сервис может быть недоступен
          }
          
          // Загружаем все рейтинги для ресторана
          let allRatings = [];
          try {
            allRatings = await ratingService.getByRestaurantId(restaurant.id);
          } catch (ratingsError) {
            // Игнорируем ошибки загрузки рейтингов - сервис может быть недоступен
          }
          
          // Находим первый положительный отзыв (рейтинг >= 4, статус APPROVED, с комментарием)
          if (Array.isArray(allRatings) && allRatings.length > 0) {
            const positiveReview = allRatings.find(rating => 
              rating && 
              rating.rating >= 4 && 
              rating.status === 'APPROVED' && 
              rating.comment && 
              rating.comment.trim().length > 0
            );
            
            if (positiveReview) {
              // Обогащаем отзыв информацией о пользователе
              try {
                if (positiveReview.userId) {
                  const userInfo = await authService.getUserById(positiveReview.userId);
                  if (userInfo) {
                    positiveReview.userName = `${userInfo.firstName || ''} ${userInfo.lastName || ''}`.trim() || 'Анонимный пользователь';
                  } else {
                    positiveReview.userName = 'Анонимный пользователь';
                  }
                } else {
                  positiveReview.userName = 'Анонимный пользователь';
                }
              } catch (userError) {
                // Игнорируем ошибки загрузки информации о пользователе
                positiveReview.userName = 'Анонимный пользователь';
              }
              reviewsMap[restaurant.id] = positiveReview;
            }
          }
        } catch (error) {
          // Игнорируем ошибки загрузки рейтингов и отзывов - сервис может быть недоступен
        }
      });
      
      // Ждем загрузки всех данных
      await Promise.allSettled(ratingPromises);
      setRestaurantRatings(ratingsMap);
      setRestaurantReviews(reviewsMap);
    } catch (error) {
      console.error('Error loading restaurants:', error);
      if (error.response?.status === 503) {
        toast.error('Сервис ресторанов недоступен. Убедитесь, что restaurant-service запущен и зарегистрирован в Eureka.');
      } else if (error.response?.status === 404) {
        toast.error('Сервис не найден. Проверьте, что API Gateway и restaurant-service запущены.');
      } else if (error.code === 'ERR_NETWORK' || error.message?.includes('Network')) {
        toast.error('Ошибка сети. Проверьте, что backend сервисы запущены.');
      } else {
        toast.error(error.response?.data?.message || 'Ошибка загрузки ресторанов');
      }
      setRestaurants([]);
      setFilteredRestaurants([]);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...restaurants];

    // Поиск по названию
    if (searchTerm) {
      filtered = filtered.filter(r =>
        r.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Фильтр по кухне
    if (filters.cuisine) {
      filtered = filtered.filter(r => r.cuisine === filters.cuisine);
    }

    // Фильтр по рейтингу (используем внешний рейтинг, если есть, иначе внутренний)
    if (filters.minRating > 0) {
      filtered = filtered.filter(r => {
        const rating = restaurantRatings[r.id] !== undefined 
          ? restaurantRatings[r.id] 
          : r.rating;
        return rating >= filters.minRating;
      });
    }

    // Фильтр по времени доставки
    // Применяем фильтр только если значение меньше максимального (60 минут)
    // Если фильтр на максимуме (60), показываем все рестораны
    filtered = filtered.filter(r => {
      // Получаем время доставки, используя значение по умолчанию 30 минут, если не указано
      let deliveryTime = 30; // значение по умолчанию
      
      if (r.deliveryTime != null) {
        if (typeof r.deliveryTime === 'string') {
          deliveryTime = parseInt(r.deliveryTime) || 30;
        } else if (typeof r.deliveryTime === 'number') {
          deliveryTime = r.deliveryTime;
        }
      }
      
      // Ресторан проходит фильтр, если его время доставки меньше или равно выбранному максимуму
      return deliveryTime <= filters.maxDeliveryTime;
    });

    setFilteredRestaurants(filtered);
  };

  const cuisines = [...new Set(restaurants.map(r => r.cuisine).filter(Boolean))];

  if (loading) {
    return (
      <Container className="page-container text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Загрузка...</span>
        </div>
      </Container>
    );
  }

  return (
    <Container className="page-container">
      <h1 className="mb-4">Рестораны</h1>

      <Row className="mb-4">
        <Col md={8}>
          <InputGroup>
            <InputGroup.Text><i className="fas fa-search"></i></InputGroup.Text>
            <Form.Control
              type="text"
              placeholder="Поиск ресторана..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </InputGroup>
        </Col>
        <Col md={4}>
          <Form.Select
            value={filters.cuisine}
            onChange={(e) => setFilters({ ...filters, cuisine: e.target.value })}
          >
            <option value="">Все кухни</option>
            {cuisines.map(cuisine => (
              <option key={cuisine} value={cuisine}>{cuisine}</option>
            ))}
          </Form.Select>
        </Col>
      </Row>

      <Row className="mb-3">
        <Col md={6}>
          <Form.Label>Минимальный рейтинг: {filters.minRating.toFixed(1)}</Form.Label>
          <Form.Range
            min="0"
            max="5"
            step="0.1"
            value={filters.minRating}
            onChange={(e) => setFilters({ ...filters, minRating: parseFloat(e.target.value) })}
          />
        </Col>
        <Col md={6}>
          <Form.Label>Максимальное время доставки: {filters.maxDeliveryTime} мин</Form.Label>
          <Form.Range
            min="10"
            max="60"
            step="5"
            value={filters.maxDeliveryTime}
            onChange={(e) => setFilters({ ...filters, maxDeliveryTime: parseInt(e.target.value) })}
          />
        </Col>
      </Row>

      <Row>
        {filteredRestaurants.length > 0 ? (
          filteredRestaurants.map(restaurant => (
            <Col md={4} key={restaurant.id}>
              <RestaurantCard 
                restaurant={restaurant}
                externalRating={restaurantRatings[restaurant.id]}
                review={restaurantReviews[restaurant.id]}
              />
            </Col>
          ))
        ) : (
          <Col>
            <div className="text-center py-5">
              <i className="fas fa-utensils fa-3x text-muted mb-3"></i>
              <p className="text-muted">Рестораны не найдены</p>
            </div>
          </Col>
        )}
      </Row>
    </Container>
  );
};

export default RestaurantList;
