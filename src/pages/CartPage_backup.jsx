import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Dialog } from '../components/ui/dialog';
import { fetchUserCart, saveUserCart } from '../redux/cartSyncSlice';
import { cartAnalytics } from '../services/cartAnalytics';
import { validateCartItem, validateCheckoutData } from '../services/cartValidation';
import { DELIVERY_OPTIONS, PROMO_CODES } from '../utils/cartUtils';

export default function CartPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const cartItems = useSelector(state =>
    Array.isArray(state.cart.items) ? state.cart.items : []
  );
  
  // Enhanced state management
  const [paymentMethod, setPaymentMethod] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  const [cartErrors, setCartErrors] = useState({});
  const [checkoutStep, setCheckoutStep] = useState('cart'); // 'cart', 'payment', 'processing', 'complete'
  const [orderHistory, setOrderHistory] = useState([]);
  const [showOrderHistory, setShowOrderHistory] = useState(false);
  const [deliveryOption, setDeliveryOption] = useState('standard');
  const [promoCode, setPromoCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [savedForLater, setSavedForLater] = useState([]);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [showSavedItems, setShowSavedItems] = useState(false);
  const [estimatedTax, setEstimatedTax] = useState(0);
  const [loyaltyPoints, setLoyaltyPoints] = useState(0);
  const [userProfile, setUserProfile] = useState(null);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [cartAnalytics, setCartAnalytics] = useState({
    totalItems: 0,
    totalValue: 0,
    averageItemPrice: 0,
    lastUpdated: null
  });

  // Load order history and user preferences on component mount
  useEffect(() => {
    setIsLoading(true);
    const token = localStorage.getItem('token');
    if (!token) {
      setIsLoading(false);
      return navigate('/login');
    }
    
    // Load user preferences and profile
    const savedPreferences = localStorage.getItem('userPreferences');
    if (savedPreferences) {
      const preferences = JSON.parse(savedPreferences);
      setPaymentMethod(preferences.preferredPayment || '');
      setDeliveryOption(preferences.preferredDelivery || 'standard');
    }
    
    // Load user profile data
    loadUserProfile();
    
    // Load order history
    loadOrderHistory();
    
    // Load saved for later items
    loadSavedForLater();
    
    // Load wishlist
    loadWishlist();
    
    // Calculate loyalty points
    calculateLoyaltyPoints();
    
    dispatch(fetchUserCart()).finally(() => setIsLoading(false));
  }, [dispatch, navigate]);

  // Enhanced analytics calculation
  useEffect(() => {
    const analytics = {
      totalItems: cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0),
      totalValue: cartItems.reduce((sum, item) => {
        const unitPrice = item.actualPrice || item.price || item.basePrice || 0;
        return sum + (unitPrice * (item.quantity || 1));
      }, 0),
      averageItemPrice: cartItems.length > 0 ? 
        cartItems.reduce((sum, item) => {
          const unitPrice = item.actualPrice || item.price || item.basePrice || 0;
          return sum + unitPrice;
        }, 0) / cartItems.length : 0,
      lastUpdated: new Date().toISOString()
    };
    setCartAnalytics(analytics);
    
    // Calculate estimated tax (8% GST)
    setEstimatedTax(analytics.totalValue * 0.08);
  }, [cartItems]);

  // Load user profile information
  const loadUserProfile = useCallback(async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (user?._id) {
        const response = await fetch(`http://192.168.120.133:5000/api/users/profile/${user._id}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        if (response.ok) {
          const profile = await response.json();
          setUserProfile(profile);
        }
      }
    } catch (error) {
      console.error('Failed to load user profile:', error);
    }
  }, []);

  // Load saved for later items
  const loadSavedForLater = useCallback(async () => {
    try {
      const saved = localStorage.getItem('savedForLater');
      if (saved) {
        setSavedForLater(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Failed to load saved items:', error);
    }
  }, []);

  // Load wishlist items
  const loadWishlist = useCallback(async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (user?._id) {
        const response = await fetch(`http://192.168.120.133:5000/api/wishlist/${user._id}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        if (response.ok) {
          const wishlist = await response.json();
          setWishlistItems(wishlist);
        }
      }
    } catch (error) {
      console.error('Failed to load wishlist:', error);
    }
  }, []);

  // Calculate loyalty points based on purchase history
  const calculateLoyaltyPoints = useCallback(async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (user?._id) {
        const response = await fetch(`http://192.168.120.133:5000/api/loyalty/${user._id}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        if (response.ok) {
          const loyaltyData = await response.json();
          setLoyaltyPoints(loyaltyData.points || 0);
        }
      }
    } catch (error) {
      console.error('Failed to calculate loyalty points:', error);
    }
  }, []);

  // Load user's order history
  const loadOrderHistory = useCallback(async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (user?._id) {
        const response = await fetch(`http://192.168.120.133:5000/api/orders/user/${user._id}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        if (response.ok) {
          const orders = await response.json();
          setOrderHistory(orders.slice(0, 5)); // Keep last 5 orders
        }
      }
    } catch (error) {
      console.error('Failed to load order history:', error);
    }
  }, []);

  // Save user preferences
  const saveUserPreferences = useCallback((preferences) => {
    const existingPreferences = JSON.parse(localStorage.getItem('userPreferences') || '{}');
    const updatedPreferences = { ...existingPreferences, ...preferences };
    localStorage.setItem('userPreferences', JSON.stringify(updatedPreferences));
  }, []);

  // Validate cart items and check availability
  const validateCartItems = useCallback(async () => {
    const errors = {};
    for (const item of cartItems) {
      try {
        const response = await fetch(`http://192.168.120.133:5000/api/products/${item.productId || item._id}`);
        if (response.ok) {
          const product = await response.json();
          if (!product.inStock) {
            errors[item._id] = 'This item is currently out of stock';
          } else if (product.stockQuantity < item.quantity) {
            errors[item._id] = `Only ${product.stockQuantity} items available`;
          }
        }
      } catch (error) {
        errors[item._id] = 'Unable to verify item availability';
      }
    }
    setCartErrors(errors);
    return Object.keys(errors).length === 0;
  }, [cartItems]);

  // Calculate delivery charges based on selected option
  const deliveryCharges = useMemo(() => {
    const charges = {
      standard: 0,
      express: 99,
      overnight: 199
    };
    return charges[deliveryOption] || 0;
  }, [deliveryOption]);

  // Calculate subtotal before discounts and delivery
  const subtotal = useMemo(() => {
    return cartItems.reduce((sum, item) => {
      const unitPrice = item.actualPrice || item.price || item.basePrice || 0;
      const qty = item.quantity || 1;
      return sum + unitPrice * qty;
    }, 0);
  }, [cartItems]);

  // Calculate final total including discounts and delivery
  const total = useMemo(() => {
    const afterDiscount = subtotal - discount;
    return Math.max(0, afterDiscount) + deliveryCharges;
  }, [subtotal, discount, deliveryCharges]);

  const groupedCartItems = useMemo(() => {
    const groups = {};
    
    cartItems.forEach(item => {
      const customKey = item.custom ? JSON.stringify(item.custom) : 'no-custom';
      const groupKey = `${item.productId || item._id || item.name}-${customKey}`;
      
      if (!groups[groupKey]) {
        const unitPrice = item.actualPrice || item.price || item.basePrice || 0;
        groups[groupKey] = {
          ...item,
          quantity: item.quantity || 1,
          groupKey,
          unitPrice, // Store the actual unit price (discounted if applicable)
          totalPrice: unitPrice * (item.quantity || 1)
        };
      } else {
        // If there are multiple items with same groupKey, sum their quantities
        const unitPrice = groups[groupKey].actualPrice || groups[groupKey].price || groups[groupKey].basePrice || 0;
        groups[groupKey].quantity = (item.quantity || 1);
        groups[groupKey].totalPrice = unitPrice * groups[groupKey].quantity;
      }
    });
    
    return Object.values(groups);
  }, [cartItems]);

  // Enhanced cart validation and error handling
  const updateCartState = useCallback((items) => {
    try {
      dispatch(saveUserCart(items));
      setCartErrors({}); // Clear errors when cart updates successfully
    } catch (error) {
      console.error('Failed to update cart:', error);
      alert('Failed to update cart. Please try again.');
    }
  }, [dispatch]);

  // Apply promo code
  const applyPromoCode = useCallback(async () => {
    if (!promoCode.trim()) return;
    
    setIsLoading(true);
    try {
      const response = await fetch('http://192.168.120.133:5000/api/promotions/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ 
          code: promoCode,
          cartTotal: subtotal,
          items: cartItems 
        })
      });
      
      if (response.ok) {
        const promoData = await response.json();
        setDiscount(promoData.discount);
        setAppliedPromo(promoData);
        alert(`Promo code applied! You saved Rs.${promoData.discount}`);
      } else {
        const error = await response.json();
        alert(error.message || 'Invalid promo code');
      }
    } catch (error) {
      alert('Failed to apply promo code');
    } finally {
      setIsLoading(false);
    }
  }, [promoCode, cartItems]);

  // Remove promo code
  const removePromoCode = useCallback(() => {
    setDiscount(0);
    setAppliedPromo(null);
    setPromoCode('');
  }, []);

  // Save for later functionality
  const saveForLater = useCallback((item) => {
    const confirmSave = window.confirm(`Save "${item.name}" for later?`);
    if (!confirmSave) return;

    const updatedSaved = [...savedForLater, { ...item, savedAt: new Date().toISOString() }];
    setSavedForLater(updatedSaved);
    localStorage.setItem('savedForLater', JSON.stringify(updatedSaved));
    
    // Remove from cart
    handleRemove(item);
    
    alert(`"${item.name}" has been saved for later`);
  }, [savedForLater, handleRemove]);

  // Move item back to cart from saved
  const moveToCart = useCallback((savedItem) => {
    const confirmMove = window.confirm(`Move "${savedItem.name}" back to cart?`);
    if (!confirmMove) return;

    const updatedCart = [...cartItems, { ...savedItem, quantity: 1 }];
    updateCartState(updatedCart);
    
    const updatedSaved = savedForLater.filter(item => item._id !== savedItem._id);
    setSavedForLater(updatedSaved);
    localStorage.setItem('savedForLater', JSON.stringify(updatedSaved));
    
    alert(`"${savedItem.name}" has been moved back to cart`);
  }, [cartItems, savedForLater, updateCartState]);

  // Bulk operations
  const clearCart = useCallback(() => {
    const confirmClear = window.confirm('Are you sure you want to clear your entire cart?');
    if (!confirmClear) return;
    
    updateCartState([]);
    alert('Cart has been cleared');
  }, [updateCartState]);

  // Share cart functionality
  const shareCart = useCallback(() => {
    const cartSummary = {
      items: cartItems.map(item => ({
        name: item.name,
        quantity: item.quantity,
        price: item.actualPrice || item.price || item.basePrice
      })),
      total: total,
      itemCount: cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0)
    };
    
    const shareText = `Check out my cart from Fashion Store!\n\nItems: ${cartSummary.itemCount}\nTotal: Rs.${cartSummary.total}\n\nItems:\n${cartSummary.items.map(item => `- ${item.name} (${item.quantity}x Rs.${item.price})`).join('\n')}`;
    
    if (navigator.share) {
      navigator.share({
        title: 'My Fashion Store Cart',
        text: shareText
      });
    } else {
      navigator.clipboard.writeText(shareText);
      alert('Cart summary copied to clipboard!');
    }
  }, [cartItems, total]);

  // Estimate delivery date with more accuracy
  const getDetailedDeliveryEstimate = useCallback((option) => {
    const now = new Date();
    const isWeekend = now.getDay() === 0 || now.getDay() === 6;
    const isHoliday = false; // Could be enhanced with holiday API
    
    let baseDeliveryDays = {
      standard: 5,
      express: 2,
      overnight: 1
    }[option] || 5;
    
    // Adjust for weekends and holidays
    if (isWeekend || isHoliday) {
      baseDeliveryDays += 1;
    }
    
    const deliveryDate = new Date(now.getTime() + (baseDeliveryDays * 24 * 60 * 60 * 1000));
    
    return {
      date: deliveryDate.toLocaleDateString(),
      dayName: deliveryDate.toLocaleDateString('en-US', { weekday: 'long' }),
      businessDays: baseDeliveryDays,
      isRushDelivery: option !== 'standard'
    };
  }, []);

  // Save for later functionality
  const handleRemove = useCallback((groupedItem) => {
    const itemName = groupedItem.name;
    const confirmRemoval = window.confirm(`Are you sure you want to remove "${itemName}" from your cart?`);
    
    if (!confirmRemoval) return;

    const customKey = groupedItem.custom ? JSON.stringify(groupedItem.custom) : 'no-custom';
    const targetGroupKey = `${groupedItem.productId || groupedItem._id || groupedItem.name}-${customKey}`;
    
    const updated = cartItems.filter(item => {
      const itemCustomKey = item.custom ? JSON.stringify(item.custom) : 'no-custom';
      const itemGroupKey = `${item.productId || item._id || item.name}-${itemCustomKey}`;
      return itemGroupKey !== targetGroupKey;
    });
    
    updateCartState(updated);
    
    // Show success message
    const successMessage = `"${itemName}" has been removed from your cart`;
    alert(successMessage);
  }, [cartItems, updateCartState]);

  // Enhanced edit product functionality
  const handleEditProduct = useCallback((item) => {
    const editData = {
      ...item,
      returnUrl: '/cart',
      editMode: true
    };
    localStorage.setItem('editItem', JSON.stringify(editData));
    localStorage.setItem('cartBackup', JSON.stringify(cartItems));
    navigate('/products');
  }, [cartItems, navigate]);

  // Enhanced quantity change with better validation
  const handleQuantityChange = useCallback((groupedItem, delta) => {
    const newQty = groupedItem.quantity + delta;
    const maxQuantity = 10; // Increased limit
    const productName = groupedItem.name;

    // Validation checks
    if (newQty < 1) {
      alert('Quantity cannot be less than 1');
      return;
    }

    if (newQty > maxQuantity) {
      alert(`Maximum quantity allowed is ${maxQuantity} items per product configuration`);
      return;
    }

    // Check stock availability (if available in item data)
    if (groupedItem.stockQuantity && newQty > groupedItem.stockQuantity) {
      alert(`Only ${groupedItem.stockQuantity} items available in stock`);
      return;
    }

    try {
      // Create updated cart state
      const updatedCart = cartItems.map(item => {
        const itemCustomKey = item.custom ? JSON.stringify(item.custom) : 'no-custom';
        const itemGroupKey = `${item.productId || item._id || item.name}-${itemCustomKey}`;
        
        const groupedCustomKey = groupedItem.custom ? JSON.stringify(groupedItem.custom) : 'no-custom';
        const groupedGroupKey = `${groupedItem.productId || groupedItem._id || groupedItem.name}-${groupedCustomKey}`;
        
        if (itemGroupKey === groupedGroupKey) {
          return {
            ...item,
            quantity: newQty,
            lastModified: new Date().toISOString()
          };
        }
        
        return item;
      });

      updateCartState(updatedCart);
      
      // Success feedback
      const action = delta > 0 ? 'increased' : 'decreased';
      console.log(`Quantity ${action} for "${productName}" to ${newQty}`);
      
    } catch (error) {
      console.error('Failed to update quantity:', error);
      alert('Failed to update quantity. Please try again.');
    }
  }, [cartItems, updateCartState]);

  // Comprehensive checkout process with multiple steps
  const handleCheckout = useCallback(async () => {
    const user = JSON.parse(localStorage.getItem('user'));
    
    // Pre-checkout validations
    if (!user?.username) {
      alert('Please log in to continue with checkout');
      navigate('/login');
      return;
    }
    
    if (!paymentMethod) {
      alert('Please select a payment method to proceed');
      return;
    }

    if (cartItems.length === 0) {
      alert('Your cart is empty. Add items before checkout');
      return;
    }

    // Validate cart items availability
    setIsLoading(true);
    setCheckoutStep('processing');
    
    try {
      // Step 1: Validate items
      const isValid = await validateCartItems();
      if (!isValid) {
        alert('Some items in your cart are no longer available. Please review and update your cart.');
        setCheckoutStep('cart');
        return;
      }

      // Step 2: Calculate final totals
      const orderSummary = {
        userId: user._id,
        username: user.username,
        email: user.email || '',
        items: cartItems.map(item => ({
          ...item,
          finalPrice: item.actualPrice || item.price || item.basePrice || 0
        })),
        subtotal: subtotal,
        discount: discount,
        deliveryCharges: deliveryCharges,
        total: total,
        paymentMethod: paymentMethod,
        deliveryOption: deliveryOption,
        promoCode: appliedPromo?.code || null,
        orderDate: new Date().toISOString(),
        estimatedDelivery: calculateDeliveryDate(deliveryOption)
      };

      // Step 3: Process payment (simulate)
      await simulatePaymentProcessing(paymentMethod);

      // Step 4: Submit order to backend
      const response = await fetch('http://192.168.120.133:5000/api/orders/checkout', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(orderSummary),
      });

      if (response.ok) {
        const responseData = await response.json();
        
        // Step 5: Generate comprehensive receipt
        const receipt = generateEnhancedReceiptData(user, cartItems, orderSummary);
        setReceiptData(receipt);
        setShowReceipt(true);
        setCheckoutStep('complete');
        
        // Step 6: Update user preferences
        saveUserPreferences({
          preferredPayment: paymentMethod,
          preferredDelivery: deliveryOption
        });
        
        // Step 7: Clear cart and reset states
        updateCartState([]);
        setPaymentMethod('');
        setDiscount(0);
        setAppliedPromo(null);
        setPromoCode('');
        
        // Step 8: Update order history
        await loadOrderHistory();
        
        console.log('Order completed successfully:', responseData);
        
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Order submission failed');
      }
      
    } catch (error) {
      console.error('Checkout error:', error);
      setCheckoutStep('cart');
      
      let errorMessage = 'An error occurred during checkout. ';
      if (error.message.includes('network') || error.message.includes('fetch')) {
        errorMessage += 'Please check your internet connection and try again.';
      } else if (error.message.includes('payment')) {
        errorMessage += 'Payment processing failed. Please try a different payment method.';
      } else {
        errorMessage += error.message || 'Please try again later.';
      }
      
      alert(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [
    cartItems, paymentMethod, subtotal, discount, deliveryCharges, total, 
    deliveryOption, appliedPromo, validateCartItems, updateCartState, 
    saveUserPreferences, loadOrderHistory, navigate
  ]);

  // Calculate estimated delivery date
  const calculateDeliveryDate = useCallback((option) => {
    const now = new Date();
    const deliveryDays = {
      standard: 5,
      express: 2,
      overnight: 1
    };
    
    const days = deliveryDays[option] || 5;
    const deliveryDate = new Date(now.getTime() + (days * 24 * 60 * 60 * 1000));
    return deliveryDate.toLocaleDateString();
  }, []);

  // Simulate payment processing delay
  const simulatePaymentProcessing = useCallback(async (method) => {
    const processingTime = {
      'UPI': 2000,
      'Card': 3000,
      'Net Banking': 4000,
      'Wallet': 1500
    };
    
    const delay = processingTime[method] || 2000;
    return new Promise(resolve => setTimeout(resolve, delay));
  }, []);

  // Enhanced receipt data generation
  const generateEnhancedReceiptData = useCallback((user, items, orderSummary) => {
    const now = new Date();
    const orderId = 'ORD-' + now.getTime().toString().slice(-6) + Math.random().toString(36).substr(2, 4).toUpperCase();
    
    return {
      orderId,
      date: now.toLocaleDateString('en-IN', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      }),
      time: now.toLocaleTimeString('en-IN', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit' 
      }),
      customer: user.username,
      email: user.email || 'Not provided',
      phone: user.phone || 'Not provided',
      billingAddress: user.address || 'Not provided',
      items: items.map(item => ({
        name: item.name,
        sku: item.sku || item._id || 'N/A',
        category: item.category || 'General',
        quantity: item.quantity || 1,
        unitPrice: item.actualPrice || item.price || item.basePrice || 0,
        totalPrice: (item.actualPrice || item.price || item.basePrice || 0) * (item.quantity || 1),
        customizations: item.custom || {},
        isOnOffer: item.isOnOffer || false,
        originalPrice: item.price || item.basePrice || 0,
        savings: item.isOnOffer ? ((item.price || item.basePrice || 0) - (item.actualPrice || 0)) * (item.quantity || 1) : 0
      })),
      subtotal: orderSummary.subtotal,
      discount: orderSummary.discount,
      deliveryCharges: orderSummary.deliveryCharges,
      total: orderSummary.total,
      paymentMethod: orderSummary.paymentMethod,
      deliveryOption: orderSummary.deliveryOption,
      estimatedDelivery: orderSummary.estimatedDelivery,
      promoCode: orderSummary.promoCode,
      orderStatus: 'Confirmed',
      trackingNumber: 'TRK' + orderId.slice(-8),
      totalSavings: items.reduce((sum, item) => {
        if (item.isOnOffer) {
          return sum + ((item.price || item.basePrice || 0) - (item.actualPrice || 0)) * (item.quantity || 1);
        }
        return sum;
      }, 0) + orderSummary.discount,
      itemCount: items.reduce((sum, item) => sum + (item.quantity || 1), 0),
      timestamp: now.toISOString(),
      receiptNumber: 'RCP-' + orderId.slice(-8),
      storeName: 'Fashion Store',
      storeAddress: '123 Fashion Street, Style City, SC 12345',
      storePhone: '+91 98765 43210',
      storeEmail: 'support@fashionstore.com',
      website: 'www.fashionstore.com'
    };
  }, []);

  const printReceipt = () => {
    if (!receiptData) return;
    
    const receiptWindow = window.open('', '_blank', 'width=600,height=800');
    receiptWindow.document.write(`
      <html>
        <head>
          <title>Purchase Receipt - ${receiptData.orderId}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: 'Courier New', monospace; 
              background: #f5f5f5; 
              padding: 20px; 
              color: #333;
            }
            .receipt { 
              background: white; 
              padding: 30px; 
              border-radius: 8px; 
              box-shadow: 0 4px 8px rgba(0,0,0,0.1);
              max-width: 500px;
              margin: 0 auto;
            }
            .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; }
            .store-name { font-size: 24px; font-weight: bold; margin-bottom: 5px; }
            .receipt-title { font-size: 16px; color: #666; }
            .info-section { margin: 20px 0; }
            .info-row { display: flex; justify-content: space-between; margin: 5px 0; }
            .items-section { margin: 20px 0; }
            .item { margin: 15px 0; padding: 10px; border: 1px solid #eee; border-radius: 4px; }
            .item-name { font-weight: bold; font-size: 14px; }
            .item-details { color: #666; font-size: 12px; margin: 5px 0; }
            .item-price { text-align: right; font-weight: bold; }
            .customizations { background: #f9f9f9; padding: 5px; margin: 5px 0; border-radius: 3px; }
            .offer-badge { background: #dc2626; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px; }
            .total-section { border-top: 2px solid #333; padding-top: 15px; margin-top: 20px; }
            .total-row { display: flex; justify-content: space-between; margin: 5px 0; font-size: 16px; font-weight: bold; }
            .footer { text-align: center; margin-top: 20px; padding-top: 15px; border-top: 1px solid #ddd; color: #666; }
            .no-print { margin-top: 20px; text-align: center; }
            button { 
              padding: 10px 20px; 
              margin: 0 10px; 
              border: none; 
              border-radius: 4px; 
              cursor: pointer; 
              font-weight: bold;
            }
            .print-btn { background: #dc2626; color: white; }
            .close-btn { background: #6b7280; color: white; }
            @media print { 
              .no-print { display: none; } 
              body { background: white; }
              .receipt { box-shadow: none; }
            }
          </style>
        </head>
        <body>
          <div class="receipt">
            <div class="header">
              <div class="store-name">FASHION STORE</div>
              <div class="receipt-title">Purchase Receipt</div>
            </div>
            
            <div class="info-section">
              <div class="info-row"><span>Order ID:</span><span>${receiptData.orderId}</span></div>
              <div class="info-row"><span>Date:</span><span>${receiptData.date}</span></div>
              <div class="info-row"><span>Time:</span><span>${receiptData.time}</span></div>
              <div class="info-row"><span>Customer:</span><span>${receiptData.customer}</span></div>
              <div class="info-row"><span>Email:</span><span>${receiptData.email}</span></div>
            </div>
            
            <div class="items-section">
              <h3>Items Purchased:</h3>
              ${receiptData.items.map(item => `
                <div class="item">
                  <div class="item-name">${item.name}</div>
                  <div class="item-details">
                    Quantity: ${item.quantity} × ₹${item.unitPrice} = ₹${item.totalPrice}
                    ${item.isOnOffer && item.originalPrice !== item.unitPrice ? 
                      `<br><span style="text-decoration: line-through; color: #999;">Original: ₹${item.originalPrice}</span> <span class="offer-badge">OFFER APPLIED!</span>` : ''}
                  </div>
                  ${Object.keys(item.customizations).length > 0 ? `
                    <div class="customizations">
                      <strong>Customizations:</strong> ${Object.entries(item.customizations).map(([k, v]) => `${k}: ${v}`).join(', ')}
                    </div>
                  ` : ''}
                </div>
              `).join('')}
            </div>
            
            <div class="total-section">
              <div class="total-row">
                <span>Total Amount:</span>
                <span>₹${receiptData.total}</span>
              </div>
              <div class="info-row">
                <span>Payment Method:</span>
                <span>${receiptData.paymentMethod}</span>
              </div>
            </div>
            
            <div class="footer">
              <p>Thank you for shopping with us!</p>
              <p>Visit us again soon!</p>
              <p style="margin-top: 10px; font-size: 12px;">Order placed on ${new Date(receiptData.timestamp).toLocaleString()}</p>
            </div>
          </div>
          
          <div class="no-print">
            <button class="print-btn" onclick="window.print()">Print Receipt</button>
            <button class="close-btn" onclick="window.close()">Close</button>
          </div>
        </body>
      </html>
    `);
    receiptWindow.document.close();
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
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
      overflowX: 'hidden'
    }}>

      {/* Loading Overlay */}
      {isLoading && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          color: 'white'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '50px',
              height: '50px',
              border: '3px solid #333',
              borderTop: '3px solid #dc2626',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 1rem'
            }}></div>
            <p style={{ fontSize: '1.2rem' }}>Processing...</p>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceipt && receiptData && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.9)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '2rem'
        }}>
          <div style={{
            background: 'white',
            color: 'black',
            borderRadius: '12px',
            padding: '2rem',
            maxWidth: '600px',
            maxHeight: '80vh',
            overflow: 'auto',
            position: 'relative'
          }}>
            <button 
              onClick={() => setShowReceipt(false)}
              style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                background: '#dc2626',
                color: 'white',
                border: 'none',
                borderRadius: '50%',
                width: '30px',
                height: '30px',
                cursor: 'pointer',
                fontSize: '1.2rem'
              }}
            >
              ×
            </button>

            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <h2 style={{ color: '#dc2626', marginBottom: '0.5rem' }}>Order Successful!</h2>
              <p style={{ color: '#666' }}>Thank you for your purchase</p>
              <p style={{ color: '#999', fontSize: '0.9rem' }}>Order ID: {receiptData.orderId}</p>
              <p style={{ color: '#999', fontSize: '0.9rem' }}>Tracking Number: {receiptData.trackingNumber}</p>
            </div>

            <div style={{ 
              background: '#f9f9f9', 
              padding: '1.5rem', 
              borderRadius: '8px',
              marginBottom: '1.5rem'
            }}>
              <h3 style={{ marginBottom: '1rem', color: '#333' }}>Receipt Details</h3>
              
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.9rem' }}>
                  <div><strong>Order ID:</strong> {receiptData.orderId}</div>
                  <div><strong>Receipt No:</strong> {receiptData.receiptNumber}</div>
                  <div><strong>Date:</strong> {receiptData.date}</div>
                  <div><strong>Time:</strong> {receiptData.time}</div>
                  <div><strong>Customer:</strong> {receiptData.customer}</div>
                  <div><strong>Status:</strong> {receiptData.orderStatus}</div>
                  <div><strong>Items:</strong> {receiptData.itemCount} items</div>
                  <div><strong>Delivery:</strong> {receiptData.estimatedDelivery}</div>
                </div>
              </div>

              {receiptData.totalSavings > 0 && (
                <div style={{ 
                  background: '#d4edda', 
                  color: '#155724', 
                  padding: '0.75rem', 
                  borderRadius: '6px', 
                  marginBottom: '1rem',
                  textAlign: 'center'
                }}>
                  <strong>You saved Rs.{receiptData.totalSavings} on this order!</strong>
                </div>
              )}

              <div style={{ marginBottom: '1rem' }}>
                <h4 style={{ marginBottom: '0.5rem', color: '#333' }}>Items Purchased:</h4>
                {receiptData.items.map((item, index) => (
                  <div key={index} style={{ 
                    background: 'white', 
                    padding: '1rem', 
                    borderRadius: '6px', 
                    marginBottom: '0.5rem',
                    border: '1px solid #ddd'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 'bold', marginBottom: '0.25rem' }}>{item.name}</div>
                        <div style={{ fontSize: '0.85rem', color: '#666' }}>
                          SKU: {item.sku} | Category: {item.category}
                          <br />
                          Qty: {item.quantity} close Rs.{item.unitPrice} = Rs.{item.totalPrice}
                          {item.isOnOffer && item.originalPrice !== item.unitPrice && (
                            <>
                              <br />
                              <span style={{ textDecoration: 'line-through', color: '#999' }}>Original: Rs.{item.originalPrice}</span>
                              <span style={{ 
                                background: '#dc2626', 
                                color: 'white', 
                                padding: '0.1rem 0.3rem', 
                                borderRadius: '3px', 
                                fontSize: '0.7rem', 
                                marginLeft: '0.3rem' 
                              }}>
                                OFFER
                              </span>
                              <span style={{ color: '#28a745', fontWeight: 'bold', marginLeft: '0.3rem' }}>
                                Saved: Rs.{item.savings}
                              </span>
                            </>
                          )}
                        </div>
                        {Object.keys(item.customizations).length > 0 && (
                          <div style={{ 
                            background: '#f0f0f0', 
                            padding: '0.25rem 0.5rem', 
                            borderRadius: '3px', 
                            fontSize: '0.8rem', 
                            marginTop: '0.25rem' 
                          }}>
                            <strong>Customizations:</strong> {Object.entries(item.customizations).map(([k, v]) => `${k}: ${v}`).join(', ')}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ 
                borderTop: '2px solid #333', 
                paddingTop: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal:</span>
                  <span>Rs.{receiptData.subtotal}</span>
                </div>
                {receiptData.discount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#28a745' }}>
                    <span>Discount {receiptData.promoCode ? `(${receiptData.promoCode})` : ''}:</span>
                    <span>-Rs.{receiptData.discount}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Delivery ({receiptData.deliveryOption}):</span>
                  <span>{receiptData.deliveryCharges === 0 ? 'FREE' : `Rs.${receiptData.deliveryCharges}`}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: 'bold', color: '#dc2626', borderTop: '1px solid #ddd', paddingTop: '0.5rem' }}>
                  <span>Total Amount:</span>
                  <span>Rs.{receiptData.total}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: '#666' }}>
                  <span>Payment Method:</span>
                  <span>{receiptData.paymentMethod}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: '#666' }}>
                  <span>Estimated Delivery:</span>
                  <span>{receiptData.estimatedDelivery}</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button
                onClick={printReceipt}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#dc2626',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  fontWeight: 'bold',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                Print Receipt
              </button>
              <button
                onClick={() => {
                  setShowReceipt(false);
                  navigate('/products');
                }}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  fontWeight: 'bold'
                }}
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      )}

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>

      <div
        style={{
          backgroundImage: `url('/images/header.jpg')`,
          height: '200px',
          width: '100%',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '2rem',
          fontWeight: 'bold',
          color: '#fff',
          position: 'relative'
        }}
      >
        <div style={{ 
          position: 'absolute', 
          inset: 0, 
          background: 'rgba(0,0,0,0.5)' 
        }}></div>
        <div style={{ position: 'relative', zIndex: 1 }}>Your Shopping Cart</div>
      </div>

      <header style={{ 
        background: '#222', 
        padding: '1rem 2rem', 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button 
            onClick={() => navigate('/products')} 
            style={{ 
              padding: '0.5rem 1rem',
              background: '#374151',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            ← Back to Products
          </button>
          <h2 style={{ margin: 0 }}>Fashion Store</h2>
        </div>
        <button 
          onClick={handleLogout} 
          style={{
            padding: '0.5rem 1rem',
            background: '#6b7280',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          Logout
        </button>
      </header>

      <div style={{ 
        width: '100%', 
        backgroundColor: '#111', 
        padding: '2rem', 
        minHeight: 'calc(100vh - 200px)',
        boxSizing: 'border-box'
      }}>
        <div
          style={{
            background: '#222',
            padding: '2rem',
            borderRadius: '12px',
            boxShadow: '0 0 15px rgba(0,0,0,0.4)',
            width: '100%',
            maxWidth: '100%',
            margin: '0 auto',
            boxSizing: 'border-box'
          }}
        >
          <h2 style={{ textAlign: 'center', marginBottom: '2rem' }}>
            Your Shopping Cart ({groupedCartItems.length} {groupedCartItems.length === 1 ? 'item' : 'items'})
            {total > 0 && (
              <div style={{ fontSize: '1rem', fontWeight: 'normal', color: '#ccc', marginTop: '0.5rem' }}>
                Cart Total: Rs.{total.toFixed(2)}
              </div>
            )}
          </h2>

          {/* Enhanced Cart Analytics Dashboard */}
          {cartItems.length > 0 && (
            <div style={{
              background: '#333',
              borderRadius: '8px',
              padding: '1.5rem',
              marginBottom: '2rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem'
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#dc2626' }}>
                  {cartAnalytics.totalItems}
                </div>
                <div style={{ fontSize: '0.9rem', color: '#ccc' }}>Total Items</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#28a745' }}>
                  Rs.{cartAnalytics.totalValue.toFixed(0)}
                </div>
                <div style={{ fontSize: '0.9rem', color: '#ccc' }}>Cart Value</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#ffc107' }}>
                  Rs.{cartAnalytics.averageItemPrice.toFixed(0)}
                </div>
                <div style={{ fontSize: '0.9rem', color: '#ccc' }}>Avg. Item Price</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#17a2b8' }}>
                  {loyaltyPoints}
                </div>
                <div style={{ fontSize: '0.9rem', color: '#ccc' }}>Loyalty Points</div>
              </div>
            </div>
          )}

          {/* Quick Actions Panel */}
          {cartItems.length > 0 && (
            <div style={{
              background: '#333',
              borderRadius: '8px',
              padding: '1rem',
              marginBottom: '2rem',
              display: 'flex',
              gap: '0.75rem',
              flexWrap: 'wrap',
              justifyContent: 'center'
            }}>
              <button
                onClick={() => setShowSavedItems(!showSavedItems)}
                style={{
                  padding: '0.5rem 1rem',
                  background: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                Saved Items ({savedForLater.length})
              </button>
              <button
                onClick={() => setShowOrderHistory(!showOrderHistory)}
                style={{
                  padding: '0.5rem 1rem',
                  background: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                Order History ({orderHistory.length})
              </button>
              <button
                onClick={shareCart}
                style={{
                  padding: '0.5rem 1rem',
                  background: '#17a2b8',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                Share Cart
              </button>
              <button
                onClick={clearCart}
                style={{
                  padding: '0.5rem 1rem',
                  background: '#dc2626',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                Clear Cart
              </button>
            </div>
          )}

          {/* Saved Items Panel */}
          {showSavedItems && savedForLater.length > 0 && (
            <div style={{
              background: '#333',
              borderRadius: '8px',
              padding: '1.5rem',
              marginBottom: '2rem'
            }}>
              <h3 style={{ marginBottom: '1rem', color: '#ffc107' }}>Saved for Later ({savedForLater.length} items)</h3>
              <div style={{ display: 'grid', gap: '1rem' }}>
                {savedForLater.map((item, index) => (
                  <div key={index} style={{
                    background: '#444',
                    padding: '1rem',
                    borderRadius: '6px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div>
                      <div style={{ fontWeight: 'bold' }}>{item.name}</div>
                      <div style={{ fontSize: '0.9rem', color: '#ccc' }}>
                        Saved on: {new Date(item.savedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      onClick={() => moveToCart(item)}
                      style={{
                        padding: '0.5rem 1rem',
                        background: '#28a745',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      Move to Cart
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Order History Panel */}
          {showOrderHistory && orderHistory.length > 0 && (
            <div style={{
              background: '#333',
              borderRadius: '8px',
              padding: '1.5rem',
              marginBottom: '2rem'
            }}>
              <h3 style={{ marginBottom: '1rem', color: '#17a2b8' }}>Recent Orders</h3>
              <div style={{ display: 'grid', gap: '1rem' }}>
                {orderHistory.map((order, index) => (
                  <div key={index} style={{
                    background: '#444',
                    padding: '1rem',
                    borderRadius: '6px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ fontWeight: 'bold' }}>Order #{order.orderId || order._id?.slice(-8)}</span>
                      <span style={{ color: '#28a745' }}>Rs.{order.total}</span>
                    </div>
                    <div style={{ fontSize: '0.9rem', color: '#ccc' }}>
                      {new Date(order.orderDate || order.createdAt).toLocaleDateString()} | {order.items?.length || 0} items
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {groupedCartItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <div style={{ 
                fontSize: '4rem', 
                marginBottom: '1rem',
                color: '#666',
                textAlign: 'center'
              }}>
                <svg width="80" height="80" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M7 4V2C7 1.45 7.45 1 8 1H16C16.55 1 17 1.45 17 2V4H20C20.55 4 21 4.45 21 5S20.55 6 20 6H19V19C19 20.1 18.1 21 17 21H7C5.9 21 5 20.1 5 19V6H4C3.45 6 3 5.55 3 5S3.45 4 4 4H7ZM9 3V4H15V3H9ZM7 6V19H17V6H7Z"/>
                  <path d="M9 8V17H11V8H9ZM13 8V17H15V8H13Z"/>
                </svg>
              </div>
              <h3 style={{ marginBottom: '1rem', color: '#ccc' }}>Your cart is empty</h3>
              <p style={{ fontSize: '1.1rem', marginBottom: '2rem', color: '#999' }}>
                Looks like you haven't added any items to your cart yet.
              </p>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button 
                  onClick={() => navigate('/products')} 
                  style={{ 
                    padding: '1rem 2rem',
                    background: '#dc2626',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '1.1rem',
                    fontWeight: 'bold'
                  }}
                >
                  Start Shopping
                </button>
                {orderHistory.length > 0 && (
                  <button
                    onClick={() => setShowOrderHistory(true)}
                    style={{
                      padding: '1rem 2rem',
                      background: '#6b7280',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '1.1rem',
                      fontWeight: 'bold'
                    }}
                  >
                    View Order History
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div style={{ 
                display: 'grid', 
                gap: '1rem',
                gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
                marginBottom: '2rem'
              }}>
                {groupedCartItems.map((item, index) => {
                return (
                <div
                  key={item.groupKey || index}
                  style={{
                    background: '#333',
                    borderRadius: '8px',
                    padding: '1.5rem',
                    marginBottom: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ marginRight: '1rem', flexShrink: 0 }}>
                      {item.image && (
                        <img 
                          src={item.image.startsWith('http') ? item.image : `/images/${item.image}`} 
                          alt={item.name}
                          style={{ 
                            width: '80px', 
                            height: '80px', 
                            objectFit: 'cover', 
                            borderRadius: '6px',
                            border: '2px solid #555'
                          }} 
                        />
                      )}
                    </div>
                    
                    <div style={{ flex: 1 }}>
                      <h4 style={{ margin: 0, marginBottom: '0.5rem', color: '#fff' }}>{item.name}</h4>
                      <div style={{ margin: 0, color: '#ccc', fontSize: '0.9rem' }}>
                        {/* Show offer pricing if available */}
                        {item.isOnOffer && item.actualPrice && item.actualPrice !== (item.price || item.basePrice) ? (
                          <div>
                            <span style={{ 
                              textDecoration: 'line-through', 
                              color: '#999', 
                              marginRight: '0.5rem' 
                            }}>
                              ₹{item.price || item.basePrice} each
                            </span>
                            <span style={{ color: '#dc2626', fontWeight: 'bold' }}>
                              ₹{item.actualPrice} each
                            </span>
                            <span style={{ 
                              background: '#dc2626', 
                              color: 'white', 
                              padding: '0.1rem 0.4rem', 
                              borderRadius: '4px', 
                              fontSize: '0.7rem', 
                              marginLeft: '0.5rem' 
                            }}>
                              OFFER
                            </span>
                          </div>
                        ) : (
                          <span>₹{item.unitPrice || item.price || item.basePrice} each</span>
                        )}
                      </div>
                      
                      {item.custom && Object.keys(item.custom).length > 0 && (
                        <div style={{ marginTop: '0.5rem' }}>
                          {Object.entries(item.custom).map(([k, v]) => (
                            <span key={k} style={{ 
                              fontSize: '0.8rem', 
                              background: '#555', 
                              padding: '0.2rem 0.5rem',
                              borderRadius: '4px',
                              marginRight: '0.5rem',
                              display: 'inline-block',
                              marginBottom: '0.2rem'
                            }}>
                              {k}: {v}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 'bold', color: '#dc2626' }}>
                        ₹{item.totalPrice}
                      </p>
                    </div>
                  </div>

                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    paddingTop: '1rem',
                    borderTop: '1px solid #555'
                  }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      background: '#444',
                      padding: '0.5rem',
                      borderRadius: '6px'
                    }}>
                      <button
                        onClick={() => handleQuantityChange(item, -1)}
                        disabled={(item.quantity || 1) <= 1}
                        style={{
                          background: (item.quantity || 1) <= 1 ? '#666' : '#dc2626',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          width: '30px',
                          height: '30px',
                          cursor: (item.quantity || 1) <= 1 ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.2rem',
                          fontWeight: 'bold'
                        }}
                      >
                        -
                      </button>
                      
                      <span style={{ 
                        minWidth: '40px', 
                        textAlign: 'center',
                        fontSize: '1.1rem',
                        fontWeight: 'bold'
                      }}>
                        {item.quantity || 1}
                      </span>
                      
                      <button
                        onClick={() => handleQuantityChange(item, 1)}
                        disabled={(item.quantity || 1) >= 5}
                        style={{
                          background: (item.quantity || 1) >= 5 ? '#666' : '#dc2626',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          width: '30px',
                          height: '30px',
                          cursor: (item.quantity || 1) >= 5 ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.2rem',
                          fontWeight: 'bold'
                        }}
                      >
                        +
                      </button>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => handleEditProduct(item)}
                        style={{
                          padding: '0.5rem 1rem',
                          background: '#6b7280',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                          fontWeight: 'bold'
                        }}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => saveForLater(item)}
                        style={{
                          padding: '0.5rem 1rem',
                          background: '#ffc107',
                          color: '#000',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                          fontWeight: 'bold'
                        }}
                      >
                        Save for Later
                      </button>
                      <button
                        onClick={() => handleRemove(item)}
                        style={{
                          padding: '0.5rem 1rem',
                          background: '#dc2626',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                          fontWeight: 'bold'
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
                )})}
              </div>

              <div style={{ 
                background: '#333',
                borderRadius: '8px',
                padding: '2rem',
                marginTop: '2rem'
              }}>
                {/* Order Summary Header */}
                <h3 style={{ textAlign: 'center', fontSize: '1.5rem', color: '#dc2626', marginBottom: '2rem' }}>
                  Order Summary
                </h3>

                {/* Promo Code Section */}
                <div style={{ 
                  background: '#444', 
                  padding: '1rem', 
                  borderRadius: '6px', 
                  marginBottom: '1.5rem' 
                }}>
                  <h4 style={{ marginBottom: '1rem', color: '#fff' }}>Promo Code</h4>
                  {appliedPromo ? (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: '#28a745', fontWeight: 'bold' }}>
                        {appliedPromo.code} Applied! (-Rs.{discount})
                      </span>
                      <button
                        onClick={removePromoCode}
                        style={{
                          background: '#dc2626',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          padding: '0.5rem 1rem',
                          cursor: 'pointer'
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        type="text"
                        placeholder="Enter promo code"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                        style={{
                          flex: 1,
                          padding: '0.75rem',
                          border: '1px solid #666',
                          borderRadius: '4px',
                          background: '#555',
                          color: 'white'
                        }}
                      />
                      <button
                        onClick={applyPromoCode}
                        disabled={!promoCode.trim() || isLoading}
                        style={{
                          padding: '0.75rem 1rem',
                          background: promoCode.trim() && !isLoading ? '#28a745' : '#666',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: promoCode.trim() && !isLoading ? 'pointer' : 'not-allowed'
                        }}
                      >
                        Apply
                      </button>
                    </div>
                  )}
                </div>

                {/* Delivery Options */}
                <div style={{ 
                  background: '#444', 
                  padding: '1rem', 
                  borderRadius: '6px', 
                  marginBottom: '1.5rem' 
                }}>
                  <h4 style={{ marginBottom: '1rem', color: '#fff' }}>Delivery Options</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {[
                      { value: 'standard', label: 'Standard Delivery (5-7 days)', price: 0 },
                      { value: 'express', label: 'Express Delivery (2-3 days)', price: 99 },
                      { value: 'overnight', label: 'Overnight Delivery (Next day)', price: 199 }
                    ].map(option => (
                      <label key={option.value} style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '0.5rem', 
                        cursor: 'pointer',
                        padding: '0.5rem',
                        borderRadius: '4px',
                        background: deliveryOption === option.value ? '#555' : 'transparent'
                      }}>
                        <input
                          type="radio"
                          value={option.value}
                          name="delivery"
                          onChange={(e) => setDeliveryOption(e.target.value)}
                          checked={deliveryOption === option.value}
                        />
                        <span style={{ flex: 1 }}>{option.label}</span>
                        <span style={{ fontWeight: 'bold', color: option.price === 0 ? '#28a745' : '#fff' }}>
                          {option.price === 0 ? 'FREE' : `Rs.${option.price}`}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Order Totals with Enhanced Breakdown */}
                <div style={{ 
                  background: '#444', 
                  padding: '1rem', 
                  borderRadius: '6px', 
                  marginBottom: '1.5rem' 
                }}>
                  <h4 style={{ marginBottom: '1rem', color: '#fff' }}>Price Breakdown</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Subtotal ({cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0)} items):</span>
                      <span>Rs.{subtotal.toFixed(2)}</span>
                    </div>
                    {discount > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#28a745' }}>
                        <span>Discount {appliedPromo?.code ? `(${appliedPromo.code})` : ''}:</span>
                        <span>-Rs.{discount.toFixed(2)}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Estimated Tax (GST 8%):</span>
                      <span>Rs.{estimatedTax.toFixed(2)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Delivery Charges:</span>
                      <span style={{ color: deliveryCharges === 0 ? '#28a745' : '#fff' }}>
                        {deliveryCharges === 0 ? 'FREE' : `Rs.${deliveryCharges}`}
                      </span>
                    </div>
                    {loyaltyPoints > 100 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#ffc107' }}>
                        <span>Loyalty Discount Available:</span>
                        <span>-Rs.{Math.floor(loyaltyPoints / 100) * 10}</span>
                      </div>
                    )}
                    <hr style={{ border: '1px solid #666', margin: '0.5rem 0' }} />
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      fontSize: '1.3rem', 
                      fontWeight: 'bold', 
                      color: '#dc2626' 
                    }}>
                      <span>Total Amount:</span>
                      <span>Rs.{(total + estimatedTax).toFixed(2)}</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#999', textAlign: 'center', marginTop: '0.5rem' }}>
                      *Final price inclusive of all taxes and charges
                    </div>
                  </div>
                </div>

                {/* Delivery Information */}
                <div style={{ 
                  background: '#444', 
                  padding: '1rem', 
                  borderRadius: '6px', 
                  marginBottom: '1.5rem' 
                }}>
                  <h4 style={{ marginBottom: '1rem', color: '#fff' }}>Delivery Information</h4>
                  {(() => {
                    const deliveryInfo = getDetailedDeliveryEstimate(deliveryOption);
                    return (
                      <div style={{ fontSize: '0.9rem', color: '#ccc' }}>
                        <div>Expected delivery: <strong>{deliveryInfo.date} ({deliveryInfo.dayName})</strong></div>
                        <div>Business days: {deliveryInfo.businessDays} days</div>
                        {deliveryInfo.isRushDelivery && (
                          <div style={{ color: '#ffc107', marginTop: '0.5rem' }}>
                            [RUSH] Rush delivery selected - Processing priority given
                          </div>
                        )}
                        {userProfile?.address && (
                          <div style={{ marginTop: '0.5rem' }}>
                            Delivering to: {userProfile.address}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Enhanced Payment Method Selection */}
                <div style={{ margin: '1.5rem 0' }}>
                  <h4 style={{ marginBottom: '1rem' }}>
                    Select Payment Method <span style={{ color: '#dc2626' }}>*</span>
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem' }}>
                    {[
                      { value: 'UPI', label: 'UPI Payment', icon: 'UPI', description: 'Instant & Secure' },
                      { value: 'Card', label: 'Credit/Debit Card', icon: 'CARD', description: 'All major cards' },
                      { value: 'Net Banking', label: 'Net Banking', icon: 'BANK', description: 'All banks supported' },
                      { value: 'Wallet', label: 'Digital Wallet', icon: 'WALLET', description: 'Quick payments' },
                      { value: 'EMI', label: 'EMI Options', icon: 'EMI', description: 'No cost EMI' },
                      { value: 'COD', label: 'Cash on Delivery', icon: 'COD', description: 'Pay at doorstep' }
                    ].map(method => (
                      <label key={method.value} style={{ 
                        display: 'flex', 
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '0.5rem', 
                        cursor: 'pointer',
                        padding: '1rem',
                        border: `2px solid ${paymentMethod === method.value ? '#dc2626' : '#666'}`,
                        borderRadius: '6px',
                        background: paymentMethod === method.value ? '#dc2626' : 'transparent',
                        transition: 'all 0.3s ease',
                        position: 'relative'
                      }}>
                        <input
                          type="radio"
                          value={method.value}
                          name="pay"
                          onChange={() => setPaymentMethod(method.value)}
                          checked={paymentMethod === method.value}
                          style={{ position: 'absolute', top: '0.5rem', right: '0.5rem' }}
                        />
                        <div style={{ 
                          fontSize: '0.8rem', 
                          fontWeight: 'bold',
                          background: paymentMethod === method.value ? 'rgba(255,255,255,0.2)' : '#555',
                          padding: '0.25rem 0.5rem',
                          borderRadius: '3px',
                          color: paymentMethod === method.value ? 'white' : '#ccc'
                        }}>
                          {method.icon}
                        </div>
                        <span style={{ 
                          fontSize: '0.85rem', 
                          textAlign: 'center',
                          color: paymentMethod === method.value ? 'white' : '#ccc',
                          fontWeight: 'bold'
                        }}>
                          {method.label}
                        </span>
                        <span style={{ 
                          fontSize: '0.7rem', 
                          textAlign: 'center',
                          color: paymentMethod === method.value ? '#ffcccc' : '#999'
                        }}>
                          {method.description}
                        </span>
                      </label>
                    ))}
                  </div>
                  
                  {/* Payment Security Notice */}
                  <div style={{
                    background: '#e8f5e8',
                    color: '#2d6a2d',
                    padding: '0.75rem',
                    borderRadius: '4px',
                    marginTop: '1rem',
                    fontSize: '0.9rem',
                    textAlign: 'center'
                  }}>
                    [SECURE] Your payment information is secured with 256-bit SSL encryption
                  </div>
                </div>

                {/* Enhanced Checkout Button */}
                <button
                  onClick={handleCheckout}
                  disabled={isLoading || !paymentMethod}
                  style={{ 
                    width: '100%',
                    padding: '1.25rem',
                    background: isLoading ? '#999' : !paymentMethod ? '#666' : '#dc2626',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: isLoading || !paymentMethod ? 'not-allowed' : 'pointer',
                    fontSize: '1.2rem',
                    fontWeight: 'bold',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.75rem',
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'all 0.3s ease'
                  }}
                >
                  {isLoading ? (
                    <>
                      <div style={{
                        width: '24px',
                        height: '24px',
                        border: '3px solid #333',
                        borderTop: '3px solid white',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite'
                      }}></div>
                      Processing Payment...
                    </>
                  ) : !paymentMethod ? (
                    'Select Payment Method to Continue'
                  ) : (
                    <>
                      <span>Secure Checkout</span>
                      <span style={{ 
                        fontSize: '1rem',
                        background: 'rgba(255,255,255,0.2)',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '4px'
                      }}>
                        Rs.{(total + estimatedTax).toFixed(2)}
                      </span>
                    </>
                  )}
                </button>

                {/* Checkout Security Information */}
                <div style={{
                  marginTop: '1rem',
                  padding: '0.75rem',
                  background: '#f8f9fa',
                  color: '#333',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  textAlign: 'center'
                }}>
                  <div style={{ marginBottom: '0.5rem', fontWeight: 'bold' }}>
                    Why shop with us?
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.5rem' }}>
                    <div>✓ Secure payments</div>
                    <div>✓ Easy returns</div>
                    <div>✓ Fast delivery</div>
                    <div>✓ 24/7 support</div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Cart Recovery Section */}
          {cartItems.length === 0 && (
            <div style={{
              background: '#333',
              borderRadius: '8px',
              padding: '1.5rem',
              marginTop: '1rem',
              textAlign: 'center'
            }}>
              <h4 style={{ marginBottom: '1rem' }}>Recently Viewed or Saved Items</h4>
              {savedForLater.length > 0 ? (
                <div>
                  <p style={{ marginBottom: '1rem', color: '#ccc' }}>
                    You have {savedForLater.length} items saved for later
                  </p>
                  <button
                    onClick={() => setShowSavedItems(true)}
                    style={{
                      padding: '0.75rem 1.5rem',
                      background: '#ffc107',
                      color: '#000',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: 'bold'
                    }}
                  >
                    View Saved Items
                  </button>
                </div>
              ) : (
                <p style={{ color: '#999' }}>
                  No saved items. Start shopping to build your collection!
                </p>
              )}
            </div>
          )}
        </div>

        {/* Enhanced Footer Information */}
        <div style={{
          background: '#222',
          borderRadius: '8px',
          padding: '2rem',
          marginTop: '2rem',
          textAlign: 'center'
        }}>
          <h3 style={{ marginBottom: '1rem', color: '#dc2626' }}>Shopping with Confidence</h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1.5rem',
            marginBottom: '1.5rem'
          }}>
            <div>
              <h4 style={{ marginBottom: '0.5rem', color: '#fff' }}>Secure Shopping</h4>
              <p style={{ color: '#ccc', fontSize: '0.9rem' }}>
                256-bit SSL encryption protects your personal and payment information
              </p>
            </div>
            <div>
              <h4 style={{ marginBottom: '0.5rem', color: '#fff' }}>Easy Returns</h4>
              <p style={{ color: '#ccc', fontSize: '0.9rem' }}>
                30-day return policy with free return shipping on eligible items
              </p>
            </div>
            <div>
              <h4 style={{ marginBottom: '0.5rem', color: '#fff' }}>Fast Delivery</h4>
              <p style={{ color: '#ccc', fontSize: '0.9rem' }}>
                Express delivery available with real-time tracking updates
              </p>
            </div>
            <div>
              <h4 style={{ marginBottom: '0.5rem', color: '#fff' }}>Customer Support</h4>
              <p style={{ color: '#ccc', fontSize: '0.9rem' }}>
                24/7 customer service via chat, email, or phone support
              </p>
            </div>
          </div>
          
          {/* Cart Statistics */}
          {cartItems.length > 0 && (
            <div style={{
              background: '#333',
              padding: '1rem',
              borderRadius: '6px',
              marginTop: '1rem'
            }}>
              <h4 style={{ marginBottom: '0.5rem' }}>Cart Summary</h4>
              <div style={{ fontSize: '0.9rem', color: '#ccc' }}>
                Last updated: {cartAnalytics.lastUpdated ? new Date(cartAnalytics.lastUpdated).toLocaleString() : 'Never'}
                {loyaltyPoints > 0 && (
                  <div style={{ marginTop: '0.25rem' }}>
                    Loyalty Points Balance: <span style={{ color: '#ffc107' }}>{loyaltyPoints} points</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
