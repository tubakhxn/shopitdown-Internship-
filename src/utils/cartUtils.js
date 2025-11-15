/**
 * Cart Utility Functions and Constants
 * Supporting the enhanced CartPage functionality
 */

// Cart Configuration Constants
export const CART_CONSTANTS = {
  MAX_QUANTITY_PER_ITEM: 10,
  MIN_QUANTITY_PER_ITEM: 1,
  MAX_CART_ITEMS: 50,
  TAX_RATE: 0.08, // 8% GST
  FREE_DELIVERY_THRESHOLD: 500,
  LOYALTY_POINTS_RATIO: 10, // 1 point per Rs.10 spent
  PROMO_CODE_LENGTH: 6
};

// Delivery Options Configuration
export const DELIVERY_OPTIONS = {
  standard: {
    label: 'Standard Delivery (5-7 days)',
    price: 0,
    days: 5,
    description: 'Free standard shipping'
  },
  express: {
    label: 'Express Delivery (2-3 days)',
    price: 99,
    days: 2,
    description: 'Faster delivery option'
  },
  overnight: {
    label: 'Overnight Delivery (Next day)',
    price: 199,
    days: 1,
    description: 'Next business day delivery'
  }
};

// Payment Methods Configuration
export const PAYMENT_METHODS = {
  UPI: {
    label: 'UPI Payment',
    icon: 'UPI',
    description: 'Instant & Secure',
    processingTime: 2000
  },
  Card: {
    label: 'Credit/Debit Card',
    icon: 'CARD',
    description: 'All major cards',
    processingTime: 3000
  },
  'Net Banking': {
    label: 'Net Banking',
    icon: 'BANK',
    description: 'All banks supported',
    processingTime: 4000
  },
  Wallet: {
    label: 'Digital Wallet',
    icon: 'WALLET',
    description: 'Quick payments',
    processingTime: 1500
  },
  EMI: {
    label: 'EMI Options',
    icon: 'EMI',
    description: 'No cost EMI',
    processingTime: 3500
  },
  COD: {
    label: 'Cash on Delivery',
    icon: 'COD',
    description: 'Pay at doorstep',
    processingTime: 1000
  }
};

/**
 * Calculate cart analytics and statistics
 * @param {Array} cartItems - Array of cart items
 * @returns {Object} Analytics object with totals and averages
 */
export const calculateCartAnalytics = (cartItems) => {
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    return {
      totalItems: 0,
      totalValue: 0,
      averageItemPrice: 0,
      uniqueProducts: 0,
      totalWeight: 0,
      lastUpdated: new Date().toISOString()
    };
  }

  const analytics = cartItems.reduce((acc, item) => {
    const quantity = item.quantity || 1;
    const unitPrice = item.actualPrice || item.price || item.basePrice || 0;
    const weight = item.weight || 0.5; // Default weight 0.5kg

    acc.totalItems += quantity;
    acc.totalValue += unitPrice * quantity;
    acc.totalWeight += weight * quantity;
    acc.uniqueProducts += 1;

    return acc;
  }, {
    totalItems: 0,
    totalValue: 0,
    totalWeight: 0,
    uniqueProducts: 0
  });

  analytics.averageItemPrice = analytics.uniqueProducts > 0 
    ? analytics.totalValue / analytics.totalItems 
    : 0;
  analytics.lastUpdated = new Date().toISOString();

  return analytics;
};

/**
 * Calculate estimated delivery date
 * @param {string} deliveryOption - Type of delivery
 * @param {Date} orderDate - Order placement date
 * @returns {Object} Delivery estimation details
 */
export const calculateDeliveryEstimate = (deliveryOption, orderDate = new Date()) => {
  const option = DELIVERY_OPTIONS[deliveryOption] || DELIVERY_OPTIONS.standard;
  const isWeekend = orderDate.getDay() === 0 || orderDate.getDay() === 6;
  
  let deliveryDays = option.days;
  
  // Add extra day for weekend orders
  if (isWeekend) {
    deliveryDays += 1;
  }
  
  const estimatedDate = new Date(orderDate.getTime() + (deliveryDays * 24 * 60 * 60 * 1000));
  
  return {
    date: estimatedDate.toLocaleDateString(),
    dayName: estimatedDate.toLocaleDateString('en-US', { weekday: 'long' }),
    businessDays: deliveryDays,
    isRushDelivery: deliveryOption !== 'standard',
    option: option
  };
};

/**
 * Calculate loyalty points based on purchase amount
 * @param {number} amount - Purchase amount
 * @returns {number} Loyalty points earned
 */
export const calculateLoyaltyPoints = (amount) => {
  return Math.floor(amount / CART_CONSTANTS.LOYALTY_POINTS_RATIO);
};

/**
 * Validate cart item constraints
 * @param {Object} item - Cart item
 * @param {number} newQuantity - New quantity to validate
 * @returns {Object} Validation result
 */
export const validateCartItem = (item, newQuantity) => {
  const errors = [];
  
  if (newQuantity < CART_CONSTANTS.MIN_QUANTITY_PER_ITEM) {
    errors.push(`Minimum quantity is ${CART_CONSTANTS.MIN_QUANTITY_PER_ITEM}`);
  }
  
  if (newQuantity > CART_CONSTANTS.MAX_QUANTITY_PER_ITEM) {
    errors.push(`Maximum quantity per item is ${CART_CONSTANTS.MAX_QUANTITY_PER_ITEM}`);
  }
  
  if (item.stockQuantity && newQuantity > item.stockQuantity) {
    errors.push(`Only ${item.stockQuantity} items available in stock`);
  }
  
  return {
    isValid: errors.length === 0,
    errors: errors
  };
};

/**
 * Calculate total tax amount
 * @param {number} subtotal - Subtotal amount
 * @returns {number} Tax amount
 */
export const calculateTax = (subtotal) => {
  return subtotal * CART_CONSTANTS.TAX_RATE;
};

/**
 * Check if free delivery is applicable
 * @param {number} cartValue - Total cart value
 * @returns {boolean} Whether free delivery applies
 */
export const isFreeDeliveryEligible = (cartValue) => {
  return cartValue >= CART_CONSTANTS.FREE_DELIVERY_THRESHOLD;
};

/**
 * Generate order ID
 * @returns {string} Unique order ID
 */
export const generateOrderId = () => {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.random().toString(36).substr(2, 4).toUpperCase();
  return `ORD-${timestamp}${random}`;
};

/**
 * Generate tracking number
 * @param {string} orderId - Order ID
 * @returns {string} Tracking number
 */
export const generateTrackingNumber = (orderId) => {
  return `TRK${orderId.slice(-8)}`;
};

/**
 * Generate receipt number
 * @param {string} orderId - Order ID
 * @returns {string} Receipt number
 */
export const generateReceiptNumber = (orderId) => {
  return `RCP-${orderId.slice(-8)}`;
};

/**
 * Format currency amount
 * @param {number} amount - Amount to format
 * @returns {string} Formatted currency string
 */
export const formatCurrency = (amount) => {
  return `Rs.${amount.toFixed(2)}`;
};

/**
 * Calculate total savings from offers and discounts
 * @param {Array} items - Cart items
 * @param {number} discount - Applied discount amount
 * @returns {number} Total savings
 */
export const calculateTotalSavings = (items, discount = 0) => {
  const offerSavings = items.reduce((total, item) => {
    if (item.isOnOffer && item.price && item.actualPrice) {
      const savings = (item.price - item.actualPrice) * (item.quantity || 1);
      return total + savings;
    }
    return total;
  }, 0);
  
  return offerSavings + discount;
};

/**
 * Group cart items by product and customizations
 * @param {Array} cartItems - Raw cart items
 * @returns {Array} Grouped cart items
 */
export const groupCartItems = (cartItems) => {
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
        unitPrice,
        totalPrice: unitPrice * (item.quantity || 1)
      };
    } else {
      // Merge quantities for same grouped items
      groups[groupKey].quantity += (item.quantity || 1);
      groups[groupKey].totalPrice = groups[groupKey].unitPrice * groups[groupKey].quantity;
    }
  });
  
  return Object.values(groups);
};

/**
 * Validate promo code format
 * @param {string} code - Promo code to validate
 * @returns {Object} Validation result
 */
export const validatePromoCode = (code) => {
  const trimmedCode = code.trim().toUpperCase();
  
  return {
    isValid: trimmedCode.length >= CART_CONSTANTS.PROMO_CODE_LENGTH && /^[A-Z0-9]+$/.test(trimmedCode),
    formattedCode: trimmedCode,
    error: trimmedCode.length < CART_CONSTANTS.PROMO_CODE_LENGTH 
      ? `Promo code must be at least ${CART_CONSTANTS.PROMO_CODE_LENGTH} characters`
      : !/^[A-Z0-9]+$/.test(trimmedCode)
      ? 'Promo code can only contain letters and numbers'
      : null
  };
};

export default {
  CART_CONSTANTS,
  DELIVERY_OPTIONS,
  PAYMENT_METHODS,
  calculateCartAnalytics,
  calculateDeliveryEstimate,
  calculateLoyaltyPoints,
  validateCartItem,
  calculateTax,
  isFreeDeliveryEligible,
  generateOrderId,
  generateTrackingNumber,
  generateReceiptNumber,
  formatCurrency,
  calculateTotalSavings,
  groupCartItems,
  validatePromoCode
};
