// src/pages/ProductDetail.js
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import '../styles/ProductDetail.scss';

function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser, userRole } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [seller, setSeller] = useState(null);

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      const productDoc = await getDoc(doc(db, 'products', id));
      if (productDoc.exists()) {
        const productData = { id: productDoc.id, ...productDoc.data() };
        setProduct(productData);

        // Fetch seller info
        if (productData.sellerId) {
          const sellerDoc = await getDoc(doc(db, 'users', productData.sellerId));
          if (sellerDoc.exists()) {
            setSeller(sellerDoc.data());
          }
        }
      } else {
        console.error('Product not found');
      }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching product:', error);
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (!currentUser) {
      navigate('/login', { state: { from: { pathname: `/product/${id}` } } });
      return;
    }

    if (userRole !== 'buyer') {
      alert('Only buyers can add items to cart!');
      return;
    }

    addToCart(product, quantity);
    alert('Product added to cart!');
  };

  const handleBuyNow = () => {
    if (!currentUser) {
      navigate('/login', { state: { from: { pathname: `/product/${id}` } } });
      return;
    }

    if (userRole !== 'buyer') {
      alert('Only buyers can purchase items!');
      return;
    }

    addToCart(product, quantity);
    navigate('/checkout');
  };

  const handleMessageSeller = () => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    alert('Chat feature coming soon!');
  };

  const calculateDiscount = () => {
    if (!product.oldPrice || product.oldPrice <= product.price) return 0;
    return Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100);
  };

  if (loading) {
    return <div className="loading">Loading product...</div>;
  }

  if (!product) {
    return (
      <div className="container">
        <div className="not-found">
          <h2>Product not found</h2>
          <Link to="/" className="btn btn-primary">Back to Home</Link>
        </div>
      </div>
    );
  }

  const images = product.images && product.images.length > 0 
    ? product.images 
    : ['https://via.placeholder.com/600?text=No+Image'];

  return (
    <div className="product-detail">
      <div className="container">
        {/* Breadcrumb */}
        <div className="breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/">Products</Link>
          <span>/</span>
          <span>{product.name}</span>
        </div>

        <div className="product-content">
          {/* Left Side - Images */}
          <div className="product-images">
            <div className="main-image">
              <img 
                src={images[selectedImage]} 
                alt={product.name}
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/600?text=No+Image';
                }}
              />
              {calculateDiscount() > 0 && (
                <span className="discount-badge">
                  -{calculateDiscount()}% OFF
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="image-thumbnails">
                {images.map((img, index) => (
                  <div
                    key={index}
                    className={`thumbnail ${selectedImage === index ? 'active' : ''}`}
                    onClick={() => setSelectedImage(index)}
                  >
                    <img 
                      src={img} 
                      alt={`${product.name} ${index + 1}`}
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/100?text=No+Image';
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Side - Product Info */}
          <div className="product-info">
            <h1 className="product-title">{product.name}</h1>

            {/* Rating */}
            <div className="product-rating">
              <span className="stars">⭐⭐⭐⭐⭐</span>
              <span className="rating-text">(4.5) 234 Reviews</span>
            </div>

            {/* Price */}
            <div className="product-price">
              <span className="current-price">
                Rs. {product.price?.toLocaleString()}
              </span>
              {product.oldPrice && product.oldPrice > product.price && (
                <>
                  <span className="old-price">
                    Rs. {product.oldPrice?.toLocaleString()}
                  </span>
                  <span className="save-amount">
                    You Save: Rs. {(product.oldPrice - product.price).toLocaleString()}
                  </span>
                </>
              )}
            </div>

            {/* Stock Status */}
            <div className="stock-info">
              {product.stock > 0 ? (
                <span className="in-stock">
                  ✓ In Stock ({product.stock} available)
                </span>
              ) : (
                <span className="out-of-stock">✗ Out of Stock</span>
              )}
            </div>

            {/* Description */}
            <div className="product-description">
              <h3>Product Description</h3>
              <p>{product.description || 'No description available.'}</p>
            </div>

            {/* Category */}
            {product.category && (
              <div className="product-category">
                <strong>Category:</strong> {product.category}
              </div>
            )}

            {/* Quantity Selector */}
            {product.stock > 0 && (
              <div className="quantity-selector">
                <label>Quantity:</label>
                <div className="quantity-controls">
                  <button 
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                  >
                    -
                  </button>
                  <input 
                    type="number" 
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    min="1"
                    max={product.stock}
                  />
                  <button 
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                    disabled={quantity >= product.stock}
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="action-buttons">
              {product.stock > 0 && (
                <>
                  <button 
                    className="btn btn-add-cart"
                    onClick={handleAddToCart}
                  >
                    🛒 Add to Cart
                  </button>
                  <button 
                    className="btn btn-buy-now"
                    onClick={handleBuyNow}
                  >
                    ⚡ Buy Now
                  </button>
                </>
              )}
            </div>

            {/* Seller Info */}
            {seller && (
              <div className="seller-info">
                <h3>Seller Information</h3>
                <div className="seller-card">
                  <div className="seller-details">
                    <p className="seller-name">
                      <strong>{seller.name}</strong>
                    </p>
                    {seller.phone && (
                      <p className="seller-contact">📞 {seller.phone}</p>
                    )}
                  </div>
                  <button 
                    className="btn btn-message"
                    onClick={handleMessageSeller}
                  >
                    💬 Message Seller
                  </button>
                </div>
              </div>
            )}

            {/* Delivery Info */}
            <div className="delivery-info">
              <div className="delivery-item">
                <span className="icon">🚚</span>
                <div>
                  <strong>Free Delivery</strong>
                  <p>On orders over Rs. 2000</p>
                </div>
              </div>
              <div className="delivery-item">
                <span className="icon">🔄</span>
                <div>
                  <strong>7 Days Return</strong>
                  <p>Change of mind applicable</p>
                </div>
              </div>
              <div className="delivery-item">
                <span className="icon">💳</span>
                <div>
                  <strong>Cash on Delivery</strong>
                  <p>Pay when you receive</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <div className="reviews-section">
          <h2>Customer Reviews</h2>
          <div className="reviews-placeholder">
            <p>No reviews yet. Be the first to review this product!</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductDetail;