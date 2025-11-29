// src/pages/ProductDetail.js
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { doc, getDoc, collection, addDoc, query, where, orderBy, onSnapshot, getDocs } from 'firebase/firestore';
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

  // Chat states
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');

  // Review states
  const [reviews, setReviews] = useState([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewData, setReviewData] = useState({
    rating: 5,
    comment: ''
  });

  useEffect(() => {
    fetchProduct();
  }, [id]);

  useEffect(() => {
    if (product) {
      fetchReviews();
    }
  }, [product]);

  // Fetch chat messages when chat is opened
  useEffect(() => {
    if (showChat && currentUser && product) {
      const chatId = [currentUser.uid, product.sellerId].sort().join('_');
      const q = query(
        collection(db, 'chats', chatId, 'messages'),
        orderBy('timestamp', 'asc')
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const messages = [];
        snapshot.forEach((doc) => {
          messages.push({ id: doc.id, ...doc.data() });
        });
        setChatMessages(messages);
      });

      return () => unsubscribe();
    }
  }, [showChat, currentUser, product]);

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

  const fetchReviews = async () => {
    try {
      const q = query(
        collection(db, 'reviews'),
        where('productId', '==', id),
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const reviewsData = [];
      querySnapshot.forEach((doc) => {
        reviewsData.push({ id: doc.id, ...doc.data() });
      });
      setReviews(reviewsData);
    } catch (error) {
      console.error('Error fetching reviews:', error);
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
    setShowChat(true);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      const chatId = [currentUser.uid, product.sellerId].sort().join('_');
      
      await addDoc(collection(db, 'chats', chatId, 'messages'), {
        senderId: currentUser.uid,
        receiverId: product.sellerId,
        productId: product.id,
        productName: product.name,
        message: newMessage,
        timestamp: new Date(),
        isRead: false
      });

      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();

    if (!currentUser) {
      navigate('/login');
      return;
    }

    if (userRole !== 'buyer') {
      alert('Only buyers can submit reviews!');
      return;
    }

    try {
      // Check if user already reviewed
      const existingReview = reviews.find(r => r.userId === currentUser.uid);
      if (existingReview) {
        alert('You have already reviewed this product!');
        return;
      }

      await addDoc(collection(db, 'reviews'), {
        productId: id,
        userId: currentUser.uid,
        userEmail: currentUser.email,
        rating: reviewData.rating,
        comment: reviewData.comment,
        createdAt: new Date()
      });

      alert('Review submitted successfully!');
      setShowReviewForm(false);
      setReviewData({ rating: 5, comment: '' });
      fetchReviews();
    } catch (error) {
      alert('Failed to submit review: ' + error.message);
    }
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
              <span className="rating-text">
                ({reviews.length > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : '0'}) {reviews.length} Review{reviews.length !== 1 ? 's' : ''}
              </span>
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

        {/* Chat Section */}
        {showChat && (
          <div className="chat-section">
            <div className="chat-header">
              <h2>Chat with Seller</h2>
              <button className="close-chat" onClick={() => setShowChat(false)}>✕</button>
            </div>
            
            <div className="chat-messages">
              {chatMessages.length === 0 ? (
                <p className="no-messages">No messages yet. Start the conversation!</p>
              ) : (
                chatMessages.map((msg) => (
                  <div 
                    key={msg.id} 
                    className={`message ${msg.senderId === currentUser.uid ? 'sent' : 'received'}`}
                  >
                    <p>{msg.message}</p>
                    <span className="timestamp">
                      {msg.timestamp?.toDate().toLocaleTimeString()}
                    </span>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendMessage} className="chat-input">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message..."
                required
              />
              <button type="submit">Send</button>
            </form>
          </div>
        )}

        {/* Reviews Section */}
        <div className="reviews-section">
          <div className="reviews-header">
            <h2>Customer Reviews ({reviews.length})</h2>
            {currentUser && userRole === 'buyer' && !reviews.find(r => r.userId === currentUser.uid) && (
              <button 
                className="btn btn-write-review"
                onClick={() => setShowReviewForm(!showReviewForm)}
              >
                Write a Review
              </button>
            )}
          </div>

          {/* Review Form */}
          {showReviewForm && (
            <form onSubmit={handleReviewSubmit} className="review-form">
              <div className="form-group">
                <label>Rating</label>
                <div className="star-rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      className={`star ${star <= reviewData.rating ? 'active' : ''}`}
                      onClick={() => setReviewData({ ...reviewData, rating: star })}
                    >
                      ★
                    </span>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Your Review</label>
                <textarea
                  value={reviewData.comment}
                  onChange={(e) => setReviewData({ ...reviewData, comment: e.target.value })}
                  placeholder="Share your experience with this product..."
                  required
                  rows="4"
                ></textarea>
              </div>

              <div className="form-actions">
                <button type="button" className="btn-cancel" onClick={() => setShowReviewForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-submit">
                  Submit Review
                </button>
              </div>
            </form>
          )}

          {/* Reviews List */}
          <div className="reviews-list">
            {reviews.length === 0 ? (
              <div className="reviews-placeholder">
                <p>No reviews yet. Be the first to review this product!</p>
              </div>
            ) : (
              reviews.map((review) => (
                <div key={review.id} className="review-item">
                  <div className="review-header">
                    <div className="reviewer-info">
                      <div className="reviewer-avatar">
                        {review.userEmail?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4>{review.userEmail?.split('@')[0]}</h4>
                        <div className="review-stars">
                          {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                        </div>
                      </div>
                    </div>
                    <span className="review-date">
                      {review.createdAt?.toDate().toLocaleDateString()}
                    </span>
                  </div>
                  <p className="review-comment">{review.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductDetail;