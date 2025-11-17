// src/pages/Cart.js
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import '../styles/Cart.scss';

function Cart() {
  const { cartItems, removeFromCart, updateQuantity, getCartTotal, clearCart } = useCart();
  const navigate = useNavigate();

  const handleQuantityChange = (productId, newQuantity) => {
    if (newQuantity < 1) return;
    updateQuantity(productId, newQuantity);
  };

  const handleRemoveItem = (productId) => {
    if (window.confirm('Are you sure you want to remove this item?')) {
      removeFromCart(productId);
    }
  };

  const handleClearCart = () => {
    if (window.confirm('Are you sure you want to clear your cart?')) {
      clearCart();
    }
  };

  const handleCheckout = () => {
    navigate('/checkout');
  };

  const shippingFee = getCartTotal() >= 2000 ? 0 : 150;
  const subtotal = getCartTotal();
  const total = subtotal + shippingFee;

  if (cartItems.length === 0) {
    return (
      <div className="cart-page">
        <div className="container">
          <div className="empty-cart">
            <div className="empty-cart-icon">🛒</div>
            <h2>Your cart is empty</h2>
            <p>Looks like you haven't added anything to your cart yet.</p>
            <Link to="/" className="btn btn-primary">
              Start Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="container">
        <div className="cart-header">
          <h1>Shopping Cart</h1>
          <button className="btn-clear" onClick={handleClearCart}>
            Clear Cart
          </button>
        </div>

        <div className="cart-content">
          {/* Cart Items */}
          <div className="cart-items">
            {cartItems.map((item) => (
              <div key={item.id} className="cart-item">
                <div className="item-image">
                  <img 
                    src={item.images?.[0] || 'https://via.placeholder.com/150'} 
                    alt={item.name}
                    onError={(e) => {
                      e.target.src = 'https://via.placeholder.com/150?text=No+Image';
                    }}
                  />
                </div>

                <div className="item-details">
                  <Link to={`/product/${item.id}`} className="item-name">
                    {item.name}
                  </Link>
                  
                  {item.category && (
                    <p className="item-category">Category: {item.category}</p>
                  )}

                  <div className="item-price-mobile">
                    <span className="price">Rs. {item.price?.toLocaleString()}</span>
                  </div>

                  {item.stock && (
                    <p className="item-stock">
                      {item.stock > 0 ? (
                        <span className="in-stock">In Stock</span>
                      ) : (
                        <span className="out-stock">Out of Stock</span>
                      )}
                    </p>
                  )}
                </div>

                <div className="item-price">
                  <span>Rs. {item.price?.toLocaleString()}</span>
                </div>

                <div className="item-quantity">
                  <button 
                    onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                    disabled={item.quantity <= 1}
                  >
                    -
                  </button>
                  <input 
                    type="number" 
                    value={item.quantity}
                    onChange={(e) => handleQuantityChange(item.id, parseInt(e.target.value) || 1)}
                    min="1"
                    max={item.stock || 99}
                  />
                  <button 
                    onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                    disabled={item.stock && item.quantity >= item.stock}
                  >
                    +
                  </button>
                </div>

                <div className="item-total">
                  <span>Rs. {(item.price * item.quantity).toLocaleString()}</span>
                </div>

                <button 
                  className="item-remove"
                  onClick={() => handleRemoveItem(item.id)}
                  title="Remove item"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          {/* Cart Summary */}
          <div className="cart-summary">
            <h3>Order Summary</h3>
            
            <div className="summary-row">
              <span>Subtotal ({cartItems.length} items)</span>
              <span>Rs. {subtotal.toLocaleString()}</span>
            </div>

            <div className="summary-row">
              <span>Shipping Fee</span>
              <span className={shippingFee === 0 ? 'free' : ''}>
                {shippingFee === 0 ? 'FREE' : `Rs. ${shippingFee}`}
              </span>
            </div>

            {subtotal < 2000 && (
              <div className="free-shipping-notice">
                <p>💡 Add Rs. {(2000 - subtotal).toLocaleString()} more for FREE shipping!</p>
              </div>
            )}

            <div className="summary-divider"></div>

            <div className="summary-row total">
              <span>Total</span>
              <span>Rs. {total.toLocaleString()}</span>
            </div>

            <button 
              className="btn btn-checkout"
              onClick={handleCheckout}
            >
              Proceed to Checkout
            </button>

            <Link to="/" className="continue-shopping">
              ← Continue Shopping
            </Link>

            {/* Features */}
            <div className="cart-features">
              <div className="feature">
                <span className="icon">✓</span>
                <span>Secure Checkout</span>
              </div>
              <div className="feature">
                <span className="icon">🚚</span>
                <span>Fast Delivery</span>
              </div>
              <div className="feature">
                <span className="icon">🔄</span>
                <span>Easy Returns</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Cart;