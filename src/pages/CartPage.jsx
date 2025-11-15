// Timeline component for order status
function OrderTimeline({ status, timestamp }) {
  // Define steps and icons
  const steps = [
    { key: 'Ordered', label: 'Ordered', icon: '🛒', color: '#dc2626' },
    { key: 'Processing', label: 'Processing', icon: '⚙️', color: '#dc2626' },
    { key: 'Shipped', label: 'Shipped', icon: '🚚', color: '#dc2626' },
    { key: 'Delivered', label: 'Delivered', icon: '✅', color: '#dc2626' },
  ];
  // Find current step index
  const currentIdx = steps.findIndex(s => s.key === status) !== -1 ? steps.findIndex(s => s.key === status) : 0;
  // Calculate dates for each step
  const baseDate = timestamp ? new Date(timestamp) : new Date();
  const dateStrings = [
    baseDate,
    new Date(baseDate.getTime() + 6 * 60 * 60 * 1000), // +6h
    new Date(baseDate.getTime() + 24 * 60 * 60 * 1000), // +1d
    new Date(baseDate.getTime() + 2 * 24 * 60 * 60 * 1000), // +2d
  ];
  return (
    <div style={{ margin: '2rem 0', padding: '1rem', background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(220,38,38,0.08)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        {steps.map((step, idx) => (
          <div key={step.key} style={{ flex: 1, textAlign: 'center', color: idx <= currentIdx ? step.color : '#bbb' }}>
            <div style={{ fontSize: 32, marginBottom: 4 }}>{step.icon}</div>
            <div style={{ fontWeight: 'bold', fontSize: 16 }}>{step.label}</div>
            <div style={{ fontSize: 12, margin: '4px 0', color: '#888' }}>{dateStrings[idx].toLocaleString()}</div>
            {idx < steps.length - 1 && (
              <div style={{ height: 4, background: idx < currentIdx ? step.color : '#eee', margin: '8px 0', borderRadius: 2 }}></div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
import React, { useEffect, useState, useMemo, useRef } from 'react';
// For debounce
function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useDispatch, useSelector, shallowEqual } from 'react-redux';
import { useNavigate } from 'react-router-dom';

// ...other imports...
import ChatIcon from '../components/ChatIcon';

import { clearCart, updateQuantity, removeFromCart, fetchUserCart, saveUserCart, setCartItems } from '../redux/cartSyncSlice';
// Razorpay script loader
function loadRazorpayScript(src) {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CartPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  // Cart state from Redux, memoized with shallowEqual to avoid rerender warning
  const cartItems = useSelector(
    (state) => (state.cart && Array.isArray(state.cart.items) ? state.cart.items : []),
    shallowEqual
  );
  // Memoized cart count (sum of quantities)
  const cartCount = useMemo(() => Array.isArray(cartItems) ? cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0) : 0, [cartItems]);
  // Local state for order/receipt/thank you
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  const [showThankYou, setShowThankYou] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // Address, delivery type, and card form state
  const [address, setAddress] = useState({
    name: '',
    street: '',
    city: '',
    state: '',
    zip: '',
    country: '',
  });
  // Autocomplete state for city, state, country
  const [cityOptions, setCityOptions] = useState([]);
  const [stateOptions, setStateOptions] = useState([]);
  const [countryOptions, setCountryOptions] = useState([]);
  const [showCityOptions, setShowCityOptions] = useState(false);
  const [showStateOptions, setShowStateOptions] = useState(false);
  const [showCountryOptions, setShowCountryOptions] = useState(false);
  const LOCATIONIQ_TOKEN = 'pk.f86524c987bdc4def1bcf0abe18c7b43';
  const [deliveryType, setDeliveryType] = useState('standard');
  // OpenRouteService/Leaflet for address preview and ETA
  const COMPANY_LOCATION = { lat: 23.1925, lng: 72.6282 };
  const ORS_API_KEY = 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjQzYWFhNTI1YzM3MTRkNmVhNTNjOTE5MTcwOWE0OTNjIiwiaCI6Im11cm11cjY0In0=';
  const [userLatLng, setUserLatLng] = useState(null);
  const [routeGeo, setRouteGeo] = useState(null);
  const [distance, setDistance] = useState(null);
  const [duration, setDuration] = useState(null);
  const [etaDate, setEtaDate] = useState(null);
  const [etaError, setEtaError] = useState("");
  const [addressError, setAddressError] = useState("");
  const autocompleteCache = useRef({});
  // Fix default marker icon issue in Leaflet
  useEffect(() => {
    if (L && L.Icon && L.Icon.Default) {
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });
    }
  }, []);
  // Show map and calculate ETA when address changes
  useEffect(() => {
    setEtaError("");
    setDistance(null);
    setDuration(null);
    setEtaDate(null);
    if (!address.street || !address.city || !address.state || !address.zip || !address.country) return;
    // Use coordinates from city autocomplete if available
    let userLoc = userLatLng;
    if (!userLoc || !userLoc.lat || !userLoc.lng) {
      // Fallback: Geocode user address using LocationIQ
      const addr = `${address.street}, ${address.city}, ${address.state}, ${address.zip}, ${address.country}`;
      fetch(`https://us1.locationiq.com/v1/search?key=${LOCATIONIQ_TOKEN}&q=${encodeURIComponent(addr)}&format=json`)
        .then(res => {
          if (res.status === 429) throw new Error("Address lookup limit reached. Please try again later.");
          return res.json();
        })
        .then(data => {
          if (data && data.length > 0) {
            userLoc = { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
            setUserLatLng(userLoc);
            fetchRoute(userLoc);
          } else {
            setEtaError("Address not found. Please check your input.");
          }
        })
        .catch(e => setEtaError(e.message));
    } else {
      fetchRoute(userLoc);
    }
    function fetchRoute(userLoc) {
      if (!userLoc || isNaN(userLoc.lat) || isNaN(userLoc.lng)) {
        setEtaError("Invalid address coordinates.");
        return;
      }
      fetch('https://api.openrouteservice.org/v2/directions/driving-car/geojson', {
        method: 'POST',
        headers: {
          'Authorization': ORS_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          coordinates: [
            [COMPANY_LOCATION.lng, COMPANY_LOCATION.lat],
            [userLoc.lng, userLoc.lat],
          ],
        }),
      })
        .then(res => {
          if (!res.ok) throw new Error("Failed to calculate route. Please check address.");
          return res.json();
        })
        .then(routeData => {
          if (routeData && routeData.features && routeData.features[0]) {
            setRouteGeo(routeData.features[0].geometry);
            const props = routeData.features[0].properties.summary;
            setDistance((props.distance / 1000).toFixed(1) + ' km');
            setDuration(Math.round(props.duration / 60) + ' min');
            // ETA logic
            let hours = Math.ceil(props.duration / 3600);
            if (cartItems.length > 3) hours += 12;
            if (deliveryType === 'express') hours = Math.max(8, hours);
            else hours = Math.max(24, hours);
            const d = new Date();
            d.setHours(d.getHours() + hours);
            setEtaDate(d);
          } else {
            setEtaError("Route not found. Try a different address.");
          }
        })
        .catch(e => setEtaError(e.message));
    }
  }, [address, cartItems.length, deliveryType, userLatLng]);

  // Autocomplete handlers
  const fetchCitySuggestions = debounce((input) => {
    if (!input) return setCityOptions([]);
    if (autocompleteCache.current[input]) {
      setCityOptions(autocompleteCache.current[input]);
      return;
    }
    fetch(`https://us1.locationiq.com/v1/autocomplete?key=${LOCATIONIQ_TOKEN}&q=${encodeURIComponent(input)}&limit=5&dedupe=1&tag=place:city`)
      .then(res => {
        if (res.status === 429) throw new Error("City lookup limit reached. Try later.");
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data)) {
          autocompleteCache.current[input] = data;
          setCityOptions(data);
        } else setCityOptions([]);
      })
      .catch(e => setAddressError(e.message));
  }, 400);
  const fetchStateSuggestions = debounce((input) => {
    if (!input) return setStateOptions([]);
    if (autocompleteCache.current[input]) {
      setStateOptions(autocompleteCache.current[input]);
      return;
    }
    fetch(`https://us1.locationiq.com/v1/autocomplete?key=${LOCATIONIQ_TOKEN}&q=${encodeURIComponent(input)}&limit=5&dedupe=1&tag=place:state`)
      .then(res => {
        if (res.status === 429) throw new Error("State lookup limit reached. Try later.");
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data)) {
          autocompleteCache.current[input] = data;
          setStateOptions(data);
        } else setStateOptions([]);
      })
      .catch(e => setAddressError(e.message));
  }, 400);
  const fetchCountrySuggestions = debounce((input) => {
    if (!input) return setCountryOptions([]);
    if (autocompleteCache.current[input]) {
      setCountryOptions(autocompleteCache.current[input]);
      return;
    }
    fetch(`https://us1.locationiq.com/v1/autocomplete?key=${LOCATIONIQ_TOKEN}&q=${encodeURIComponent(input)}&limit=5&dedupe=1&tag=place:country`)
      .then(res => {
        if (res.status === 429) throw new Error("Country lookup limit reached. Try later.");
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data)) {
          autocompleteCache.current[input] = data;
          setCountryOptions(data);
        } else setCountryOptions([]);
      })
      .catch(e => setAddressError(e.message));
  }, 400);
  const [card, setCard] = useState({
    number: '',
    expiry: '',
    cvc: '',
  });
  const [showCardForm, setShowCardForm] = useState(false);
  // Calculate subtotal, delivery, total
  const subtotal = cartItems.reduce((sum, item) => sum + (item.actualPrice || item.price || item.basePrice || 0) * (item.quantity || 1), 0);
  const deliveryCharges = subtotal > 1000 || subtotal === 0 ? 0 : 49;
  const total = subtotal + deliveryCharges;

  // Handlers for cart item changes
  const handleQuantityChange = (id, newQty) => {
    if (newQty < 1) return;
    dispatch(updateQuantity({ id, quantity: newQty }));
    // Always sync to backend if logged in
    setTimeout(() => {
      const token = localStorage.getItem('token');
      if (token) {
        const updatedCart = cartItems.map(item =>
          item._id === id ? { ...item, quantity: newQty } : item
        );
        dispatch(saveUserCart(updatedCart));
      } else {
        localStorage.setItem('cartItems', JSON.stringify(cartItems.map(item =>
          item._id === id ? { ...item, quantity: newQty } : item
        )));
      }
    }, 0);
  };
  const handleRemoveItem = (id) => {
    dispatch(removeFromCart(id));
    setTimeout(() => {
      const token = localStorage.getItem('token');
      if (token) {
        const updatedCart = cartItems.filter(item => item._id !== id);
        dispatch(saveUserCart(updatedCart));
      } else {
        localStorage.setItem('cartItems', JSON.stringify(cartItems.filter(item => item._id !== id)));
      }
    }, 0);
  };
  const handleClearCart = () => {
    dispatch(clearCart());
    setTimeout(() => {
      const token = localStorage.getItem('token');
      if (token) {
        dispatch(saveUserCart([]));
      }
      localStorage.setItem('cartItems', '[]');
    }, 0);
  };

  // On mount, fetch cart from backend if logged in, and sync local cart if needed
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // If local cart has items, merge them into backend cart
      const localCart = JSON.parse(localStorage.getItem('cartItems') || '[]');
      if (localCart.length > 0) {
        // Save local cart to backend, then fetch latest from backend
        dispatch(saveUserCart(localCart)).then(() => {
          dispatch(fetchUserCart());
        });
      } else {
        // Just fetch from backend
        dispatch(fetchUserCart());
      }
    } else {
      // If not logged in, keep using local cart
      const localCart = JSON.parse(localStorage.getItem('cartItems') || '[]');
      dispatch(setCartItems(localCart));
    }
  }, [dispatch]);

  // On logout, clear local cart and Redux cart
  useEffect(() => {
    const handleLogout = () => {
      dispatch(clearCart());
      localStorage.setItem('cartItems', '[]');
    };
    window.addEventListener('logout', handleLogout);
    return () => window.removeEventListener('logout', handleLogout);
  }, [dispatch]);
  // Print receipt handler (dummy)
  const printReceipt = () => {
    window.print();
  };
  // Razorpay payment handler
  const handleRazorpayPayment = async () => {
    if (cartItems.length === 0) {
      alert('Your cart is empty!');
      return;
    }
    // Validate address for Razorpay too
    if (!address.name || !address.street || !address.city || !address.state || !address.zip || !address.country) {
      alert('Please fill in all address fields.');
      return;
    }
    setIsLoading(true);
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const token = localStorage.getItem('token');
    // Try to create Razorpay order on backend
    let orderRes;
    let orderData;
    try {
      orderRes = await fetch('http://localhost:5000/api/create-razorpay-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: total * 100, // Razorpay expects paise
          currency: 'INR',
          receipt: 'order_rcptid_' + Math.floor(Math.random() * 1000000),
          userEmail: user.email,
          userName: user.name
        })
      });
      orderData = await orderRes.json();
    } catch (err) {
      orderData = { error: 'Failed to connect to payment gateway.' };
    }
    // If Razorpay is not configured or fails, fallback to email order
    if (!orderData || orderData.error || !orderData.id) {
      alert('Razorpay is not available. Placing order and sending confirmation email instead.');
      // Place order via email flow
      try {
        // Force fresh etaDate calculation
        let hours = 24;
        if (cartItems.length > 3) hours += 12;
        if (deliveryType === 'express') hours = Math.max(8, hours);
        else hours = Math.max(24, hours);
        const freshEta = new Date();
        freshEta.setHours(freshEta.getHours() + hours);
        const orderPayload = {
          userId: user._id,
          userEmail: user.email,
          userName: user.name,
          items: cartItems.map(item => ({
            productId: item._id,
            name: item.name,
            price: item.actualPrice || item.price || item.basePrice || 0,
            quantity: item.quantity || 1,
            customizations: item.custom || {},
          })),
          subtotal,
          deliveryCharges,
          total,
          paymentMethod: 'Email Confirmation',
          deliveryAddress: address, // Use address object
          etaDate: freshEta.toISOString(),
          userLatLng: userLatLng,
          timestamp: new Date().toISOString()
        };
        const res = await fetch('http://localhost:5000/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(orderPayload)
        });
        if (!res.ok) throw new Error('Failed to place order');
        const orderData = await res.json();
        setReceiptData(orderData);
        setShowReceipt(true);
        // Clear cart both locally and on backend
        dispatch(clearCart());
        dispatch(saveUserCart([]));
        localStorage.setItem('cartItems', '[]');
      } catch (err) {
        alert('Failed to place order. Please try again.');
      }
      setIsLoading(false);
      return;
    }
    // If Razorpay order created, proceed with payment
    const loaded = await loadRazorpayScript('https://checkout.razorpay.com/v1/checkout.js');
    if (!loaded) {
      alert('Failed to load payment gateway.');
      setIsLoading(false);
      return;
    }
    const options = {
      key: 'rzp_test_sQtSCp2qScsd3V', // Razorpay Key ID for tubak2907@gmail.com
      amount: orderData.amount,
      currency: orderData.currency,
      name: 'Fashion Store',
      description: 'Order Payment',
      order_id: orderData.id,
      handler: async function (response) {
        // On payment success, place order and send email
        try {
          // Force fresh etaDate calculation
          let hours = 24;
          if (cartItems.length > 3) hours += 12;
          if (deliveryType === 'express') hours = Math.max(8, hours);
          else hours = Math.max(24, hours);
          const freshEta = new Date();
          freshEta.setHours(freshEta.getHours() + hours);
          const orderPayload = {
            userId: user._id,
            userEmail: user.email,
            userName: user.name,
            items: cartItems.map(item => ({
              productId: item._id,
              name: item.name,
              price: item.actualPrice || item.price || item.basePrice || 0,
              quantity: item.quantity || 1,
              customizations: item.custom || {},
            })),
            subtotal,
            deliveryCharges,
            total,
            paymentMethod: 'Razorpay',
            deliveryAddress: address, // Use address object
            etaDate: freshEta.toISOString(),
            userLatLng: userLatLng,
            timestamp: new Date().toISOString()
          };
          const res = await fetch('http://localhost:5000/api/orders', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(orderPayload)
          });
          if (!res.ok) throw new Error('Failed to place order');
          const orderData = await res.json();
          setReceiptData(orderData);
          setShowReceipt(true);
          // Clear cart both locally and on backend
          dispatch(clearCart());
          dispatch(saveUserCart([]));
          localStorage.setItem('cartItems', '[]');
        } catch (err) {
          alert('Failed to place order. Please try again.');
        }
        setIsLoading(false);
      }
    };
    // Open Razorpay payment window
    const rzp = new window.Razorpay(options);
    rzp.open();
    setIsLoading(false);
  };

  // Handle checkout: save order to backend for the logged-in user
  const handleCheckout = async () => {
    if (cartItems.length === 0) {
      alert('Your cart is empty!');
      return;
    }
    // Validate address
    if (!address.name || !address.street || !address.city || !address.state || !address.zip || !address.country) {
      alert('Please fill in all address fields.');
      return;
    }
    // Validate card (just require all fields, no real check)
    if (!card.number || !card.expiry || !card.cvc) {
      alert('Please fill in all card details.');
      return;
    }
    setIsLoading(true);
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const token = localStorage.getItem('token');
    try {
      // Save order to backend
      // Force fresh etaDate calculation
      let hours = 24;
      if (cartItems.length > 3) hours += 12;
      if (deliveryType === 'express') hours = Math.max(8, hours);
      else hours = Math.max(24, hours);
      const freshEta = new Date();
      freshEta.setHours(freshEta.getHours() + hours);
      const orderPayload = {
        userId: user._id,
        email: user.email,
        userName: user.name,
        items: cartItems.map(item => ({
          productId: item._id,
          name: item.name,
          price: item.actualPrice || item.price || item.basePrice || 0,
          quantity: item.quantity || 1,
          customizations: item.custom || {},
        })),
        subtotal,
        deliveryCharges,
        total,
        paymentMethod: 'Card Payment',
        deliveryAddress: address, // Store full address object
        etaDate: freshEta.toISOString(),
        userLatLng: userLatLng,
        cardDetails: card, // For demo only, not secure
        timestamp: new Date().toISOString()
      };
      const res = await fetch('http://localhost:5000/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(orderPayload)
      });
      if (!res.ok) throw new Error('Failed to place order');
      const orderData = await res.json();
      if (orderData.emailStatus && !orderData.emailStatus.success) {
        alert('Order placed, but confirmation email was not sent: ' + (orderData.emailStatus.error || 'Unknown error'));
      }
      setReceiptData(orderData);
      setShowReceipt(true);
      // Clear cart both locally and on backend
      dispatch(clearCart());
      dispatch(saveUserCart([]));
      localStorage.setItem('cartItems', '[]');
    } catch (err) {
      alert('Failed to place order. Please try again.');
    }
    setIsLoading(false);
  };

  // Show receipt if checkout is complete
  if (showReceipt && receiptData) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {/* Parent wrapper for receipt */}
        <div style={{ width: '100%' }}>
          <div style={{
            background: 'white',
            maxWidth: '800px',
            margin: '0 auto',
            borderRadius: '12px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
            overflow: 'hidden'
          }}>
            <div style={{
              background: '#333',
              color: 'white',
              padding: '2rem',
              textAlign: 'center'
            }}>
              <h1 style={{ margin: 0, fontSize: '2rem' }}>🎉 Order Successful!</h1>
              <p style={{ margin: '0.5rem 0 0 0', opacity: 0.9 }}>Thank you for your purchase</p>
            </div>
            <div style={{ padding: '2rem' }}>
              <div style={{
                background: '#f8f9fa',
                padding: '1.5rem',
                borderRadius: '8px',
                marginBottom: '2rem'
              }}>
                <h3 style={{ margin: '0 0 1rem 0', color: '#333' }}>Order Details</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <strong>Order ID:</strong> {receiptData._id || receiptData.orderId}<br />
                    <strong>Date:</strong> {new Date(receiptData.timestamp).toLocaleDateString()}<br />
                    <strong>Customer:</strong> {receiptData.userName || receiptData.customerInfo?.name}
                  </div>
                  <div>
                    <strong>Payment:</strong> {receiptData.paymentMethod}<br />
                    <strong>Delivery:</strong> {receiptData.deliveryAddress && typeof receiptData.deliveryAddress === 'object'
                      ? `${receiptData.deliveryAddress.name}, ${receiptData.deliveryAddress.street}, ${receiptData.deliveryAddress.city}, ${receiptData.deliveryAddress.state}, ${receiptData.deliveryAddress.zip}, ${receiptData.deliveryAddress.country}`
                      : receiptData.deliveryAddress}<br />
                    <strong>Email:</strong> {receiptData.userEmail || receiptData.customerInfo?.email}
                  </div>
                </div>
              </div>
              {/* Order Timeline */}
              <OrderTimeline status={receiptData.status || 'Ordered'} timestamp={receiptData.timestamp} />
              {/* Estimated Delivery Date (dynamic, from etaDate) */}
              <div style={{ margin: '1rem 0', color: '#dc2626', fontWeight: 'bold', fontSize: '1.1rem', textAlign: 'center' }}>
                Estimated delivery date: {receiptData.etaDate ? new Date(receiptData.etaDate).toLocaleString() : 'Calculating...'}
              </div>
              <h3 style={{ color: '#333', marginBottom: '1rem' }}>Items Purchased</h3>
              <div style={{ marginBottom: '2rem' }}>
                {receiptData.items.map((item, index) => (
                  <div key={index} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem',
                    background: index % 2 === 0 ? '#f8f9fa' : 'white',
                    borderRadius: '8px',
                    marginBottom: '0.5rem'
                  }}>
                    <div>
                      <strong>{item.name}</strong><br />
                      <small style={{ color: '#666' }}>
                        Customizations: {item.customizations && typeof item.customizations === 'object' ? Object.entries(item.customizations).map(([k, v]) => `${k}: ${v}`).join(', ') : item.customizations}
                      </small>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div>₹{typeof item.price === 'number' ? item.price.toFixed(2) : '0.00'} × {item.quantity}</div>
                      <strong>₹{typeof item.price === 'number' && typeof item.quantity === 'number' ? (item.price * item.quantity).toFixed(2) : '0.00'}</strong>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{
                background: '#f8f9fa',
                padding: '1.5rem',
                borderRadius: '8px',
                marginBottom: '2rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span>Subtotal ({receiptData.items.length} items):</span>
                  <span>₹{typeof receiptData.subtotal === 'number' ? receiptData.subtotal.toFixed(2) : '0.00'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span>Delivery Charges:</span>
                  <span style={{ color: receiptData.deliveryCharges === 0 ? 'green' : 'inherit' }}>
                    {receiptData.deliveryCharges === 0 ? 'FREE' : '₹' + (typeof receiptData.deliveryCharges === 'number' ? receiptData.deliveryCharges.toFixed(2) : '0.00')}
                  </span>
                </div>
                {receiptData.deliveryCharges === 0 && (
                  <div style={{ textAlign: 'right', color: 'green', fontSize: '0.9em', marginBottom: '0.5rem' }}>
                    Free delivery on orders above ₹1000!
                  </div>
                )}
                <hr style={{ margin: '1rem 0', border: 'none', borderTop: '2px solid #333' }} />
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  fontSize: '1.2em', 
                  fontWeight: 'bold' 
                }}>
                  <span>TOTAL AMOUNT:</span>
                  <span>₹{typeof receiptData.total === 'number' ? receiptData.total.toFixed(2) : '0.00'}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <button
                  onClick={printReceipt}
                  style={{
                    background: '#333',
                    color: 'white',
                    border: 'none',
                    padding: '1rem 2rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 'bold'
                  }}
                >
                  🖨️ Print Receipt
                </button>
                <button
                  onClick={() => {
                    setShowReceipt(false);
                    setShowThankYou(true);
                  }}
                  style={{
                    background: '#667eea',
                    color: 'white',
                    border: 'none',
                    padding: '1rem 2rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 'bold'
                  }}
                >
                  Continue Shopping
                </button>
                {/* Track Order button */}
                <button
                  onClick={() => {
                    setShowReceipt(false);
                    navigate(`/order-details/${receiptData._id || receiptData.orderId}`);
                  }}
                  style={{
                    background: '#1976d2',
                    color: 'white',
                    border: 'none',
                    padding: '1rem 2rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 'bold'
                  }}
                >
                  Track Order
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  // ...removed stray style block...


  // Show thank you message
  if (showThankYou) {
    // Redirect to order history after thank you
    useEffect(() => {
      const timer = setTimeout(() => {
        navigate('/order-history');
      }, 1500);
      return () => clearTimeout(timer);
    }, [navigate]);
    return (
      <div style={{ 
        minHeight: '100vh', 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        color: 'white'
      }}>
        <div>
          <h1 style={{ fontSize: '3rem', margin: '0 0 1rem 0' }}></h1>
          <h2 style={{ margin: '0 0 1rem 0' }}>Thank You for Your Order!</h2>
          <p style={{ fontSize: '1.2rem', margin: '0 0 2rem 0', opacity: 0.9 }}>
            Your order has been placed successfully.<br />
            You will receive an email confirmation shortly.<br />
            Redirecting to your order history...
          </p>
        </div>
      </div>
    );
  }

  // Main cart page
  return (
    <>
      <div style={{ 
        minHeight: '100vh',
        width: '100vw',
        backgroundColor: '#000000',
        background: 'linear-gradient(135deg, #000000 0%, #1a0000 50%, #330000 100%)',
        backgroundImage: 'url("/images/header.jpg")',
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
        position: 'relative',
        padding: 0,
        margin: 0
      }}>
        {/* Dark overlay for better text readability */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          zIndex: 1
        }}></div>
        
        <div style={{ 
          position: 'relative', 
          zIndex: 2, 
          maxWidth: '1200px', 
          margin: '0 auto',
          padding: '2rem 1rem'
        }}>
          {/* Header */}
          <div style={{
            background: 'linear-gradient(45deg, #ff0000, #cc0000, #990000)',
            borderRadius: '12px',
            padding: '1.5rem 2rem',
            marginBottom: '2rem',
            boxShadow: '0 8px 25px rgba(255, 0, 0, 0.4)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            border: '2px solid rgba(255, 0, 0, 0.3)'
          }}>
            <div>
              <h1 style={{ margin: 0, color: 'white', fontSize: '2rem', textShadow: '2px 2px 4px rgba(0,0,0,0.7)' }}>🛒 Shopping Cart</h1>
              <p style={{ margin: '0.5rem 0 0 0', color: 'rgba(255,255,255,0.9)' }}>
                {cartCount === 0 ? 'Your cart is empty' : `${cartCount} item${cartCount === 1 ? '' : 's'} in your cart`}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                onClick={() => navigate('/products')}
                style={{
                  background: 'rgba(0, 0, 0, 0.8)',
                  color: 'white',
                  border: '2px solid #ff0000',
                  padding: '0.75rem 1.5rem',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  e.target.style.background = '#ff0000';
                  e.target.style.transform = 'translateY(-2px)';
                }}
                onMouseOut={(e) => {
                  e.target.style.background = 'rgba(0, 0, 0, 0.8)';
                  e.target.style.transform = 'translateY(0)';
                }}
              >
                Continue Shopping
              </button>
              {cartItems.length > 0 && (
                <button
                  onClick={handleClearCart}
                  style={{
                    background: 'rgba(0, 0, 0, 0.8)',
                    color: 'white',
                    border: '2px solid #ff4444',
                    padding: '0.75rem 1.5rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseOver={(e) => {
                    e.target.style.background = '#ff4444';
                    e.target.style.transform = 'translateY(-2px)';
                  }}
                  onMouseOut={(e) => {
                    e.target.style.background = 'rgba(0, 0, 0, 0.8)';
                    e.target.style.transform = 'translateY(0)';
                  }}
                >
                  Clear Cart
                </button>
              )}
            </div>
          </div>
          {/* Styled cart items list */}
          <div style={{
            position: 'relative',
            zIndex: 2,
            maxWidth: '900px',
            margin: '0 auto',
            padding: '2rem 1rem',
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '12px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
          }}>
            {cartItems.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#fff', fontSize: '1.2rem', padding: '2rem' }}>
                <p>Your cart is empty.</p>
                <button onClick={() => navigate('/products')} style={{
                  background: '#dc2626', color: 'white', border: 'none', borderRadius: '8px', padding: '1rem 2rem', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem'
                }}>Continue Shopping</button>
              </div>
            ) : (
              <>
                {cartItems.map((item, idx) => (
                  <div key={item._id || idx} style={{
                    display: 'flex', alignItems: 'center', background: '#222', color: '#fff', borderRadius: '8px', marginBottom: '1rem', padding: '1rem', boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                  }}>
                    <img src={item.image || '/images/header.jpg'} alt={item.name} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: '8px', marginRight: '1rem', border: '2px solid #dc2626' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{item.name}</div>
                      <div style={{ color: '#dc2626', fontWeight: 'bold', fontSize: '1rem' }}>₹{item.actualPrice || item.price || item.basePrice || 0}</div>
                      {item.custom && Object.keys(item.custom).length > 0 && (
                        <div style={{ fontSize: '0.9rem', color: '#ccc' }}>
                          Customizations: {Object.entries(item.custom).map(([k, v]) => `${k}: ${v}`).join(', ')}
                        </div>
                      )}
                      <div style={{ fontSize: '0.9rem', color: '#ccc' }}>Quantity: {item.quantity}</div>
                      {!item.inStock && <div style={{ color: '#ef4444', fontSize: '0.9rem' }}>Out of Stock</div>}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <button onClick={() => handleQuantityChange(item._id, (item.quantity || 1) - 1)} style={{ background: '#374151', color: 'white', border: 'none', borderRadius: '4px', padding: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>-</button>
                      <button onClick={() => handleQuantityChange(item._id, (item.quantity || 1) + 1)} style={{ background: '#374151', color: 'white', border: 'none', borderRadius: '4px', padding: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>+</button>
                      <button onClick={() => handleRemoveItem(item._id)} style={{ background: '#dc2626', color: 'white', border: 'none', borderRadius: '4px', padding: '0.5rem', cursor: 'pointer', fontWeight: 'bold' }}>Remove</button>
                    </div>
                  </div>
                ))}
                {/* Checkout section */}
                <div style={{ background: '#fff', color: '#222', borderRadius: '8px', padding: '2rem', marginTop: '2rem', boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }}>
                  {/* Estimated Delivery Date and Map in Cart */}
                  <div style={{ marginBottom: '1rem', color: '#dc2626', fontWeight: 'bold', fontSize: '1.1rem', textAlign: 'center', background: '#fff0f0', borderRadius: 8, padding: 8 }}>
                    {distance && duration && etaDate ? (
                      <>
                        Estimated delivery time: {duration} <br />
                        Distance: {distance} <br />
                        Estimated delivery date: {etaDate.toLocaleString()}
                      </>
                    ) : (
                      'Enter full address to see estimated delivery time and map.'
                    )}
                  </div>
                  {/* Map Preview */}
                  {/* Map Preview (Leaflet) */}
                  <div style={{ width: '100%', height: 250, borderRadius: 8, marginBottom: 16, background: '#eee' }}>
                    <MapContainer style={{ width: '100%', height: 250, borderRadius: 8 }} center={COMPANY_LOCATION} zoom={10} scrollWheelZoom={false}>
                      <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <Marker position={COMPANY_LOCATION}>
                        <Popup>Store (Infocity, Gandhinagar)</Popup>
                      </Marker>
                      {userLatLng && (
                        <Marker position={userLatLng}>
                          <Popup>Your Address</Popup>
                        </Marker>
                      )}
                      {routeGeo && (
                        <Polyline positions={routeGeo.coordinates.map(([lng, lat]) => [lat, lng])} color="#1976d2" weight={5} />
                      )}
                    </MapContainer>
                  </div>
                  {/* Delivery Type Selector */}
                  <div style={{ marginBottom: '1rem', textAlign: 'center' }}>
                    <label style={{ fontWeight: 'bold', color: '#dc2626', marginRight: 8 }}>Delivery Type:</label>
                    <select value={deliveryType} onChange={e => setDeliveryType(e.target.value)} style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }}>
                      <option value="standard">Standard (1-3 days)</option>
                      <option value="express">Express (Same/Next Day)</option>
                    </select>
                  </div>
                  <h2 style={{ marginBottom: '1rem', color: '#dc2626' }}>Order Summary</h2>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                    <span>Subtotal:</span>
                    <span>₹{subtotal.toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                    <span>Delivery Charges:</span>
                    <span>{deliveryCharges === 0 ? 'FREE' : '₹' + deliveryCharges.toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1.2rem', marginTop: '1rem' }}>
                    <span>Total:</span>
                    <span>₹{total.toFixed(2)}</span>
                  </div>
                  {/* Address Form */}
                  <form style={{ marginBottom: '1.5rem', background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }} onSubmit={e => { e.preventDefault(); }}>
                    <h3 style={{ color: '#dc2626', marginBottom: '0.5rem' }}>Delivery Address</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <input type="text" placeholder="Name" value={address.name} onChange={e => setAddress(a => ({ ...a, name: e.target.value }))} required style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }} />
                      <input type="text" placeholder="Street Address" value={address.street} onChange={e => setAddress(a => ({ ...a, street: e.target.value }))} required style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }} />
                      {/* City Autocomplete */}
                      <div style={{ position: 'relative' }}>
                        <input
                          type="text"
                          placeholder="City"
                          value={address.city}
                          onChange={e => {
                            setAddress(a => ({ ...a, city: e.target.value }));
                            fetchCitySuggestions(e.target.value);
                            setShowCityOptions(true);
                          }}
                          onFocus={() => address.city && setShowCityOptions(true)}
                          onBlur={() => setTimeout(() => setShowCityOptions(false), 200)}
                          required
                          style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc', width: '100%' }}
                        />
                        {showCityOptions && cityOptions.length > 0 && (
                          <div style={{ position: 'absolute', zIndex: 10, background: '#fff', border: '1px solid #ccc', borderRadius: 4, width: '100%' }}>
                            {cityOptions.map(opt => (
                              <div
                                key={opt.place_id}
                                style={{ padding: 8, cursor: 'pointer' }}
                                onMouseDown={() => {
                                  setAddress(a => ({ ...a, city: opt.address.name || opt.display_place || opt.display_name || '' }));
                                  if (opt.lat && opt.lon) setUserLatLng({ lat: parseFloat(opt.lat), lng: parseFloat(opt.lon) });
                                  setShowCityOptions(false);
                                }}
                              >
                                {opt.display_place || opt.display_name}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      {/* State Autocomplete */}
                      <div style={{ position: 'relative' }}>
                        <input
                          type="text"
                          placeholder="State"
                          value={address.state}
                          onChange={e => {
                            setAddress(a => ({ ...a, state: e.target.value }));
                            fetchStateSuggestions(e.target.value);
                            setShowStateOptions(true);
                          }}
                          onFocus={() => address.state && setShowStateOptions(true)}
                          onBlur={() => setTimeout(() => setShowStateOptions(false), 200)}
                          required
                          style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc', width: '100%' }}
                        />
                        {showStateOptions && stateOptions.length > 0 && (
                          <div style={{ position: 'absolute', zIndex: 10, background: '#fff', border: '1px solid #ccc', borderRadius: 4, width: '100%' }}>
                            {stateOptions.map(opt => (
                              <div
                                key={opt.place_id}
                                style={{ padding: 8, cursor: 'pointer' }}
                                onMouseDown={() => {
                                  setAddress(a => ({ ...a, state: opt.address.name || opt.display_place || opt.display_name || '' }));
                                  setShowStateOptions(false);
                                }}
                              >
                                {opt.display_place || opt.display_name}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <input type="text" placeholder="ZIP Code" value={address.zip} onChange={e => setAddress(a => ({ ...a, zip: e.target.value }))} required style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }} />
                      {/* Country Autocomplete */}
                      <div style={{ position: 'relative' }}>
                        <input
                          type="text"
                          placeholder="Country"
                          value={address.country}
                          onChange={e => {
                            setAddress(a => ({ ...a, country: e.target.value }));
                            fetchCountrySuggestions(e.target.value);
                            setShowCountryOptions(true);
                          }}
                          onFocus={() => address.country && setShowCountryOptions(true)}
                          onBlur={() => setTimeout(() => setShowCountryOptions(false), 200)}
                          required
                          style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc', width: '100%' }}
                        />
                        {showCountryOptions && countryOptions.length > 0 && (
                          <div style={{ position: 'absolute', zIndex: 10, background: '#fff', border: '1px solid #ccc', borderRadius: 4, width: '100%' }}>
                            {countryOptions.map(opt => (
                              <div
                                key={opt.place_id}
                                style={{ padding: 8, cursor: 'pointer' }}
                                onMouseDown={() => {
                                  setAddress(a => ({ ...a, country: opt.address.name || opt.display_place || opt.display_name || '' }));
                                  setShowCountryOptions(false);
                                }}
                              >
                                {opt.display_place || opt.display_name}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </form>
                  {addressError && <div style={{ color: 'red', marginTop: 8 }}>{addressError}</div>}
                  {etaError && <div style={{ color: 'red', marginTop: 8 }}>{etaError}</div>}
                  <button onClick={handleRazorpayPayment} disabled={isLoading || !!etaError || !userLatLng} style={{ marginTop: '2rem', background: '#dc2626', color: 'white', border: 'none', borderRadius: '8px', padding: '1rem 2rem', cursor: isLoading ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '1.1rem', opacity: isLoading ? 0.6 : 1 }}>
                    {isLoading ? 'Processing...' : 'Pay & Place Order (Razorpay)'}
                  </button>
                  <button
                    onClick={() => setShowCardForm((v) => !v)}
                    disabled={isLoading}
                    style={{ marginTop: '1rem', background: '#1976d2', color: 'white', border: 'none', borderRadius: '8px', padding: '1rem 2rem', cursor: isLoading ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '1.1rem', opacity: isLoading ? 0.6 : 1 }}
                  >
                    {isLoading ? 'Processing...' : showCardForm ? 'Hide Card Payment' : 'Pay using Card'}
                  </button>
                  {showCardForm && (
                    <form style={{ margin: '1.5rem 0', background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }} onSubmit={e => { e.preventDefault(); }}>
                      <h3 style={{ color: '#1976d2', marginBottom: '0.5rem' }}>Card Details</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                        <input type="text" placeholder="Card Number" value={card.number} onChange={e => setCard(c => ({ ...c, number: e.target.value }))} required style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }} />
                        <input type="text" placeholder="MM/YY" value={card.expiry} onChange={e => setCard(c => ({ ...c, expiry: e.target.value }))} required style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }} />
                        <input type="text" placeholder="CVC" value={card.cvc} onChange={e => setCard(c => ({ ...c, cvc: e.target.value }))} required style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }} />
                      </div>
                      <button
                        onClick={handleCheckout}
                        disabled={isLoading}
                        style={{ marginTop: '1rem', background: '#1976d2', color: 'white', border: 'none', borderRadius: '8px', padding: '1rem 2rem', cursor: isLoading ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '1.1rem', opacity: isLoading ? 0.6 : 1 }}
                      >
                        {isLoading ? 'Processing...' : 'Submit Card Payment'}
                      </button>
                    </form>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <ChatIcon />
    </>
  );
}