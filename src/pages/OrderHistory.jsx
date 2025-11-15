import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { setCartItems } from '../redux/cartSyncSlice';
import { useNavigate } from 'react-router-dom';

export default function OrderHistory({ onReorder }) {
  const [orders, setOrders] = useState([]);
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    // Protected route: check if user is logged in
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!token || !user?.email) {
      navigate('/login');
      return;
    }
    // Fetch order history from backend using email
    const fetchOrders = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`http://localhost:5000/api/orders/${user.email}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Failed to fetch orders');
        const data = await res.json();
        setOrders(data);
      } catch (err) {
        setError('Could not load order history.');
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [navigate]);

  return (
    <div style={{ padding: '2rem', background: '#fff', color: '#222', borderRadius: 8, minWidth: 350 }}>
      <h2 style={{ marginBottom: '1rem' }}>Order History</h2>
      {loading ? (
        <p>Loading...</p>
      ) : error ? (
        <p style={{ color: 'red' }}>{error}</p>
      ) : orders.length === 0 ? (
        <p>No previous orders found.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {orders.map(order => (
            <li key={order._id} style={{ marginBottom: '1.5rem', borderBottom: '1px solid #eee', paddingBottom: '1rem' }}>
              <div style={{ fontWeight: 'bold' }}>Order #{order._id}</div>
              <div>Date: {new Date(order.createdAt).toLocaleString()}</div>
              <div>Total: ₹{order.total}</div>
              <div style={{ color: order.orderStatus === 'Refunded' ? '#dc2626' : '#222', fontWeight: 'bold', marginTop: 4 }}>
                Status: {order.orderStatus === 'Refunded' ? 'Refunded' : (order.orderStatus || 'Active')}
              </div>
              <ul style={{ margin: '0.5rem 0 0 1rem', padding: 0 }}>
                {order.items.map(item => (
                  <li key={item._id}>
                    {item.name} x{item.quantity} (₹{item.price})
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <button
                  onClick={async () => {
                    // ...existing reorder logic...
                    let currentCart = [];
                    try {
                      const token = localStorage.getItem('token');
                      if (token) {
                        const res = await fetch('http://localhost:5000/api/cart', {
                          headers: { 'Authorization': `Bearer ${token}` }
                        });
                        if (res.ok) {
                          const data = await res.json();
                          currentCart = Array.isArray(data.items) ? data.items : [];
                        }
                      } else {
                        currentCart = JSON.parse(localStorage.getItem('cartItems') || '[]');
                      }
                    } catch {}
                    const mergeItems = (cart, itemsToAdd) => {
                      const merged = [...cart];
                      for (const newItem of itemsToAdd) {
                        const idx = merged.findIndex(
                          item => item._id === newItem._id && JSON.stringify(item.custom || {}) === JSON.stringify(newItem.customizations || newItem.custom || {})
                        );
                        if (idx !== -1) {
                          merged[idx].quantity = (merged[idx].quantity || 1) + (newItem.quantity || 1);
                        } else {
                          merged.push({ ...newItem, quantity: newItem.quantity || 1, custom: newItem.customizations || newItem.custom || {} });
                        }
                      }
                      return merged;
                    };
                    const mergedCart = mergeItems(currentCart, order.items);
                    dispatch(setCartItems(mergedCart));
                    const token = localStorage.getItem('token');
                    if (token) {
                      await fetch('http://localhost:5000/api/cart', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify({ items: mergedCart })
                      });
                    } else {
                      localStorage.setItem('cartItems', JSON.stringify(mergedCart));
                    }
                    navigate('/cart');
                  }}
                  style={{ background: '#dc2626', color: 'white', border: 'none', borderRadius: 4, padding: '0.5rem 1rem', cursor: 'pointer', fontWeight: 'bold' }}>
                  Reorder
                </button>
                {order.orderStatus !== 'Refunded' && (
                  <button
                    onClick={() => navigate(`/order-details/${order._id}`)}
                    style={{ background: '#1976d2', color: 'white', border: 'none', borderRadius: 4, padding: '0.5rem 1rem', cursor: 'pointer', fontWeight: 'bold' }}>
                    Track Order
                  </button>
                )}
                {/* Refund button logic */}
                {order.orderStatus !== 'Refunded' && (() => {
                  const orderDate = order.timestamp ? new Date(order.timestamp) : (order.createdAt ? new Date(order.createdAt) : null);
                  if (!orderDate) return null;
                  const now = new Date();
                  const diffDays = (now - orderDate) / (1000 * 60 * 60 * 24);
                  if (diffDays <= 7) {
                    return (
                      <button
                        style={{ background: '#fbbf24', color: '#222', border: 'none', borderRadius: 4, padding: '0.5rem 1rem', cursor: 'pointer', fontWeight: 'bold' }}
                        onClick={async () => {
                          const token = localStorage.getItem('token');
                          try {
                            const res = await fetch(`http://localhost:5000/api/orders/refund/${order._id}`, {
                              method: 'POST',
                              headers: token ? { 'Authorization': `Bearer ${token}` } : {}
                            });
                            const data = await res.json();
                            if (res.ok && data.success) {
                              // Update order status in UI
                              setOrders(orders => orders.map(o => o._id === order._id ? { ...o, orderStatus: 'Refunded' } : o));
                              alert('Refund successful!');
                            } else {
                              alert(data.error || 'Refund failed');
                            }
                          } catch (err) {
                            alert('Refund failed');
                          }
                        }}
                      >
                        Refund
                      </button>
                    );
                  }
                  return null;
                })()}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
//query call based on gmailid, bring data from backend , display the order history
//bring protected routes else no access   
//add reorder functionality to reorder the same items

