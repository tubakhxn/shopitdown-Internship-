import React, { useEffect, useState } from 'react';
// Timeline steps (same as OrderTracking)
const TIMELINE_STEPS = [
  { key: 'Ordered', label: 'Ordered', icon: '🛒', color: '#dc2626' },
  { key: 'Processing', label: 'Processing', icon: '⚙️', color: '#dc2626' },
  { key: 'Shipped', label: 'Shipped', icon: '🚚', color: '#dc2626' },
  { key: 'Delivered', label: 'Delivered', icon: '✅', color: '#dc2626' },
];
import { useParams, useNavigate } from 'react-router-dom';

export default function OrderDetails() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refundLoading, setRefundLoading] = useState(false);
  const [refundError, setRefundError] = useState(null);
  const [refundPreview, setRefundPreview] = useState({});
  const [selectedProduct, setSelectedProduct] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchOrder() {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`http://localhost:5000/api/orders/details/${orderId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Order not found or unauthorized');
        const data = await res.json();
        setOrder(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchOrder();
  }, [orderId]);

  if (loading) return <div style={{color:'#fff',background:'#000',padding:'3rem',textAlign:'center',fontSize:'1.5rem',minHeight:'100vh'}}>Loading order details...</div>;
  if (error) return <div style={{color:'#fff',background:'#000',padding:'3rem',textAlign:'center',fontSize:'1.5rem',minHeight:'100vh'}}>Error: {error}</div>;
  if (!order) return null;

  // Dynamic ETA and timeline logic (match OrderTracking)
  let etaDate = null;
  if (order.etaDate) {
    etaDate = new Date(order.etaDate);
  }
  const baseDate = order.timestamp ? new Date(order.timestamp) : new Date();
  let dateStrings = [baseDate, baseDate, baseDate, baseDate];
  if (etaDate && etaDate > baseDate) {
    const totalMs = etaDate.getTime() - baseDate.getTime();
    dateStrings = [
      baseDate,
      new Date(baseDate.getTime() + totalMs / 3),
      new Date(baseDate.getTime() + (2 * totalMs) / 3),
      etaDate,
    ];
  }
  // Preview refund amount for a product
  const handlePreviewRefund = async (productId) => {
    setRefundLoading(true);
    setRefundError(null);
    setSelectedProduct(productId);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/refunds/calculate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ orderId: order._id, productId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to calculate refund');
      setRefundPreview(prev => ({ ...prev, [productId]: data.refundAmount }));
    } catch (err) {
      setRefundError(err.message);
    } finally {
      setRefundLoading(false);
    }
  };

  // Confirm refund for a product
  const handleRefund = async (productId) => {
    setRefundLoading(true);
    setRefundError(null);
    setSelectedProduct(productId);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/refunds`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ orderId: order._id, productId, userId: order.user })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Refund failed');
      setOrder({ ...order, status: 'Refunded' });
      setRefundPreview({});
      setSelectedProduct(null);
    } catch (err) {
      setRefundError(err.message);
    } finally {
      setRefundLoading(false);
    }
  };

  return (
    <div style={{
      minHeight:'100vh',
      background:'#000',
      display:'flex',
      alignItems:'center',
      justifyContent:'center',
      padding:'0',
      margin:'0',
      width:'100vw',
    }}>
      <div style={{
        width:'100%',
        maxWidth:'600px',
        background:'linear-gradient(135deg, #1a0000 0%, #330000 100%)',
        borderRadius:'18px',
        boxShadow:'0 8px 32px rgba(255,0,0,0.25)',
        padding:'2.5rem 2rem',
        border:'2px solid #dc2626',
        color:'#fff',
        fontFamily:'inherit',
      }}>
        <h1 style={{color:'#dc2626',fontSize:'2.2rem',marginBottom:'1.5rem',fontWeight:'bold',letterSpacing:'1px',textAlign:'center',textShadow:'0 2px 8px #000'}}>Order Tracking</h1>
        <div style={{marginBottom:'1.5rem',fontSize:'1.1rem',lineHeight:'1.7'}}>
          {order._id && <div><span style={{color:'#fff',fontWeight:'bold'}}>Order ID:</span> <span style={{color:'#dc2626'}}>{order._id}</span></div>}
          {order.userName && <div><span style={{color:'#fff',fontWeight:'bold'}}>Customer:</span> <span style={{color:'#fff'}}>{order.userName}</span></div>}
          {order.timestamp && !isNaN(new Date(order.timestamp)) && <div><span style={{color:'#fff',fontWeight:'bold'}}>Placed on:</span> {new Date(order.timestamp).toLocaleString()}</div>}
          {order.etaDate && !isNaN(new Date(order.etaDate)) && <div><span style={{color:'#fff',fontWeight:'bold'}}>Estimated Delivery:</span> {new Date(order.etaDate).toLocaleString()}</div>}
          {order.status && <div><span style={{color:'#fff',fontWeight:'bold'}}>Status:</span> <span style={{color:order.status==='Refunded'?'#00e676':'#fff',fontWeight:'bold'}}>{order.status}</span></div>}
          {order.paymentMethod && <div><span style={{color:'#fff',fontWeight:'bold'}}>Payment:</span> {order.paymentMethod}</div>}
          {order.deliveryAddress && typeof order.deliveryAddress === 'object' && order.deliveryAddress.street && <div><span style={{color:'#fff',fontWeight:'bold'}}>Delivery Address:</span> {`${order.deliveryAddress.street}, ${order.deliveryAddress.city}, ${order.deliveryAddress.state}, ${order.deliveryAddress.zip}, ${order.deliveryAddress.country}`}</div>}
          {order.deliveryAddress && typeof order.deliveryAddress === 'string' && order.deliveryAddress.length > 0 && <div><span style={{color:'#fff',fontWeight:'bold'}}>Delivery Address:</span> {order.deliveryAddress}</div>}
        </div>
        {/* Dynamic Timeline - all steps in a single vertical line */}
        <div style={{ margin: '2rem 0', padding: '1rem', background: '#1a0000', borderRadius: 12, boxShadow: '0 2px 8px #dc2626', color: '#fff' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
            {TIMELINE_STEPS.map((step, idx) => (
              <React.Fragment key={step.key}>
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', minHeight: 60, color: step.color, width: '100%' }}>
                  <span style={{ fontSize: 28, marginRight: 16 }}>{step.icon}</span>
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: 'bold', fontSize: 15 }}>{step.label}</span><br />
                    <span style={{ fontSize: 12, color: '#ffb3b3' }}>{dateStrings[idx].toLocaleString()}</span>
                    {idx === 0 && <div style={{ fontSize: 12, color: '#aaa' }}>Your order has been placed.</div>}
                    {idx === 1 && <div style={{ fontSize: 12, color: '#aaa' }}>Your order is being prepared.</div>}
                    {idx === 2 && <div style={{ fontSize: 12, color: '#aaa' }}>Your order is on the way.</div>}
                    {idx === 3 && <div style={{ fontSize: 12, color: '#aaa' }}>Order delivered to your address.</div>}
                  </div>
                </div>
                {idx < TIMELINE_STEPS.length - 1 && (
                  <div style={{ width: 2, height: 32, background: '#dc2626', margin: '0 auto' }}></div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
        <h2 style={{color:'#fff',fontSize:'1.3rem',marginBottom:'1rem',borderBottom:'2px solid #dc2626',paddingBottom:'0.5rem'}}>Items</h2>
        <ul style={{paddingLeft:'1.5rem',marginBottom:'1.5rem'}}>
          {order.items.map((item, idx) => (
            <li key={idx} style={{marginBottom:'0.5rem',color:'#fff',fontWeight:'bold'}}>
              <span style={{color:'#dc2626'}}>{item.name}</span> x {item.quantity} <span style={{color:'#fff',fontWeight:'normal'}}>(₹{item.price} each)</span>
              {item.customizations && Object.keys(item.customizations).length > 0 && (
                <div style={{fontSize:'0.95em',color:'#ffb3b3',marginLeft:'1rem'}}>Custom: {Object.entries(item.customizations).map(([k,v])=>`${k}: ${v}`).join(', ')}</div>
              )}
              <div style={{marginTop:'0.5rem'}}>
                <button
                  style={{background:'#fff',color:'#dc2626',border:'1.5px solid #dc2626',borderRadius:'6px',padding:'0.4rem 1rem',fontWeight:'bold',fontSize:'1rem',cursor:'pointer',marginRight:'0.5rem'}}
                  disabled={refundLoading && selectedProduct === item.productId}
                  onClick={() => handlePreviewRefund(item.productId)}
                >
                  {refundLoading && selectedProduct === item.productId ? 'Checking...' : 'Check Refund Amount'}
                </button>
                {refundPreview[item.productId] !== undefined && (
                  <span style={{color:'#00e676',fontWeight:'bold',marginLeft:'1rem'}}>Refund: ₹{refundPreview[item.productId]}</span>
                )}
                {refundPreview[item.productId] !== undefined && (
                  <button
                    style={{background:'#dc2626',color:'#fff',border:'none',borderRadius:'6px',padding:'0.4rem 1rem',fontWeight:'bold',fontSize:'1rem',cursor:'pointer',marginLeft:'1rem'}}
                    disabled={refundLoading && selectedProduct === item.productId}
                    onClick={() => handleRefund(item.productId)}
                  >
                    {refundLoading && selectedProduct === item.productId ? 'Processing...' : 'Confirm Refund'}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div style={{background:'#1a0000',borderRadius:'10px',padding:'1rem',marginBottom:'1.5rem',border:'1.5px solid #dc2626'}}>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:'0.5rem'}}>
            <span style={{color:'#fff'}}>Subtotal:</span>
            <span style={{color:'#fff'}}>₹{order.subtotal}</span>
          </div>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:'0.5rem'}}>
            <span style={{color:'#fff'}}>Delivery Charges:</span>
            <span style={{color:order.deliveryCharges===0?'#00e676':'#fff'}}>{order.deliveryCharges===0?'FREE':'₹'+order.deliveryCharges}</span>
          </div>
          <div style={{display:'flex',justifyContent:'space-between',fontWeight:'bold',fontSize:'1.2em',marginTop:'0.5rem'}}>
            <span style={{color:'#fff'}}>Total:</span>
            <span style={{color:'#dc2626'}}>₹{order.total}</span>
          </div>
        </div>
        {refundError && <div style={{color:'#ff1744',marginBottom:'0.5rem',fontWeight:'bold',textAlign:'center'}}>{refundError}</div>}
        <div style={{display:'flex',gap:'1rem',marginTop:'1rem',justifyContent:'center'}}>
          <button onClick={()=>navigate('/order-history')} style={{background:'#000',color:'#fff',border:'2px solid #dc2626',borderRadius:'8px',padding:'0.9rem 2rem',fontWeight:'bold',fontSize:'1.1rem',cursor:'pointer',transition:'all 0.2s',boxShadow:'0 2px 8px #dc2626'}}>
            Back to Order History
          </button>
          {order.status !== 'Refunded' && (
            <button onClick={handleRefund} disabled={refundLoading} style={{background:'#dc2626',color:'#fff',border:'none',borderRadius:'8px',padding:'0.9rem 2rem',fontWeight:'bold',fontSize:'1.1rem',cursor:refundLoading?'not-allowed':'pointer',opacity:refundLoading?0.7:1,boxShadow:'0 2px 8px #000'}}>
              {refundLoading ? 'Processing...' : 'Refund'}
            </button>
          )}
          {order.status === 'Refunded' && (
            <span style={{color:'#00e676',fontWeight:'bold',alignSelf:'center',fontSize:'1.1rem'}}>Refunded</span>
          )}
        </div>
      </div>
    </div>
  );
}
