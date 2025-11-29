// src/components/Header.js
import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import '../styles/Header.scss';

function Header() {
  const { currentUser, userRole, logout } = useAuth();
  const { getCartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');

  // Check if current page is auth page (login/register/forgot-password)
  const isAuthPage = ['/login', '/register', '/forgot-password'].includes(location.pathname);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to logout:', error);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate('/');
      setTimeout(() => {
        document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  };

  return (
    <header className={`header ${isAuthPage ? 'header-simple' : ''}`}>
      <div className="container">
        <div className="header-content">
          {/* Logo */}
          <Link to="/" className="logo">
            <h1>ClickCart</h1>
          </Link>

          {/* Search Bar - Only show if NOT on auth pages */}
          {!isAuthPage && (
            <form onSubmit={handleSearch} className="search-bar">
              <input 
                type="text" 
                placeholder="Search products..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="search-btn">
                <i className="search-icon">🔍</i>
              </button>
            </form>
          )}

          {/* Navigation - Only show if NOT on auth pages */}
          {!isAuthPage && (
            <nav className="nav-links">
              {currentUser ? (
                <>
                  <span className="user-name">Hi, {currentUser.email.split('@')[0]}</span>
                  
                  {/* ✅ ADMIN PANEL LINK - ADD THIS */}
                  {userRole === 'admin' && (
                    <Link to="/admin" className="nav-link admin-link">
                      <span className="admin-icon">👑</span>
                      Admin Panel
                    </Link>
                  )}
                  
                  {/* Seller Dashboard */}
                  {userRole === 'seller' && (
                    <Link to="/seller/dashboard" className="nav-link">
                      Dashboard
                    </Link>
                  )}
                  
                  {/* Buyer Cart */}
                  {userRole === 'buyer' && (
                    <Link to="/cart" className="nav-link cart-link">
                      <span className="cart-icon">🛒</span>
                      Cart
                      {getCartCount() > 0 && (
                        <span className="cart-badge">{getCartCount()}</span>
                      )}
                    </Link>
                  )}

                  <button onClick={handleLogout} className="nav-link logout-btn">
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="nav-link">Login</Link>
                  <Link to="/register" className="nav-link btn-register">
                    Register
                  </Link>
                </>
              )}
            </nav>
          )}

          {/* Auth page navigation - Only show on auth pages */}
          {isAuthPage && (
            <nav className="nav-links">
              <Link to="/login" className="nav-link">Login</Link>
              <Link to="/register" className="nav-link btn-register">
                Register
              </Link>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;