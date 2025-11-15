import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useDispatch } from 'react-redux';
import { saveUserCart, fetchUserCart } from '../redux/cartSyncSlice';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setMessage('Please enter both username and password.');
      return;
    }

    // Check for admin credentials
    if (username === 'tuba' && password === 'tuba') {
      console.log('Admin login detected');
      localStorage.setItem('adminToken', 'admin-token-123');
      localStorage.setItem('adminUser', JSON.stringify({ username: 'tuba', role: 'admin' }));
      localStorage.setItem('isAdminLoggedIn', 'true');
      setMessage('Admin login successful!');
      setTimeout(() => navigate('/admin/dashboard'), 1000);
      return;
    }
    // Check for seller credentials
    if (username === 'Tuba' && password === 'tuba') {
      console.log('Seller login detected');
      localStorage.setItem('sellerToken', 'seller-token-123');
      localStorage.setItem('sellerUser', JSON.stringify({ username: 'Tuba', role: 'seller' }));
      localStorage.setItem('isSellerLoggedIn', 'true');
      setMessage('Seller login successful!');
      setTimeout(() => navigate('/seller/dashboard'), 1000);
      return;
    }
    // Check for user credentials (case-insensitive username)
    if (username.trim().toLowerCase() === 'tuba' && password === 'tuba123') {
      console.log('User login detected');
      localStorage.setItem('userToken', 'user-token-123');
      localStorage.setItem('userUser', JSON.stringify({ username: 'Tuba', role: 'user' }));
      localStorage.setItem('isUserLoggedIn', 'true');
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('token', 'user-token-123');
      localStorage.setItem('user', JSON.stringify({ username: 'Tuba', role: 'user' }));
      localStorage.setItem('username', 'Tuba');
      localStorage.setItem('userId', 'hardcoded-id');
      setMessage('User login successful!');
      setTimeout(() => navigate('/products'), 1000);
      return;
    }
//socket api should be used here, refesh to see the new products
//msg for update 
    try {
      // Use localhost and send both username and email for compatibility
      const res = await axios.post('http://localhost:5000/api/auth/login', { username, email: username, password });
      const token = res.data.token;
      const user = res.data.user;

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('username', user.username);
      localStorage.setItem('userId', user._id);
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('isUserLoggedIn', 'true');

      const localCart = JSON.parse(localStorage.getItem('cart') || '[]');
      if (localCart.length) {
        await dispatch(saveUserCart(localCart));
      }

      const res2 = await dispatch(fetchUserCart());
      localStorage.setItem('cart', JSON.stringify(res2.payload || []));

      setMessage('Login successful!');
      setTimeout(() => navigate('/products'), 1000);
    } catch (err) {
      console.error(err);
      setMessage('Login failed: ' + (err.response?.data?.error || err.message));
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#111', 
      color: '#fff',
      width: '100vw',
      maxWidth: '100%',
      margin: 0,
      padding: 0,
      overflowX: 'hidden',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Hero Section */}
      <div
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1750081761691-0a76288c4786?q=80&w=987&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D')`,
          height: '40vh',
          width: '100%',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative'
        }}
      >
        <div style={{ 
          position: 'absolute', 
          inset: 0, 
          background: 'rgba(0,0,0,0.6)' 
        }}></div>
        <div style={{ 
          position: 'relative', 
          zIndex: 1, 
          textAlign: 'center' 
        }}>
          <h1 style={{ 
            fontSize: '3rem', 
            fontWeight: 'bold', 
            margin: '0 0 1rem 0',
            color: '#fff'
          }}>
            Fashion Store
          </h1>
          <p style={{ 
            fontSize: '1.2rem', 
            color: '#ccc',
            margin: 0
          }}>
            Welcome back! Please sign in to continue shopping.
          </p>
        </div>
      </div>

      {/* Login Form Section */}
      <div style={{ 
        flex: 1,
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        padding: '2rem',
        backgroundColor: '#111'
      }}>
        <div style={{ 
          backgroundColor: '#222', 
          padding: '3rem', 
          borderRadius: '12px',
          width: '100%', 
          maxWidth: '450px',
          boxShadow: '0 0 20px rgba(0,0,0,0.5)',
          border: '1px solid #333'
        }}>
          <h2 style={{ 
            textAlign: 'center', 
            marginBottom: '2rem',
            fontSize: '2rem',
            fontWeight: 'bold',
            color: '#fff'
          }}>
            Sign In
          </h2>

          <form onSubmit={handleLogin} style={{ width: '100%' }}>
            {/* Username Input */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ 
                display: 'block', 
                marginBottom: '0.5rem',
                fontWeight: 'bold',
                color: '#ccc'
              }}>
                Username
              </label>
              <input 
                type="text"
                value={username} 
                onChange={(e) => setUsername(e.target.value)} 
                placeholder="Enter your username"
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '2px solid #444',
                  borderRadius: '6px',
                  backgroundColor: '#333',
                  color: '#fff',
                  fontSize: '1rem',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.3s ease'
                }}
                onFocus={(e) => e.target.style.borderColor = '#dc2626'}
                onBlur={(e) => e.target.style.borderColor = '#444'}
              />
            </div>

            {/* Password Input */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ 
                display: 'block', 
                marginBottom: '0.5rem',
                fontWeight: 'bold',
                color: '#ccc'
              }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input 
                  type={showPassword ? "text" : "password"}
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  placeholder="Enter your password"
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    paddingRight: '3rem',
                    border: '2px solid #444',
                    borderRadius: '6px',
                    backgroundColor: '#333',
                    color: '#fff',
                    fontSize: '1rem',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.3s ease'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#dc2626'}
                  onBlur={(e) => e.target.style.borderColor = '#444'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#ccc',
                    cursor: 'pointer',
                    fontSize: '1rem'
                  }}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button 
              type="submit"
              style={{
                width: '100%',
                padding: '0.875rem',
                backgroundColor: '#dc2626',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '1.1rem',
                fontWeight: 'bold',
                cursor: 'pointer',
                transition: 'background-color 0.3s ease',
                marginBottom: '1.5rem'
              }}
              onMouseOver={(e) => e.target.style.backgroundColor = '#b91c1c'}
              onMouseOut={(e) => e.target.style.backgroundColor = '#dc2626'}
            >
              Sign In
            </button>
          </form>

          {/* Register Link */}
          <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
            <p style={{ margin: 0, color: '#ccc' }}>
              Don't have an account?{' '}
              <Link 
                to="/register" 
                style={{ 
                  color: '#dc2626',
                  textDecoration: 'none',
                  fontWeight: 'bold'
                }}
                onMouseOver={(e) => e.target.style.textDecoration = 'underline'}
                onMouseOut={(e) => e.target.style.textDecoration = 'none'}
              >
                Sign Up
              </Link>
            </p>
          </div>

          {/* Message Display */}
          {message && (
            <div style={{ 
              padding: '0.75rem',
              borderRadius: '6px',
              textAlign: 'center',
              backgroundColor: message.includes('successful') ? '#065f46' : '#991b1b',
              color: '#fff',
              border: `2px solid ${message.includes('successful') ? '#10b981' : '#dc2626'}`,
              marginTop: '1rem'
            }}>
              {message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
