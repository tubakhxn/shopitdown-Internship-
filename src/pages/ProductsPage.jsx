import React, { useState, useEffect, useMemo } from 'react';

// FAQ for chatbot
const QUESTIONS = [
  "How do I place an order?",
  "What payment methods are accepted?",
  "How do I track my order?",
  "How do I contact support?"
];
const ANSWERS = {
  "How do I place an order?": "Browse products, add to cart, and proceed to checkout.",
  "What payment methods are accepted?": "We accept credit/debit cards, UPI, and Razorpay.",
  "How do I track my order?": "Go to your profile and view order history.",
  "How do I contact support?": "Use the chatbot or email us at support@example.com."
};

// Move demoProducts outside component to avoid infinite loop
const demoProducts = [
  {
    _id: "676c1a1b2f8e4a001234570a",
    name: "Red Oversized T-Shirt",
    description: "Soft cotton oversized fit.",
    price: 499,
    image: "https://images.unsplash.com/photo-1626537803016-4dd4e63a1c52?q=80&w=800",
    inStock: true,
    category: { name: "T-Shirts" },
    subcategory: { name: "Oversized" },
    isOnOffer: true,
    offerText: "30% OFF"
  },
  {
    _id: "676c1a1b2f8e4a001234568c",
    name: "White Sneakers",
    description: "Comfortable everyday sneakers.",
    price: 1200,
    image: "https://images.unsplash.com/photo-1527431016-15eb83515018?q=80&w=800",
    inStock: true,
    category: { name: "Footwear" },
    subcategory: { name: "Sneakers" },
    isOnOffer: true,
    offerText: "BUY 1 GET 1 FREE"
  },
  {
    _id: "676c1a1b2f8e4a001234568f",
    name: "Denim Jacket",
    description: "Stylish blue denim jacket.",
    price: 999,
    image: "https://images.unsplash.com/photo-1519803786820-8f866133444d?q=80&w=800",
    inStock: true,
    category: { name: "Jackets" },
    subcategory: { name: "Denim" },
    isOnOffer: true,
    offerText: "BUY 2 FOR 999"
  },
  {
    _id: "676c1a1b2f8e4a001234569d",
    name: "Slim Fit Jeans",
    description: "Slim fit stretchable jeans.",
    price: 999,
    image: "https://plus.unsplash.com/premium_photo-1691622500874-481f486a314c?q=80&w=800",
    inStock: true,
    category: { name: "Bottomwear" },
    subcategory: { name: "Jeans" },
    isOnOffer: true,
    offerText: "₹200 OFF"
  },
  {
    _id: "676c1a1b2f8e4a001234568e",
    name: "Leather Wallet",
    description: "Genuine leather wallet with multiple slots.",
    price: 699,
    image: "https://images.unsplash.com/photo-1627123424574-724758594e93?q=80&w=800",
    inStock: true,
    category: { name: "Accessories" },
    subcategory: { name: "Wallets" }
  },
  {
    _id: "676c1a1b2f8e4a001234568b",
    name: "Graphic T-Shirt",
    description: "Trendy printed graphic tee.",
    price: 549,
    image: "https://plus.unsplash.com/premium_photo-1692650759344-84ff0f26ff1e?q=80&w=800",
    inStock: true,
    category: { name: "T-Shirts" },
    subcategory: { name: "Graphic" }
  },
  {
    _id: "676c1a1b2f8e4a001234569a",
    name: "Black Hoodie",
    description: "Comfortable black hoodie with kangaroo pocket.",
    price: 899,
    image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?q=80&w=800",
    inStock: true,
    category: { name: "Jackets" },
    subcategory: { name: "Hoodies" }
  },
  {
    _id: "676c1a1b2f8e4a001234568d",
    name: "Stylish Sunglasses",
    description: "UV protection stylish sunglasses.",
    price: 399,
    image: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?q=80&w=800",
    inStock: true,
    category: { name: "Accessories" },
    subcategory: { name: "Sunglasses" }
  },
  {
    _id: "68776dd7493a628e94aa112c",
    name: "NIKE SHOES",
    description: "",
    price: 3000,
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=800",
    inStock: true,
    category: { name: "Shoes" },
    subcategory: { name: "Sports" }
  }
];
import { useDispatch, useSelector, shallowEqual } from 'react-redux';
import { addToCartLocal, saveUserCart, fetchUserCart } from '../redux/cartSyncSlice';
import ProductCard from '../components/ProductCard';
import ProfileIcon from '../components/ProfileIcon';
import { useNavigate } from 'react-router-dom';

function ProductsPage(props) {
  const navigate = useNavigate();
  // TEMP: Remove loadingProducts error, always show products
  const loadingProducts = false;

  // Products state: always fetch from backend for user
  const [products, setProducts] = useState([]);
  useEffect(() => {
    async function fetchProducts() {
      try {
        const res = await fetch('http://localhost:5000/api/products');
        const data = await res.json();
        setProducts(Array.isArray(data) ? data : []);
      } catch {
        setProducts([]);
      }
    }
    fetchProducts();
  }, []);
  // Redux cart
  const dispatch = useDispatch();
  // Use correct Redux slice for cart
  const cartItems = useSelector(
    state => (state.cart && Array.isArray(state.cart.items) ? state.cart.items : []),
    shallowEqual
  );
  // Memoized cart count (sum of quantities)
  const cartCount = useMemo(() => Array.isArray(cartItems) ? cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0) : 0, [cartItems]);
  // Payment state
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Chatbot FAQ state
  const [selectedQ, setSelectedQ] = useState(null);

  // Dynamic sidebar categories/subcategories
  const [categories, setCategories] = useState(["All"]);
  // Build categories and subcategories map
  // Force sidebar to show categories and subcategories for users
  const manualCategoriesMap = {
    "T-Shirts": ["Oversized", "Graphic", "Slim Fit"],
    "Footwear": ["Sneakers", "Shoes"],
    "Jackets": ["Denim", "Hoodies"],
    "Bottomwear": ["Jeans", "Pants"],
    "Accessories": ["Sunglasses", "Wallets"],
    "Shoes": ["Sports", "Casual"]
  };

  const categoriesMap = manualCategoriesMap;
  const [expandedCategory, setExpandedCategory] = useState(null);
  // State for filtering
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortOrder, setSortOrder] = useState("low");
  const [customizingProduct, setCustomizingProduct] = useState(null);
  // Customization modal state (must be at top level)
  const [customSize, setCustomSize] = useState('M');
  const [customColor, setCustomColor] = useState('Black');
  const [customWaist, setCustomWaist] = useState('32');
  const [customLensColor, setCustomLensColor] = useState('Black');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");

  // Filter products by dynamic category/subcategory
  // Fix: Always show all products when 'All' is selected
  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'All') return products;
    // If selectedCategory is a subcategory, filter by product name or subcategory name
    const subcategories = Object.values(categoriesMap).flat();
    if (subcategories.includes(selectedCategory)) {
      return products.filter(p => {
        // Match subcategory by product subcategory name or product name containing subcategory
        return (p.subcategory && p.subcategory.name === selectedCategory) ||
               (p.name && p.name.toLowerCase().includes(selectedCategory.toLowerCase()));
      });
    }
    // Otherwise, filter by category name or product name containing category
    return products.filter(p => {
      return (p.category && p.category.name === selectedCategory) ||
             (p.name && p.name.toLowerCase().includes(selectedCategory.toLowerCase()));
    });
  }, [products, selectedCategory, categoriesMap]);
  // Products with offers first
  const offerProducts = filteredProducts.filter(p => p.isOnOffer && p.offerText);
  const otherProducts = filteredProducts.filter(p => !(p.isOnOffer && p.offerText));

  // Chatbot handler (dynamic)
  const handleSend = async () => {
    if (!chatInput.trim()) return;
    setChatMessages(prev => [...prev, { sender: 'user', text: chatInput }]);
    try {
      const res = await fetch('/api/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: chatInput })
      });
      const data = await res.json();
      setChatMessages(prev => [...prev, { sender: 'bot', text: data.reply || 'Sorry, no response.' }]);
    } catch (err) {
      setChatMessages(prev => [...prev, { sender: 'bot', text: 'Sorry, there was an error.' }]);
    }
    setChatInput('');
  };
  //bring back the chat input focus
  React.useEffect(() => {
    if (chatOpen) {
      const input = document.querySelector('.chat-input');
      if (input) {
        input.focus();
      }
    }
  }, [chatOpen]);
  // Handle chat input change
  const handleChatInputChange = (e) => {
    setChatInput(e.target.value);
  };
  // Handle chat close
  const handleChatClose = () => {
    setChatOpen(false);
    setChatMessages([]);
    setChatInput('');
    setSelectedQ(null);
  };

  // Add to Cart handler
  const handleAddToCart = (product) => {
    // Add to Redux
    dispatch(addToCartLocal({ ...product, quantity: 1 }));
    // Update localStorage
    let updatedCart = [];
    try {
      updatedCart = JSON.parse(localStorage.getItem('cartItems') || '[]');
    } catch (e) {}
    // Add or update item in localStorage
    const idx = updatedCart.findIndex(item => item._id === product._id);
    if (idx > -1) {
      updatedCart[idx].quantity = (updatedCart[idx].quantity || 1) + 1;
    } else {
      updatedCart.push({ ...product, quantity: 1 });
    }
    localStorage.setItem('cartItems', JSON.stringify(updatedCart));
    // Update Redux cartSync for cross-page sync
    dispatch({ type: 'cartSync/setCartItems', payload: updatedCart });
    // If logged in, sync to backend
    const token = localStorage.getItem('token');
    if (token) {
      dispatch(saveUserCart(updatedCart));
    }
    setCustomizingProduct(null);
  };

  // On mount, fetch cart from backend if logged in
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      dispatch(fetchUserCart());
    }
  }, [dispatch]);

  // Mock payment handler
  const handlePayment = () => {
    setPaymentSuccess(true);
    setTimeout(() => {
      setEmailSent(true);
    }, 1500);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: `url('https://images.unsplash.com/photo-1753122584290-492f8035a73f?q=80&w=1009&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D') center center/cover no-repeat fixed`,
      color: '#fff',
      fontFamily: 'Inter, Arial, sans-serif'
    }}>
      {/* Top Navigation Bar */}
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#181818', padding: '1.2rem 2.5rem 1.2rem 2.5rem', borderBottom: '1px solid #222' }}>
        <div style={{ fontWeight: 'bold', fontSize: '1.5rem', letterSpacing: '0.5px', cursor: 'pointer' }} onClick={() => navigate('/')}>Fashion Store</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
          <ProfileIcon onClick={() => navigate('/order-history')} />
          <button
            style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: '6px', padding: '0.4rem 1.1rem', fontWeight: 'bold', cursor: 'pointer', fontSize: '1rem' }}
            onClick={() => navigate('/cart')}
          >
            Cart ({cartCount})
          </button>
          <button style={{ background: '#555', color: '#fff', border: 'none', borderRadius: '6px', padding: '0.4rem 1.1rem', fontWeight: 'bold', cursor: 'pointer', fontSize: '1rem' }} onClick={() => {
            localStorage.clear();
            navigate('/login');
          }}>Logout</button>
        </div>
      </nav>
      <div style={{ display: 'flex', minHeight: 'calc(100vh - 70px)' }}>
        <aside style={{ width: 220, background: '#222', padding: '2rem 1.2rem 2rem 1.2rem', display: 'flex', flexDirection: 'column', gap: '2rem', position: 'sticky', top: 0, height: '100vh', minHeight: 600 }}>
          <div>
            <div style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '1.2rem', color: '#fff' }}>Categories</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              <button
                key="All"
                style={{
                  background: selectedCategory === "All" ? '#dc2626' : '#333',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '4px',
                  padding: '0.5rem 0.8rem',
                  fontWeight: selectedCategory === "All" ? 'bold' : 'normal',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
                onClick={() => { setSelectedCategory("All"); setExpandedCategory(null); }}
              >All</button>
              {Object.keys(categoriesMap).map(cat => (
                <div key={cat}>
                  <button
                    style={{
                      background: selectedCategory === cat ? '#dc2626' : '#333',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '0.5rem 0.8rem',
                      fontWeight: selectedCategory === cat ? 'bold' : 'normal',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%'
                    }}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setExpandedCategory(expandedCategory === cat ? null : cat);
                    }}
                  >{cat} {categoriesMap[cat].length > 0 && <span style={{ float: 'right' }}>▼</span>}</button>
                  {expandedCategory === cat && categoriesMap[cat].length > 0 && (
                    <div style={{ marginLeft: 12, marginTop: 2, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {categoriesMap[cat].map(subcat => (
                        <button
                          key={subcat}
                          style={{
                            background: selectedCategory === subcat ? '#dc2626' : '#444',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '4px',
                            padding: '0.4rem 0.8rem',
                            fontWeight: selectedCategory === subcat ? 'bold' : 'normal',
                            cursor: 'pointer',
                            textAlign: 'left',
                            width: '90%'
                          }}
                          onClick={() => setSelectedCategory(subcat)}
                        >{subcat}</button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '0.7rem', color: '#fff' }}>Sort</div>
            <select
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: 'none', background: '#333', color: '#fff', fontSize: '1rem' }}
              value={sortOrder}
              onChange={e => setSortOrder(e.target.value === 'Price: Low to High' ? 'low' : 'high')}
            >
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
            </select>
          </div>
        </aside>

        {/* Main Content */}
        <main style={{ flex: 1, padding: '2.5rem 2.5rem 0 2.5rem', background: 'rgba(24,24,24,0.92)', minHeight: '100vh', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <h2 style={{ color: '#fff', fontWeight: 'bold', fontSize: '2rem', letterSpacing: '1px' }}>Products</h2>
            <input type="text" placeholder="Search products by name, description..." style={{ background: '#222', color: '#fff', border: 'none', borderRadius: '25px', padding: '0.7rem 1.5rem', fontSize: '1rem', width: '350px', maxWidth: '50vw', outline: 'none' }} />
          </div>
          {/* Offers row */}
          {offerProducts.length > 0 && (
            <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
              <span style={{ color: '#dc2626', fontWeight: 'bold', fontSize: '2rem', letterSpacing: '2px' }}>BEST OFFERS</span>
            </div>
          )}
          {offerProducts.length > 0 && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '2.5rem',
              justifyItems: 'center',
              alignItems: 'start',
              width: '100%',
              background: 'transparent',
              borderRadius: 0,
              padding: 0,
              minHeight: 200,
              maxWidth: '1600px',
              margin: '0 auto',
              marginBottom: '2.5rem'
            }}>
              {offerProducts.map((product, idx) => (
                <ProductCard key={product._id || product.id} product={product} onCustomize={() => setCustomizingProduct(product)} />
              ))}
            </div>
          )}
          {/* All other products */}
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <span style={{ color: '#dc2626', fontWeight: 'bold', fontSize: '2rem', letterSpacing: '2px' }}>ALL PRODUCTS</span>
          </div>
          {loadingProducts ? (
            <div style={{ textAlign: 'center', color: '#888', fontSize: '1.2rem' }}>Loading products...</div>
          ) : filteredProducts.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#888', fontSize: '1.2rem' }}>No products available.</div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '2.5rem',
              justifyItems: 'center',
              alignItems: 'start',
              width: '100%',
              background: 'transparent',
              borderRadius: 0,
              padding: 0,
              minHeight: 400,
              maxWidth: '1600px',
              margin: '0 auto'
            }}>
              {otherProducts.map((product, idx) => (
                <ProductCard key={product._id || product.id} product={product} onCustomize={() => setCustomizingProduct(product)} />
              ))}
            </div>
          )}
      {/* Customization Modal */}
      {customizingProduct && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0,0,0,0.5)',
          zIndex: 10010,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{ background: '#fff', color: '#222', borderRadius: 16, padding: '2rem', minWidth: 280, maxWidth: '95vw', boxShadow: '0 4px 24px #222', position: 'relative' }}>
            <button onClick={() => setCustomizingProduct(null)} style={{ position: 'absolute', top: 12, right: 16, background: 'none', border: 'none', fontSize: '1.5rem', color: '#dc2626', cursor: 'pointer' }}>✕</button>
            <h2 style={{ color: '#dc2626', fontWeight: 'bold', fontSize: '1.3rem', marginBottom: '1rem' }}>Customize {customizingProduct.name}</h2>
            <div style={{ marginBottom: '1rem' }}>
              <img src={customizingProduct.image} alt={customizingProduct.name} style={{ width: '100%', height: 160, objectFit: 'cover', borderRadius: 8 }} />
            </div>
            <div style={{ marginBottom: '1rem', color: '#555' }}>{customizingProduct.description}</div>
            {/* Size for T-Shirts/Jackets */}
            {["T-Shirts", "Jackets"].includes(customizingProduct.category?.name) && (
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ fontWeight: 'bold', marginRight: 8 }}>Size:</label>
                <select value={customSize} onChange={e => setCustomSize(e.target.value)} style={{ padding: '0.4rem', borderRadius: 6, border: '1px solid #ccc' }}>
                  <option>S</option>
                  <option>M</option>
                  <option>L</option>
                  <option>XL</option>
                </select>
              </div>
            )}
            {/* Waist for Bottomwear */}
            {customizingProduct.category?.name === "Bottomwear" && (
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ fontWeight: 'bold', marginRight: 8 }}>Waist Size:</label>
                <select value={customWaist} onChange={e => setCustomWaist(e.target.value)} style={{ padding: '0.4rem', borderRadius: 6, border: '1px solid #ccc' }}>
                  <option>28</option>
                  <option>30</option>
                  <option>32</option>
                  <option>34</option>
                  <option>36</option>
                </select>
              </div>
            )}
            {/* Lens Color for Sunglasses */}
            {customizingProduct.category?.name === "Accessories" && customizingProduct.subcategory?.name === "Sunglasses" && (
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ fontWeight: 'bold', marginRight: 8 }}>Lens Color:</label>
                <select value={customLensColor} onChange={e => setCustomLensColor(e.target.value)} style={{ padding: '0.4rem', borderRadius: 6, border: '1px solid #ccc' }}>
                  <option>Black</option>
                  <option>Brown</option>
                  <option>Blue</option>
                  <option>Green</option>
                </select>
              </div>
            )}
            {/* Color for all products */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ fontWeight: 'bold', marginRight: 8 }}>Color:</label>
              <select value={customColor} onChange={e => setCustomColor(e.target.value)} style={{ padding: '0.4rem', borderRadius: 6, border: '1px solid #ccc' }}>
                <option>Black</option>
                <option>White</option>
                <option>Red</option>
                <option>Blue</option>
                <option>Green</option>
                <option>Brown</option>
                <option>Yellow</option>
              </select>
            </div>
            <button
              style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: '6px', padding: '0.7rem 1.5rem', fontWeight: 'bold', fontSize: '1.1rem', width: '100%', marginTop: '1rem', cursor: 'pointer' }}
              onClick={() => {
                let custom = {};
                if (["T-Shirts", "Jackets"].includes(customizingProduct.category?.name)) custom.size = customSize;
                if (customizingProduct.category?.name === "Bottomwear") custom.waist = customWaist;
                if (customizingProduct.category?.name === "Accessories" && customizingProduct.subcategory?.name === "Sunglasses") custom.lensColor = customLensColor;
                custom.color = customColor;
                handleAddToCart({ ...customizingProduct, custom });
              }}
            >Add to Cart</button>
          </div>
        </div>
      )}
        </main>
      </div>



      {/* Floating AI Chatbot Button */}
      <button
        onClick={() => setChatOpen(true)}
        style={{
          position: 'fixed',
          bottom: '32px',
          right: '32px',
          zIndex: 10001,
          background: '#dc2626',
          color: 'white',
          border: 'none',
          borderRadius: '50%',
          width: '60px',
          height: '60px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
          fontSize: '2rem',
          cursor: 'pointer',
          display: chatOpen ? 'none' : 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
        aria-label="Open AI Chatbot"
      >
        🤖
      </button>

      {/* FAQ Chatbot Modal */}
      {chatOpen && (
        <div style={{
          position: 'fixed',
          bottom: '32px',
          right: '32px',
          zIndex: 10002,
          background: 'white',
          color: 'black',
          borderRadius: '16px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
          width: '350px',
          maxWidth: '95vw',
          minHeight: 220,
          padding: '24px 16px 16px 16px',
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, color: '#222' }}>Chat</h3>
            <button onClick={handleChatClose} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer' }}>&times;</button>
          </div>
          <div style={{ flex: 1, marginTop: 16, color: '#222', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {!selectedQ ? (
              <>
                <div style={{ fontWeight: 600, marginBottom: 8 }}>How can we help you?</div>
                {QUESTIONS.map(q => (
                  <button
                    key={q}
                    style={{
                      background: '#e3f2fd',
                      color: '#1976d2',
                      border: 'none',
                      borderRadius: 8,
                      padding: '10px 12px',
                      marginBottom: 6,
                      fontWeight: 500,
                      fontSize: 15,
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'background 0.2s'
                    }}
                    onClick={() => setSelectedQ(q)}
                  >{q}</button>
                ))}
                <button
                  style={{
                    background: '#1976d2',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    padding: '10px 18px',
                    fontWeight: 500,
                    fontSize: 16,
                    cursor: 'pointer',
                    marginTop: 12,
                    alignSelf: 'center'
                  }}
                  onClick={() => {
                    setChatOpen(false);
                    window.location.href = '/shopitdown-info-chatbot';
                  }}
                >Ask About ShopItDown</button>
              </>
            ) : (
              <>
                <div style={{ fontWeight: 600, marginBottom: 8, color: '#1976d2' }}>{selectedQ}</div>
                <div style={{ color: '#333', marginBottom: 16 }}>{ANSWERS[selectedQ]}</div>
                <button
                  style={{
                    background: '#1976d2',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    padding: '8px 16px',
                    fontWeight: 500,
                    fontSize: 15,
                    cursor: 'pointer',
                    alignSelf: 'flex-end'
                  }}
                  onClick={() => setSelectedQ(null)}
                >Ask another question</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
export default ProductsPage;
