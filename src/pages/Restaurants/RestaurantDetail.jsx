import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Row, Col, Card, Button, Badge, Tabs, Tab } from 'react-bootstrap';
import { restaurantService } from '../../services/restaurants';
import { ratingService } from '../../services/rating';
import { authService } from '../../services/auth';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import './Restaurants.css';

// Компонент для безопасной загрузки изображений ресторана
const SafeRestaurantImage = ({ restaurant }) => {
  const [imgError, setImgError] = useState(false);
  const [imgSrc, setImgSrc] = useState(() => {
    if (restaurant?.image?.trim()) {
      return restaurant.image.trim();
    }
    const totalImages = 3;
    const idx = restaurant.id ? ((restaurant.id - 1) % totalImages) + 1 : 1;
    return `/images/restaraunts/restaraunt-${idx}.jpg`;
  });

  const handleError = (e) => {
    if (!imgError && e.target.src !== '/images/restaraunts/default.jpg') {
      setImgError(true);
      setImgSrc('/images/restaraunts/default.jpg');
    } else {
      e.target.style.display = 'none';
      const placeholder = e.target.nextSibling;
      if (placeholder) placeholder.style.display = 'flex';
    }
  };

  return (
    <>
      <img
        src={imgSrc}
        alt={restaurant.name}
        className="img-fluid rounded"
        onError={handleError}
        style={{ display: imgError && imgSrc === '/images/restaraunts/default.jpg' ? 'none' : 'block' }}
      />
      <div 
        className="img-placeholder"
        style={{
          display: 'none',
          width: '100%',
          height: '300px',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#e9ecef',
          borderRadius: '8px'
        }}
      >
        <i className="fas fa-utensils fa-3x text-muted"></i>
      </div>
    </>
  );
};

// Маппинг названий блюд на имена файлов изображений
const getDishImage = (dishName) => {
  if (!dishName) return '/images/dishes/default-dish.jpg';
  
  const nameMap = {
    'пицца маргарита': 'pizza-margherita.jpg',
    'pizza margherita': 'pizza-margherita.jpg',
    'паста карбонара': 'pasta-carbonara.jpg',
    'pasta carbonara': 'pasta-carbonara.jpg',
    'лазанья': 'lasagna.jpg',
    'lasagna': 'lasagna.jpg',
    'тирамису': 'tiramisu.jpg',
    'tiramisu': 'tiramisu.jpg',
    'ролл филадельфия': 'roll-philadelphia.jpg',
    'roll philadelphia': 'roll-philadelphia.jpg',
    'ролл калифорния': 'roll-california.jpg',
    'roll california': 'roll-california.jpg',
    'суши с лососем': 'sushi-salmon.jpg',
    'sushi salmon': 'sushi-salmon.jpg',
    'мисо-суп': 'miso-soup.jpg',
    'miso soup': 'miso-soup.jpg',
    'мисо суп': 'miso-soup.jpg',
    'чизбургер': 'cheeseburger.jpg',
    'cheeseburger': 'cheeseburger.jpg',
    'бургер с беконом': 'burger-bacon.jpg',
    'burger bacon': 'burger-bacon.jpg',
    'картофель фри': 'french-fries.jpg',
    'french fries': 'french-fries.jpg',
    'молочный коктейль': 'milkshake.jpg',
    'milkshake': 'milkshake.jpg',
  };
  
  const normalizedName = dishName.toLowerCase().trim();
  const imageName = nameMap[normalizedName];
  
  return imageName ? `/images/dishes/${imageName}` : '/images/dishes/default-dish.jpg';
};

// Компонент для безопасной загрузки изображений блюд
const SafeMenuItemImage = ({ item }) => {
  const [imgError, setImgError] = useState(false);
  const [imgSrc, setImgSrc] = useState(() => {
    // Приоритет 1: Если есть изображение из базы данных - используем его
    if (item?.image?.trim()) {
      return item.image.trim();
    }
    // Приоритет 2: Автоматическая подстановка по названию блюда
    return getDishImage(item?.name);
  });

  const handleError = (e) => {
    if (!imgError && e.target.src !== '/images/dishes/default-dish.jpg') {
      // Первая ошибка - пробуем default-dish.jpg
      setImgError(true);
      setImgSrc('/images/dishes/default-dish.jpg');
    } else {
      // Если и default-dish.jpg не загрузился - показываем placeholder
      e.target.style.display = 'none';
      const placeholder = e.target.parentElement?.querySelector('.dish-placeholder');
      if (placeholder) placeholder.style.display = 'flex';
    }
  };

  return (
    <div style={{ position: 'relative', height: '100%', backgroundColor: '#f8f9fa' }}>
      <img
        src={imgSrc}
        alt={item.name}
        className="img-fluid h-100"
        style={{ objectFit: 'cover', display: imgError ? 'none' : 'block' }}
        onError={handleError}
      />
      <div 
        className="dish-placeholder"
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
        <i className="fas fa-hamburger fa-2x text-muted"></i>
      </div>
    </div>
  );
};

const RestaurantDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [averageRating, setAverageRating] = useState(null);
  const [ratings, setRatings] = useState([]);

  useEffect(() => {
    loadRestaurant();
    loadMenu();
    loadRatings();
    // Загружаем корзину из localStorage при монтировании компонента
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (error) {
        console.error('Ошибка загрузки корзины:', error);
        setCart([]);
      }
    }
  }, [id]);

  const loadRestaurant = async () => {
    try {
      const data = await restaurantService.getById(id);
      setRestaurant(data);
    } catch (error) {
      console.error('Error loading restaurant:', error);
      if (error.response?.status === 503) {
        toast.error('Сервис ресторанов недоступен. Убедитесь, что restaurant-service запущен.');
      } else if (error.response?.status === 404) {
        toast.error('Ресторан не найден.');
      } else {
        toast.error('Ошибка загрузки ресторана');
      }
      navigate('/restaurants');
    }
  };

  const loadMenu = async () => {
    try {
      const menuData = await restaurantService.getMenu(id);
      setMenuItems(menuData);
      
      // Группировка по категориям
      const cats = [...new Set(menuData.map(item => item.category?.name || 'Без категории'))];
      setCategories(cats);
    } catch (error) {
      console.error('Error loading menu:', error);
      if (error.response?.status === 503) {
        toast.error('Сервис ресторанов недоступен.');
      } else {
        toast.error('Ошибка загрузки меню');
      }
      setMenuItems([]);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  const loadRatings = async () => {
    try {
      // Загружаем средний рейтинг
      const avgRating = await ratingService.getAverageRatingByRestaurantId(id);
      setAverageRating(avgRating || 0);

      // Загружаем все рейтинги для отображения отзывов
      const allRatings = await ratingService.getByRestaurantId(id);
      // Фильтруем только одобренные рейтинги с типом RESTAURANT и с комментариями
      let restaurantRatings = allRatings.filter(
        r => r && r.type === 'RESTAURANT' && r.status === 'APPROVED' && r.comment && r.comment.trim().length > 0
      );
      
      // Обогащаем отзывы информацией о пользователях
      const enrichedRatings = await Promise.all(
        restaurantRatings.map(async (rating) => {
          try {
            if (rating.userId) {
              const userInfo = await authService.getUserById(rating.userId);
              if (userInfo) {
                rating.userName = `${userInfo.firstName || ''} ${userInfo.lastName || ''}`.trim() || 'Анонимный пользователь';
              } else {
                rating.userName = 'Анонимный пользователь';
              }
            } else {
              rating.userName = 'Анонимный пользователь';
            }
          } catch (userError) {
            console.warn(`Could not load user info for rating ${rating.id}:`, userError);
            rating.userName = 'Анонимный пользователь';
          }
          return rating;
        })
      );
      
      // Сортируем отзывы по дате (новые сверху)
      enrichedRatings.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
        const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
        return dateB - dateA;
      });
      
      setRatings(enrichedRatings);
    } catch (error) {
      console.warn('Error loading ratings:', error);
      // Не показываем ошибку, если rating-service недоступен
      setAverageRating(null);
      setRatings([]);
    }
  };

  const addToCart = (item) => {
    // Проверяем авторизацию перед добавлением в корзину
    if (!isAuthenticated) {
      toast.warning('Для добавления товаров в корзину необходимо войти в систему');
      navigate('/auth/login', { state: { from: `/restaurants/${id}` } });
      return;
    }

    // Загружаем текущую корзину из localStorage, чтобы не потерять товары из других ресторанов
    const savedCart = localStorage.getItem('cart');
    let currentCart = [];
    if (savedCart) {
      try {
        currentCart = JSON.parse(savedCart);
      } catch (error) {
        console.error('Ошибка загрузки корзины:', error);
        currentCart = [];
      }
    }
    
    // Проверяем, есть ли уже такой товар в корзине
    const existingItem = currentCart.find(ci => ci.id === item.id);
    let updatedCart;
    
    if (existingItem) {
      // Если товар уже есть, увеличиваем количество
      updatedCart = currentCart.map(ci =>
        ci.id === item.id ? { ...ci, quantity: ci.quantity + 1 } : ci
      );
    } else {
      // Если товара нет, добавляем его с restaurantId и правильными полями
      updatedCart = [...currentCart, { 
        id: item.id,
        name: item.name,
        price: item.price ? parseFloat(item.price) : 0,
        quantity: 1,
        restaurantId: restaurant.id, // Добавляем ID ресторана
        image: item.image,
        description: item.description
      }];
    }
    
    // Обновляем состояние и localStorage
    setCart(updatedCart);
    localStorage.setItem('cart', JSON.stringify(updatedCart));
    
    // Обновляем счетчик корзины в Header
    window.dispatchEvent(new Event('storage'));
    
    toast.success(`${item.name} добавлен в корзину`);
  };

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
      {restaurant && (
        <>
          <Row className="mb-4">
            <Col md={4}>
              <SafeRestaurantImage restaurant={restaurant} />
            </Col>
            <Col md={8}>
              <h1>{restaurant.name}</h1>
              <p className="text-muted">
                <i className="fas fa-utensils me-2"></i>
                {restaurant.cuisine || 'Международная кухня'}
              </p>
              <div className="mb-3">
                <Badge bg="primary" className="me-2">
                  <i className="fas fa-star me-1"></i>
                  {averageRating !== null 
                    ? averageRating.toFixed(1) 
                    : (restaurant.rating?.toFixed(1) || '0.0')}
                  {ratings.length > 0 && (
                    <span className="ms-1 text-white-50">
                      ({ratings.length} {ratings.length === 1 ? 'отзыв' : ratings.length < 5 ? 'отзыва' : 'отзывов'})
                    </span>
                  )}
                </Badge>
                <span className="text-muted">
                  <i className="fas fa-clock me-2"></i>
                  {restaurant.deliveryTime || '30'} мин
                </span>
              </div>
              <p>{restaurant.description || 'Лучшие блюда в городе!'}</p>
            </Col>
          </Row>

          <Tabs defaultActiveKey={categories[0] || 'menu'} className="mb-4">
            <Tab eventKey="menu" title="Меню">
              <Tabs defaultActiveKey={categories[0]} className="mt-3">
                {categories.map(category => (
                  <Tab key={category} eventKey={category} title={category}>
                    <Row className="mt-3">
                      {menuItems
                        .filter(item => (item.category?.name || 'Без категории') === category)
                        .map(item => (
                          <Col md={6} key={item.id} className="mb-3">
                            <Card className="menu-item-card">
                              <Row className="g-0">
                                <Col md={4}>
                                  <SafeMenuItemImage item={item} />
                                </Col>
                                <Col md={8}>
                                  <Card.Body>
                                    <Card.Title>{item.name}</Card.Title>
                                    <Card.Text className="text-muted small">
                                      {item.description || 'Вкусное блюдо'}
                                    </Card.Text>
                                    <div className="d-flex justify-content-between align-items-center">
                                      <strong className="text-primary">
                                        {item.price?.toFixed(2) || '0.00'} ₽
                                      </strong>
                                      <Button
                                        size="sm"
                                        variant="primary"
                                        onClick={() => addToCart(item)}
                                      >
                                        <i className="fas fa-plus me-1"></i>
                                        Добавить
                                      </Button>
                                    </div>
                                  </Card.Body>
                                </Col>
                              </Row>
                            </Card>
                          </Col>
                        ))}
                    </Row>
                  </Tab>
                ))}
              </Tabs>
            </Tab>
            <Tab eventKey="reviews" title={`Отзывы ${ratings.length > 0 ? `(${ratings.length})` : ''}`}>
              {ratings.length > 0 ? (
                <Row className="mt-3">
                  {ratings.map((rating, index) => (
                    <Col md={12} key={rating.id || index} className="mb-3">
                      <Card>
                        <Card.Body>
                          <div className="d-flex justify-content-between align-items-start mb-2">
                            <div className="flex-grow-1">
                              <div className="d-flex align-items-center mb-2">
                                <div className="me-3">
                                  {[...Array(5)].map((_, i) => (
                                    <i
                                      key={i}
                                      className={`fas fa-star ${i < rating.rating ? 'text-warning' : 'text-muted'}`}
                                    ></i>
                                  ))}
                                </div>
                                <div>
                                  <strong>{rating.userName || 'Анонимный пользователь'}</strong>
                                </div>
                              </div>
                              {rating.comment && (
                                <p className="mb-0" style={{ fontSize: '0.95rem' }}>{rating.comment}</p>
                              )}
                            </div>
                            <small className="text-muted ms-3" style={{ whiteSpace: 'nowrap' }}>
                              {rating.createdAt 
                                ? new Date(rating.createdAt).toLocaleDateString('ru-RU', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                  })
                                : ''}
                            </small>
                          </div>
                        </Card.Body>
                      </Card>
                    </Col>
                  ))}
                </Row>
              ) : (
                <div className="text-center py-5 mt-3">
                  <i className="fas fa-comments fa-3x text-muted mb-3"></i>
                  <p className="text-muted">Пока нет отзывов. Будьте первым!</p>
                </div>
              )}
            </Tab>
          </Tabs>
        </>
      )}
    </Container>
  );
};

export default RestaurantDetail;
