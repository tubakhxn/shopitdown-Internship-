/**
 * Cart Analytics Service
 * Provides advanced analytics and insights for cart behavior
 */

export class CartAnalyticsService {
  constructor() {
    this.events = [];
    this.sessionData = {
      sessionId: this.generateSessionId(),
      startTime: new Date(),
      pageViews: 0,
      cartActions: 0
    };
  }

  /**
   * Generate unique session ID
   * @returns {string} Session ID
   */
  generateSessionId() {
    return 'SESS-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Track cart event
   * @param {string} eventType - Type of event
   * @param {Object} eventData - Event details
   */
  trackEvent(eventType, eventData = {}) {
    const event = {
      id: this.generateEventId(),
      type: eventType,
      timestamp: new Date().toISOString(),
      sessionId: this.sessionData.sessionId,
      data: eventData,
      userAgent: navigator.userAgent,
      url: window.location.href
    };

    this.events.push(event);
    this.sessionData.cartActions++;

    // Store in localStorage for persistence
    this.persistAnalytics();

    // Send to backend analytics service (if available)
    this.sendToAnalytics(event);
  }

  /**
   * Generate unique event ID
   * @returns {string} Event ID
   */
  generateEventId() {
    return 'EVT-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);
  }

  /**
   * Track item addition to cart
   * @param {Object} item - Added item
   * @param {string} source - Source of addition (product_page, wishlist, etc.)
   */
  trackItemAdded(item, source = 'unknown') {
    this.trackEvent('item_added', {
      itemId: item._id || item.productId,
      itemName: item.name,
      itemPrice: item.actualPrice || item.price || item.basePrice,
      quantity: item.quantity || 1,
      source: source,
      category: item.category,
      customizations: item.custom || {}
    });
  }

  /**
   * Track item removal from cart
   * @param {Object} item - Removed item
   * @param {string} reason - Reason for removal
   */
  trackItemRemoved(item, reason = 'user_action') {
    this.trackEvent('item_removed', {
      itemId: item._id || item.productId,
      itemName: item.name,
      itemPrice: item.actualPrice || item.price || item.basePrice,
      quantity: item.quantity || 1,
      reason: reason,
      timeInCart: this.calculateTimeInCart(item)
    });
  }

  /**
   * Track quantity change
   * @param {Object} item - Modified item
   * @param {number} oldQuantity - Previous quantity
   * @param {number} newQuantity - New quantity
   */
  trackQuantityChanged(item, oldQuantity, newQuantity) {
    this.trackEvent('quantity_changed', {
      itemId: item._id || item.productId,
      itemName: item.name,
      oldQuantity: oldQuantity,
      newQuantity: newQuantity,
      change: newQuantity - oldQuantity
    });
  }

  /**
   * Track cart view
   * @param {Array} cartItems - Current cart items
   */
  trackCartViewed(cartItems) {
    const cartValue = cartItems.reduce((sum, item) => {
      const price = item.actualPrice || item.price || item.basePrice || 0;
      return sum + (price * (item.quantity || 1));
    }, 0);

    this.trackEvent('cart_viewed', {
      itemCount: cartItems.length,
      totalItems: cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0),
      cartValue: cartValue,
      categories: [...new Set(cartItems.map(item => item.category).filter(Boolean))]
    });

    this.sessionData.pageViews++;
  }

  /**
   * Track checkout started
   * @param {Array} cartItems - Cart items at checkout
   * @param {Object} checkoutData - Checkout form data
   */
  trackCheckoutStarted(cartItems, checkoutData) {
    const cartValue = cartItems.reduce((sum, item) => {
      const price = item.actualPrice || item.price || item.basePrice || 0;
      return sum + (price * (item.quantity || 1));
    }, 0);

    this.trackEvent('checkout_started', {
      itemCount: cartItems.length,
      cartValue: cartValue,
      paymentMethod: checkoutData.paymentMethod,
      deliveryOption: checkoutData.deliveryOption,
      promoCode: checkoutData.promoCode,
      discount: checkoutData.discount || 0
    });
  }

  /**
   * Track checkout completed
   * @param {Object} orderData - Order details
   */
  trackCheckoutCompleted(orderData) {
    this.trackEvent('checkout_completed', {
      orderId: orderData.orderId,
      orderValue: orderData.total,
      itemCount: orderData.items ? orderData.items.length : 0,
      paymentMethod: orderData.paymentMethod,
      deliveryOption: orderData.deliveryOption,
      processingTime: this.calculateCheckoutTime()
    });
  }

  /**
   * Track promo code usage
   * @param {string} code - Promo code
   * @param {boolean} success - Whether application was successful
   * @param {number} discount - Discount amount
   */
  trackPromoCodeUsed(code, success, discount = 0) {
    this.trackEvent('promo_code_used', {
      code: code,
      success: success,
      discount: discount,
      cartValue: this.getCurrentCartValue()
    });
  }

  /**
   * Track cart abandonment
   * @param {Array} cartItems - Items in abandoned cart
   * @param {string} stage - Stage where abandonment occurred
   */
  trackCartAbandoned(cartItems, stage = 'cart_page') {
    const cartValue = cartItems.reduce((sum, item) => {
      const price = item.actualPrice || item.price || item.basePrice || 0;
      return sum + (price * (item.quantity || 1));
    }, 0);

    this.trackEvent('cart_abandoned', {
      stage: stage,
      itemCount: cartItems.length,
      cartValue: cartValue,
      timeSpent: Date.now() - this.sessionData.startTime.getTime(),
      actionsPerformed: this.sessionData.cartActions
    });
  }

  /**
   * Get cart conversion funnel data
   * @returns {Object} Funnel analytics
   */
  getConversionFunnel() {
    const events = this.getSessionEvents();
    
    const funnel = {
      cartViews: events.filter(e => e.type === 'cart_viewed').length,
      itemsAdded: events.filter(e => e.type === 'item_added').length,
      itemsRemoved: events.filter(e => e.type === 'item_removed').length,
      checkoutStarted: events.filter(e => e.type === 'checkout_started').length,
      checkoutCompleted: events.filter(e => e.type === 'checkout_completed').length,
      promoCodeUsed: events.filter(e => e.type === 'promo_code_used').length
    };

    // Calculate conversion rates
    funnel.cartToCheckoutRate = funnel.cartViews > 0 
      ? (funnel.checkoutStarted / funnel.cartViews * 100).toFixed(2) 
      : 0;
    
    funnel.checkoutCompletionRate = funnel.checkoutStarted > 0 
      ? (funnel.checkoutCompleted / funnel.checkoutStarted * 100).toFixed(2) 
      : 0;

    return funnel;
  }

  /**
   * Get session summary
   * @returns {Object} Session analytics summary
   */
  getSessionSummary() {
    const events = this.getSessionEvents();
    const sessionDuration = Date.now() - this.sessionData.startTime.getTime();

    return {
      sessionId: this.sessionData.sessionId,
      duration: sessionDuration,
      pageViews: this.sessionData.pageViews,
      totalActions: this.sessionData.cartActions,
      events: events.length,
      conversionFunnel: this.getConversionFunnel(),
      mostCommonActions: this.getMostCommonActions(),
      averageTimePerAction: this.sessionData.cartActions > 0 
        ? (sessionDuration / this.sessionData.cartActions).toFixed(2) 
        : 0
    };
  }

  /**
   * Get most common actions in session
   * @returns {Array} Sorted list of actions by frequency
   */
  getMostCommonActions() {
    const events = this.getSessionEvents();
    const actionCounts = events.reduce((counts, event) => {
      counts[event.type] = (counts[event.type] || 0) + 1;
      return counts;
    }, {});

    return Object.entries(actionCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([action, count]) => ({ action, count }));
  }

  /**
   * Calculate time item spent in cart
   * @param {Object} item - Cart item
   * @returns {number} Time in milliseconds
   */
  calculateTimeInCart(item) {
    const addEvent = this.events.find(e => 
      e.type === 'item_added' && 
      (e.data.itemId === item._id || e.data.itemId === item.productId)
    );
    
    return addEvent ? Date.now() - new Date(addEvent.timestamp).getTime() : 0;
  }

  /**
   * Calculate checkout processing time
   * @returns {number} Time in milliseconds
   */
  calculateCheckoutTime() {
    const checkoutStartEvent = this.events
      .filter(e => e.type === 'checkout_started')
      .pop(); // Get latest checkout start
    
    return checkoutStartEvent 
      ? Date.now() - new Date(checkoutStartEvent.timestamp).getTime() 
      : 0;
  }

  /**
   * Get current cart value (mock implementation)
   * @returns {number} Current cart value
   */
  getCurrentCartValue() {
    // This would normally get actual cart value from state
    return 0;
  }

  /**
   * Get events for current session
   * @returns {Array} Session events
   */
  getSessionEvents() {
    return this.events.filter(event => event.sessionId === this.sessionData.sessionId);
  }

  /**
   * Persist analytics data to localStorage
   */
  persistAnalytics() {
    try {
      const analyticsData = {
        sessionData: this.sessionData,
        recentEvents: this.events.slice(-50) // Keep last 50 events
      };
      localStorage.setItem('cartAnalytics', JSON.stringify(analyticsData));
    } catch (error) {
      console.warn('Failed to persist analytics data:', error);
    }
  }

  /**
   * Load analytics data from localStorage
   */
  loadPersistedAnalytics() {
    try {
      const stored = localStorage.getItem('cartAnalytics');
      if (stored) {
        const data = JSON.parse(stored);
        this.events = data.recentEvents || [];
        // Don't restore session data as each page load is a new session
      }
    } catch (error) {
      console.warn('Failed to load persisted analytics:', error);
    }
  }

  /**
   * Send event to backend analytics service
   * @param {Object} event - Event to send
   */
  async sendToAnalytics(event) {
    try {
      // Only send in production or when analytics endpoint is available
      if (process.env.NODE_ENV === 'production' && process.env.REACT_APP_ANALYTICS_URL) {
        await fetch(process.env.REACT_APP_ANALYTICS_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(event)
        });
      }
    } catch (error) {
      // Silently fail - analytics shouldn't break the user experience
      console.debug('Analytics event send failed:', error);
    }
  }

  /**
   * Get analytics dashboard data
   * @returns {Object} Dashboard-ready analytics
   */
  getDashboardData() {
    return {
      session: this.getSessionSummary(),
      recentEvents: this.getSessionEvents().slice(-10),
      conversionMetrics: this.getConversionFunnel(),
      recommendations: this.getRecommendations()
    };
  }

  /**
   * Get personalized recommendations based on analytics
   * @returns {Array} Recommendations
   */
  getRecommendations() {
    const events = this.getSessionEvents();
    const recommendations = [];

    // Check for cart abandonment patterns
    const cartViews = events.filter(e => e.type === 'cart_viewed').length;
    const checkoutAttempts = events.filter(e => e.type === 'checkout_started').length;
    
    if (cartViews > 2 && checkoutAttempts === 0) {
      recommendations.push({
        type: 'abandonment_risk',
        message: 'User may be hesitating - consider showing incentives',
        priority: 'high'
      });
    }

    // Check for price sensitivity
    const promoCodeAttempts = events.filter(e => e.type === 'promo_code_used').length;
    if (promoCodeAttempts > 1) {
      recommendations.push({
        type: 'price_sensitive',
        message: 'User is price-conscious - highlight savings and offers',
        priority: 'medium'
      });
    }

    return recommendations;
  }

  /**
   * Reset analytics for new session
   */
  resetSession() {
    this.sessionData = {
      sessionId: this.generateSessionId(),
      startTime: new Date(),
      pageViews: 0,
      cartActions: 0
    };
  }
}

// Export singleton instance
export const cartAnalytics = new CartAnalyticsService();

// Load persisted data on initialization
cartAnalytics.loadPersistedAnalytics();

export default CartAnalyticsService;
