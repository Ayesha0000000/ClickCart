// src/pages/Home.js
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, getDocs, query, limit, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import '../styles/Home.scss';

function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      let q;
      
      if (selectedCategory) {
        q = query(
          collection(db, 'products'), 
          where('category', '==', selectedCategory),
          limit(12)
        );
      } else {
        q = query(collection(db, 'products'), limit(12));
      }
      
      const querySnapshot = await getDocs(q);
      const productsData = [];
      querySnapshot.forEach((doc) => {
        productsData.push({ id: doc.id, ...doc.data() });
      });
      setProducts(productsData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching products:', error);
      setLoading(false);
    }
  };

  const categories = [
    { 
      name: 'Electronics', 
      icon: '📱', 
      color: '#3498db',
      image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400'
    },
    { 
      name: 'Fashion', 
      icon: '👔', 
      color: '#e74c3c',
      image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=400'
    },
    { 
      name: 'Home & Living', 
      icon: '🏠', 
      color: '#2ecc71',
      image: 'https://images.unsplash.com/photo-1484101403633-562f891dc89a?w=400'
    },
    { 
      name: 'Sports', 
      icon: '⚽', 
      color: '#f39c12',
      image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=400'
    },
    { 
      name: 'Books', 
      icon: '📚', 
      color: '#9b59b6',
      image: 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=400'
    },
    { 
      name: 'Beauty', 
      icon: '💄', 
      color: '#e91e63',
      image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400'
    },
    { 
      name: 'Toys', 
      icon: '🧸', 
      color: '#ff9800',
      image: 'https://images.unsplash.com/photo-1558060370-d644479cb6f7?w=400'
    },
    { 
      name: 'Grocery', 
      icon: '🛒', 
      color: '#4caf50',
      image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400'
    }
  ];

  const calculateDiscount = (price, oldPrice) => {
    if (!oldPrice || oldPrice <= price) return 0;
    return Math.round(((oldPrice - price) / oldPrice) * 100);
  };

  const handleCategoryClick = (categoryName) => {
    setSelectedCategory(categoryName);
    // Scroll to products section
    document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleShopNow = () => {
    // Scroll to products section
    document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="home">
      {/* Hero Banner with Background Image */}
      <section className="hero-banner">
        <div className="hero-background">
          <div className="hero-overlay"></div>
        </div>
        <div className="container">
          <div className="hero-content">
            <h1>Welcome to DarazShop</h1>
            <p>Discover amazing products at unbeatable prices</p>
            <button onClick={handleShopNow} className="btn btn-hero">
              Start Shopping Now
            </button>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="categories-section">
        <div className="container">
          <h2 className="section-title">Shop by Category</h2>
          <div className="categories-grid">
            {categories.map((category, index) => (
              <div 
                key={index} 
                className="category-card"
                onClick={() => handleCategoryClick(category.name)}
                style={{ 
                  backgroundImage: `url(${category.image})`,
                  borderColor: category.color 
                }}
              >
                <div className="category-overlay"></div>
                <div className="category-content">
                  <div 
                    className="category-icon"
                    style={{ background: category.color }}
                  >
                    <span>{category.icon}</span>
                  </div>
                  <h3>{category.name}</h3>
                </div>
              </div>
            ))}
          </div>
          
          {selectedCategory && (
            <div className="category-filter">
              <span>Showing: {selectedCategory}</span>
              <button onClick={() => setSelectedCategory('')} className="clear-filter">
                ✕ Clear Filter
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Featured Products */}
      <section className="products-section" id="products-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">
              {selectedCategory ? `${selectedCategory} Products` : 'Featured Products'}
            </h2>
          </div>

          {loading ? (
            <div className="loading">Loading products...</div>
          ) : products.length === 0 ? (
            <div className="no-products">
              <p>No products available{selectedCategory ? ` in ${selectedCategory}` : ''}.</p>
              {selectedCategory && (
                <button onClick={() => setSelectedCategory('')} className="btn btn-primary">
                  View All Products
                </button>
              )}
              {!selectedCategory && (
                <p>Sellers can add products from their dashboard.</p>
              )}
            </div>
          ) : (
            <div className="products-grid">
              {products.map((product) => (
                <Link 
                  to={`/product/${product.id}`} 
                  key={product.id}
                  className="product-card"
                >
                  <div className="product-image">
                    {product.images && product.images.length > 0 && product.images[0] ? (
                      <img 
                        src={product.images[0]} 
                        alt={product.name}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://via.placeholder.com/300?text=No+Image';
                        }}
                      />
                    ) : (
                      <img 
                        src="https://via.placeholder.com/300?text=No+Image" 
                        alt={product.name}
                      />
                    )}
                    {product.oldPrice && product.oldPrice > product.price && (
                      <span className="discount-badge">
                        -{calculateDiscount(product.price, product.oldPrice)}%
                      </span>
                    )}
                  </div>
                  
                  <div className="product-info">
                    <h3 className="product-title">{product.name}</h3>
                    
                    <div className="product-rating">
                      <span className="stars">⭐⭐⭐⭐⭐</span>
                      <span className="rating-count">(4.5)</span>
                    </div>

                    <div className="product-price">
                      <span className="current-price">
                        Rs. {product.price?.toLocaleString()}
                      </span>
                      {product.oldPrice && product.oldPrice > product.price && (
                        <span className="old-price">
                          Rs. {product.oldPrice?.toLocaleString()}
                        </span>
                      )}
                    </div>

                    {product.stock !== undefined && (
                      <div className="product-stock">
                        {product.stock > 0 ? (
                          <span className="in-stock">In Stock ({product.stock})</span>
                        ) : (
                          <span className="out-stock">Out of Stock</span>
                        )}
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Promo Banner */}
      <section className="promo-banner">
        <div className="container">
          <div className="promo-content">
            <h2>🎉 Special Offer!</h2>
            <p>Get up to 50% off on selected items</p>
            <button className="btn btn-promo" onClick={handleShopNow}>
              Shop Now
            </button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="features-section">
        <div className="container">
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">🚚</div>
              <h3>Free Delivery</h3>
              <p>On orders over Rs. 2000</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">💳</div>
              <h3>Secure Payment</h3>
              <p>100% secure transactions</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🔄</div>
              <h3>Easy Returns</h3>
              <p>7 days return policy</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📞</div>
              <h3>24/7 Support</h3>
              <p>Dedicated customer service</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;