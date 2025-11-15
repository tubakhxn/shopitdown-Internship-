
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Timeline } from 'primereact/timeline';
import 'primereact/resources/themes/arya-orange/theme.css';
import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';

export default function TrackOrder() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [etaDate, setEtaDate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchOrder() {
      setLoading(true);
      try {
        const res = await fetch(`http://localhost:5000/api/orders/details/${orderId}`);
        if (!res.ok) throw new Error('Order not found');
        const data = await res.json();
        setOrder(data);
        // Fetch etaDate from backend
        const etaRes = await fetch(`http://localhost:5000/api/orders/track/eta/${orderId}`);
        if (etaRes.ok) {
          const etaData = await etaRes.json();
          setEtaDate(etaData.etaDate);
        } else {
          setEtaDate(null);
        }
      } catch (err) {
        setError(err.message);
      }
      setLoading(false);
    }
    fetchOrder();
  }, [orderId]);

  if (loading) return <div style={{ color: '#dc2626', textAlign: 'center', marginTop: '2rem' }}>Loading order...</div>;
  if (error) return <div style={{ color: '#dc2626', textAlign: 'center', marginTop: '2rem' }}>{error}</div>;
  if (!order) return null;


  // Timeline events
  const baseDate = new Date(order.timestamp || order.createdAt);
  const events = [
    {
      status: 'Ordered',
      date: baseDate.toLocaleString(),
      icon: 'pi pi-shopping-cart',
      color: '#dc2626',
      content: (
        <div>
          <div style={{ fontWeight: 'bold', fontSize: 18, color: '#222' }}>Ordered</div>
          <div style={{ color: '#888', fontSize: 14 }}>{baseDate.toLocaleString()}</div>
          <div style={{ marginTop: 8, color: '#444' }}>Your order has been placed.</div>
        </div>
      )
    },
    {
      status: 'Processing',
      date: new Date(baseDate.getTime() + 6 * 60 * 60 * 1000).toLocaleString(),
      icon: 'pi pi-cog',
      color: '#dc2626',
      content: (
        <div>
          <div style={{ fontWeight: 'bold', fontSize: 18, color: '#222' }}>Processing</div>
          <div style={{ color: '#888', fontSize: 14 }}>{new Date(baseDate.getTime() + 6 * 60 * 60 * 1000).toLocaleString()}</div>
          <div style={{ marginTop: 8, color: '#444' }}>Your order is being prepared.</div>
        </div>
      )
    },
    {
      status: 'Shipped',
      date: new Date(baseDate.getTime() + 24 * 60 * 60 * 1000).toLocaleString(),
      icon: 'pi pi-truck',
      color: '#dc2626',
      content: (
        <div>
          <div style={{ fontWeight: 'bold', fontSize: 18, color: '#222' }}>Shipped</div>
          <div style={{ color: '#888', fontSize: 14 }}>{new Date(baseDate.getTime() + 24 * 60 * 60 * 1000).toLocaleString()}</div>
          <div style={{ marginTop: 8, color: '#444' }}>Your order is on the way.</div>
        </div>
      )
    },
    {
      status: 'Delivered',
      date: new Date(baseDate.getTime() + 2 * 24 * 60 * 60 * 1000).toLocaleString(),
      icon: 'pi pi-check-circle',
      color: '#dc2626',
      content: (
        <div>
          <div style={{ fontWeight: 'bold', fontSize: 18, color: '#222' }}>Delivered</div>
          <div style={{ color: '#888', fontSize: 14 }}>{new Date(baseDate.getTime() + 2 * 24 * 60 * 60 * 1000).toLocaleString()}</div>
          <div style={{ marginTop: 8, color: '#444' }}>Order delivered to your address.</div>
        </div>
      )
    }
  ];

  // Determine active index based on order.orderStatus
  const statusIndex = ['Ordered', 'Processing', 'Shipped', 'Delivered', 'Refunded'].indexOf(order.orderStatus || 'Ordered');

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #fff 0%, #ffeaea 100%)', padding: '2rem' }}>
      <div style={{ maxWidth: 700, margin: '0 auto', background: '#fff', borderRadius: 16, boxShadow: '0 4px 24px rgba(220,38,38,0.10)', padding: '2rem' }}>
        <h1 style={{ color: '#dc2626', textAlign: 'center', marginBottom: 24 }}>Track Your Order</h1>
        <div style={{ textAlign: 'center', marginBottom: 16, color: '#dc2626' }}>
          <strong>Order ID:</strong> {order._id}<br />
          <strong>Placed on:</strong> {new Date(order.timestamp).toLocaleString()}<br />
          <strong>Estimated Delivery:</strong> <span>{etaDate ? new Date(etaDate).toLocaleDateString() : 'N/A'}</span>
        </div>
        <Timeline value={events} align="alternate" marker={(item) => (
          <span className={item.icon} style={{ fontSize: 24, color: '#dc2626', background: '#fff', borderRadius: '50%', padding: 8, border: `2px solid #dc2626` }}></span>
        )} content={(item) => (
          <div style={{ color: '#dc2626' }}>{item.content}</div>
        )} activeIndex={statusIndex} style={{ marginBottom: 32 }} />
        <div style={{ marginTop: 32 }}>
          <h3 style={{ color: '#dc2626', marginBottom: 8 }}>Items</h3>
          {order.items.map((item, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', background: idx % 2 === 0 ? '#fff0f0' : '#fff', borderRadius: 8, padding: 12, marginBottom: 8 }}>
              <img src={item.image || '/images/header.jpg'} alt={item.name} style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 8, marginRight: 16, border: '2px solid #dc2626' }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 'bold', fontSize: 16, color: '#dc2626' }}>{item.name}</div>
                <div style={{ color: '#dc2626', fontWeight: 'bold' }}>₹{item.price} × {item.quantity}</div>
                {item.customizations && Object.keys(item.customizations).length > 0 && (
                  <div style={{ fontSize: 13, color: '#dc2626' }}>Customizations: {Object.entries(item.customizations).map(([k, v]) => `${k}: ${v}`).join(', ')}</div>
                )}
              </div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <span style={{ color: '#dc2626' }}>Status: </span>
          <span style={{ color: order.orderStatus === 'Refunded' ? '#dc2626' : '#222', fontWeight: 'bold' }}>{order.orderStatus || 'Ordered'}</span>
        </div>
        {/* Refund Button Logic */}
        {(() => {
          const createdAt = new Date(order.createdAt || order.timestamp);
          const now = new Date();
          const diffDays = (now - createdAt) / (1000 * 60 * 60 * 24);
          const canRefund = order.orderStatus !== 'Refunded' && diffDays <= 7;
          if (order.orderStatus === 'Refunded') return null;
          return (
            <div style={{ marginTop: 24, textAlign: 'center' }}>
              <button
                disabled={!canRefund}
                style={{
                  background: canRefund ? '#dc2626' : '#ccc',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  padding: '12px 28px',
                  fontWeight: 'bold',
                  fontSize: 16,
                  cursor: canRefund ? 'pointer' : 'not-allowed',
                  boxShadow: '0 2px 8px rgba(220,38,38,0.15)',
                  marginTop: 8
                }}
                onClick={async () => {
                  if (!canRefund) return;
                  try {
                    const res = await fetch(`http://localhost:5000/api/orders/refund/${order._id}`, {
                      method: 'POST'
                    });
                    const data = await res.json();
                    if (data.success) {
                      alert('Refund successful!');
                      setOrder({ ...order, orderStatus: 'Refunded' });
                    } else {
                      alert(data.error || 'Refund failed.');
                    }
                  } catch (err) {
                    alert('Refund failed.');
                  }
                }}
              >
                {canRefund ? 'Request Refund' : 'Refund Unavailable'}
              </button>
              <div style={{ color: '#dc2626', fontSize: 13, marginTop: 8 }}>
                Refunds are only allowed within 7 days of order placement.
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
