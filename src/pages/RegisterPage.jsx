import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useDispatch } from 'react-redux';
import { clearCart } from '../redux/cartSyncSlice';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [otp, setOtp] = useState('');
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [step, setStep] = useState(1); // 1: Registration form, 2: OTP verification
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const { username, email, password, confirmPassword } = formData;

    if (!username || !email || !password || !confirmPassword) {
      setMessage('Please fill in all fields.');
      return;
    }

    if (password !== confirmPassword) {
      setMessage('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setMessage('Password must be at least 6 characters long.');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setMessage('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('http://192.168.120.133:5000/api/auth/register', {
        username,
        email,
        password,
      });

      setMessage(response.data.message);
      setStep(2); // Move to OTP verification step
    } catch (err) {
      console.error(err);
      setMessage('Registration failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    
    if (!otp || otp.length !== 6) {
      setMessage('Please enter a valid 6-digit OTP.');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('http://192.168.120.133:5000/api/auth/verify-otp', {
        email: formData.email,
        otp
      });

      // Store token and user data
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        localStorage.setItem('username', response.data.user.username);
        localStorage.setItem('userId', response.data.user.id);
        localStorage.setItem('isLoggedIn', 'true');
      }

      dispatch(clearCart());
      localStorage.removeItem('cart');

      setMessage('Email verified successfully! Registration complete. Redirecting...');
      setTimeout(() => navigate('/products'), 1000);
    } catch (err) {
      console.error(err);
      setMessage('OTP verification failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setLoading(true);
    try {
      const response = await axios.post('http://192.168.120.133:5000/api/auth/resend-otp', {
        email: formData.email
      });
      
      setMessage(response.data.message);
    } catch (err) {
      console.error(err);
      setMessage('Failed to resend OTP: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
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
            Join Fashion Store
          </h1>
          <p style={{ 
            fontSize: '1.2rem', 
            color: '#ccc',
            margin: 0
          }}>
            {step === 1 ? 'Create your account and start shopping today!' : 'Verify your email to complete registration'}
          </p>
        </div>
      </div>

      {/* Form Section */}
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
            {step === 1 ? 'Create Account' : 'Verify Email'}
          </h2>

          {step === 1 ? (
            /* Registration Form */
            <form onSubmit={handleRegister} style={{ width: '100%' }}>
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
                  name="username"
                  value={formData.username} 
                  onChange={handleInputChange} 
                  placeholder="Choose a username"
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

              {/* Email Input */}
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.5rem',
                  fontWeight: 'bold',
                  color: '#ccc'
                }}>
                  Email Address
                </label>
                <input 
                  type="email"
                  name="email"
                  value={formData.email} 
                  onChange={handleInputChange} 
                  placeholder="Enter your email address"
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
                    name="password"
                    value={formData.password} 
                    onChange={handleInputChange} 
                    placeholder="Create a password (min 6 characters)"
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
                    {showPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
              </div>

              {/* Confirm Password Input */}
              <div style={{ marginBottom: '2rem' }}>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.5rem',
                  fontWeight: 'bold',
                  color: '#ccc'
                }}>
                  Confirm Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input 
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    value={formData.confirmPassword} 
                    onChange={handleInputChange} 
                    placeholder="Confirm your password"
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
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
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
                    {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
              </div>

              {/* Register Button */}
              <button 
                type="submit" 
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '1rem',
                  backgroundColor: loading ? '#555' : '#dc2626',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '1.1rem',
                  fontWeight: 'bold',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'background-color 0.3s ease',
                  marginBottom: '1rem'
                }}
                onMouseOver={(e) => !loading && (e.target.style.backgroundColor = '#b91c1c')}
                onMouseOut={(e) => !loading && (e.target.style.backgroundColor = '#dc2626')}
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          ) : (
            /* OTP Verification Form */
            <div>
              <p style={{ 
                textAlign: 'center', 
                marginBottom: '2rem', 
                color: '#ccc',
                fontSize: '1rem'
              }}>
                We sent a 6-digit verification code to<br />
                <strong style={{ color: '#fff' }}>{formData.email}</strong>
              </p>

              <form onSubmit={handleVerifyOTP} style={{ width: '100%' }}>
                <div style={{ marginBottom: '2rem' }}>
                  <label style={{ 
                    display: 'block', 
                    marginBottom: '0.5rem',
                    fontWeight: 'bold',
                    color: '#ccc',
                    textAlign: 'center'
                  }}>
                    Enter Verification Code
                  </label>
                  <input 
                    type="text"
                    value={otp} 
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} 
                    placeholder="000000"
                    maxLength="6"
                    style={{
                      width: '100%',
                      padding: '1rem',
                      border: '2px solid #444',
                      borderRadius: '6px',
                      backgroundColor: '#333',
                      color: '#fff',
                      fontSize: '1.5rem',
                      textAlign: 'center',
                      letterSpacing: '0.5rem',
                      boxSizing: 'border-box',
                      transition: 'border-color 0.3s ease'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#dc2626'}
                    onBlur={(e) => e.target.style.borderColor = '#444'}
                  />
                </div>

                <button 
                  type="submit" 
                  disabled={loading || otp.length !== 6}
                  style={{
                    width: '100%',
                    padding: '1rem',
                    backgroundColor: (loading || otp.length !== 6) ? '#555' : '#dc2626',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '1.1rem',
                    fontWeight: 'bold',
                    cursor: (loading || otp.length !== 6) ? 'not-allowed' : 'pointer',
                    transition: 'background-color 0.3s ease',
                    marginBottom: '1rem'
                  }}
                  onMouseOver={(e) => !loading && otp.length === 6 && (e.target.style.backgroundColor = '#b91c1c')}
                  onMouseOut={(e) => !loading && otp.length === 6 && (e.target.style.backgroundColor = '#dc2626')}
                >
                  {loading ? 'Verifying...' : 'Verify Email'}
                </button>

                <button 
                  type="button" 
                  onClick={handleResendOTP}
                  disabled={loading}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    backgroundColor: 'transparent',
                    color: '#ccc',
                    border: '1px solid #444',
                    borderRadius: '6px',
                    fontSize: '1rem',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseOver={(e) => !loading && (e.target.style.color = '#fff', e.target.style.borderColor = '#666')}
                  onMouseOut={(e) => !loading && (e.target.style.color = '#ccc', e.target.style.borderColor = '#444')}
                >
                  {loading ? 'Sending...' : 'Resend OTP'}
                </button>
              </form>

              <button 
                onClick={() => setStep(1)}
                style={{
                  marginTop: '1rem',
                  background: 'none',
                  border: 'none',
                  color: '#dc2626',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  textDecoration: 'underline',
                  width: '100%'
                }}
              >
                ← Back to Registration
              </button>
            </div>
          )}

          {/* Message Display */}
          {message && (
            <div style={{ 
              marginTop: '1rem',
              padding: '0.75rem',
              borderRadius: '6px',
              backgroundColor: message.includes('successful') || message.includes('sent') ? '#047857' : '#dc2626',
              color: '#fff',
              textAlign: 'center',
              fontSize: '0.9rem'
            }}>
              {message}
            </div>
          )}

          {/* Login Link */}
          <div style={{ 
            textAlign: 'center', 
            marginTop: '2rem',
            color: '#ccc'
          }}>
            Already have an account?{' '}
            <Link 
              to="/login" 
              style={{ 
                color: '#dc2626', 
                textDecoration: 'none',
                fontWeight: 'bold'
              }}
              onMouseOver={(e) => e.target.style.textDecoration = 'underline'}
              onMouseOut={(e) => e.target.style.textDecoration = 'none'}
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
