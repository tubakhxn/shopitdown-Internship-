import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from 'primereact/button';
import { useCart } from '../context/CartContext';
import { clearCart as clearReduxCart } from '../redux/cartSyncSlice';
import ProfileIcon from './ProfileIcon';

const Heeader = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { clearCart } = useCart();
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
  const cartCount = useSelector(state => (state.cartSync && Array.isArray(state.cartSync.cartItems) ? state.cartSync.cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0) : 0));

  const handleLogout = () => {
    // Clear both Redux cart and context cart
    dispatch(clearReduxCart());
    clearCart();
    
    // Clear all storage
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userId');
    localStorage.removeItem('cart');
    localStorage.removeItem('cartItems');
    sessionStorage.clear();

    // Navigate to home
    navigate('/');
  };

  return (
    <div style={{
      width: '100%',
      padding: '1rem 2rem',
      backgroundColor: '#fff',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
    }}>
      <h2 style={{ margin: 0, color: '#2d2d2d', cursor: 'pointer' }} onClick={() => navigate('/')}>ShopItDown</h2>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        <ProfileIcon onClick={() => navigate('/order-history')} />
        <button
          onClick={() => navigate('/cart')}
          style={{
            background: '#fff',
            border: '2px solid #dc2626',
            color: '#dc2626',
            borderRadius: '8px',
            padding: '0.5rem 1.2rem',
            fontWeight: 'bold',
            fontSize: '1rem',
            cursor: 'pointer',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            transition: 'background 0.2s, color 0.2s'
          }}
        >
          <span role="img" aria-label="cart">🛒</span>
          Cart
          {cartCount > 0 && (
            <span style={{
              background: '#dc2626',
              color: '#fff',
              borderRadius: '50%',
              padding: '0.2em 0.6em',
              fontSize: '0.95em',
              marginLeft: '0.3em',
              fontWeight: 'bold',
              minWidth: 22,
              textAlign: 'center',
              display: 'inline-block'
            }}>{cartCount}</span>
          )}
        </button>
        <button
          onClick={() => navigate('/order-history')}
          style={{
            background: '#fff',
            border: '2px solid #222',
            color: '#222',
            borderRadius: '8px',
            padding: '0.5rem 1.2rem',
            fontWeight: 'bold',
            fontSize: '1rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            transition: 'background 0.2s, color 0.2s'
          }}
        >
          <span role="img" aria-label="orders">📦</span> Orders
        </button>
        {isLoggedIn && (
          <Button
            label="Logout"
            icon="pi pi-sign-out"
            className="p-button-danger"
            onClick={handleLogout}
          />
        )}
      </div>
    </div>
  );
};

export default Heeader;
