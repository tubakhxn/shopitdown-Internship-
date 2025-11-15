/**
 * Advanced Cart Validation Service
 * Provides comprehensive validation for cart operations
 */

import { CART_CONSTANTS } from './cartUtils.js';

export class CartValidationService {
  constructor() {
    this.validationRules = new Map();
    this.setupDefaultRules();
  }

  /**
   * Setup default validation rules
   */
  setupDefaultRules() {
    // Quantity validation
    this.addRule('quantity', (item, context) => {
      const quantity = context.newQuantity || item.quantity || 1;
      const errors = [];

      if (quantity < CART_CONSTANTS.MIN_QUANTITY_PER_ITEM) {
        errors.push(`Minimum quantity is ${CART_CONSTANTS.MIN_QUANTITY_PER_ITEM}`);
      }

      if (quantity > CART_CONSTANTS.MAX_QUANTITY_PER_ITEM) {
        errors.push(`Maximum quantity per item is ${CART_CONSTANTS.MAX_QUANTITY_PER_ITEM}`);
      }

      return errors;
    });

    // Stock validation
    this.addRule('stock', (item, context) => {
      const quantity = context.newQuantity || item.quantity || 1;
      const errors = [];

      if (item.stockQuantity && quantity > item.stockQuantity) {
        errors.push(`Only ${item.stockQuantity} items available in stock`);
      }

      if (item.discontinued) {
        errors.push('This item has been discontinued');
      }

      return errors;
    });

    // Cart size validation
    this.addRule('cartSize', (item, context) => {
      const errors = [];
      const currentCartSize = context.cartItems ? context.cartItems.length : 0;

      if (currentCartSize >= CART_CONSTANTS.MAX_CART_ITEMS) {
        errors.push(`Maximum ${CART_CONSTANTS.MAX_CART_ITEMS} items allowed in cart`);
      }

      return errors;
    });

    // Price validation
    this.addRule('price', (item, context) => {
      const errors = [];
      const price = item.actualPrice || item.price || item.basePrice;

      if (!price || price <= 0) {
        errors.push('Invalid item price');
      }

      if (price > 50000) { // High-value item check
        errors.push('High-value items require special processing');
      }

      return errors;
    });

    // Availability validation
    this.addRule('availability', (item, context) => {
      const errors = [];

      if (!item.available || item.available === false) {
        errors.push('This item is currently unavailable');
      }

      if (item.preOrder && !context.allowPreOrder) {
        errors.push('Pre-order items cannot be added to cart at this time');
      }

      return errors;
    });
  }

  /**
   * Add a custom validation rule
   * @param {string} ruleName - Name of the rule
   * @param {Function} ruleFunction - Validation function
   */
  addRule(ruleName, ruleFunction) {
    this.validationRules.set(ruleName, ruleFunction);
  }

  /**
   * Remove a validation rule
   * @param {string} ruleName - Name of the rule to remove
   */
  removeRule(ruleName) {
    this.validationRules.delete(ruleName);
  }

  /**
   * Validate a single item
   * @param {Object} item - Cart item to validate
   * @param {Object} context - Validation context
   * @returns {Object} Validation result
   */
  validateItem(item, context = {}) {
    const errors = [];
    const warnings = [];

    // Run all validation rules
    for (const [ruleName, ruleFunction] of this.validationRules) {
      try {
        const ruleErrors = ruleFunction(item, context);
        if (Array.isArray(ruleErrors)) {
          errors.push(...ruleErrors);
        }
      } catch (error) {
        console.error(`Validation rule '${ruleName}' failed:`, error);
        warnings.push(`Validation check '${ruleName}' failed`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      item: item._id || item.productId || item.name
    };
  }

  /**
   * Validate entire cart
   * @param {Array} cartItems - All cart items
   * @param {Object} context - Validation context
   * @returns {Object} Complete validation result
   */
  validateCart(cartItems, context = {}) {
    if (!Array.isArray(cartItems)) {
      return {
        isValid: false,
        errors: ['Invalid cart data'],
        warnings: [],
        itemResults: []
      };
    }

    const itemResults = [];
    const globalErrors = [];
    const globalWarnings = [];

    // Validate each item
    cartItems.forEach(item => {
      const itemContext = { ...context, cartItems };
      const result = this.validateItem(item, itemContext);
      itemResults.push(result);
    });

    // Check for duplicate items (potential data integrity issue)
    const itemIds = cartItems.map(item => item._id || item.productId);
    const duplicates = itemIds.filter((id, index) => itemIds.indexOf(id) !== index);
    if (duplicates.length > 0) {
      globalWarnings.push('Duplicate items detected in cart');
    }

    // Calculate total validation status
    const hasErrors = itemResults.some(result => !result.isValid) || globalErrors.length > 0;
    const allErrors = globalErrors.concat(...itemResults.map(result => result.errors));
    const allWarnings = globalWarnings.concat(...itemResults.map(result => result.warnings));

    return {
      isValid: !hasErrors,
      errors: allErrors,
      warnings: allWarnings,
      itemResults,
      summary: {
        totalItems: cartItems.length,
        validItems: itemResults.filter(result => result.isValid).length,
        invalidItems: itemResults.filter(result => !result.isValid).length
      }
    };
  }

  /**
   * Validate checkout prerequisites
   * @param {Array} cartItems - Cart items
   * @param {Object} checkoutData - Checkout form data
   * @returns {Object} Checkout validation result
   */
  validateCheckout(cartItems, checkoutData) {
    const errors = [];
    const warnings = [];

    // Basic cart validation
    const cartValidation = this.validateCart(cartItems);
    if (!cartValidation.isValid) {
      errors.push('Cart contains invalid items');
      errors.push(...cartValidation.errors);
    }

    // Payment method validation
    if (!checkoutData.paymentMethod) {
      errors.push('Payment method is required');
    }

    // User information validation
    if (!checkoutData.user || !checkoutData.user.username) {
      errors.push('User information is required');
    }

    // Delivery information validation
    if (checkoutData.deliveryOption && !['standard', 'express', 'overnight'].includes(checkoutData.deliveryOption)) {
      errors.push('Invalid delivery option selected');
    }

    // Cart value validation
    const cartValue = cartItems.reduce((sum, item) => {
      const price = item.actualPrice || item.price || item.basePrice || 0;
      return sum + (price * (item.quantity || 1));
    }, 0);

    if (cartValue <= 0) {
      errors.push('Cart value must be greater than zero');
    }

    if (cartValue > 100000) {
      warnings.push('High-value order may require additional verification');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      cartValue,
      canProceed: errors.length === 0
    };
  }

  /**
   * Get validation summary for UI display
   * @param {Object} validationResult - Result from validateCart
   * @returns {Object} UI-friendly summary
   */
  getValidationSummary(validationResult) {
    const summary = {
      status: validationResult.isValid ? 'valid' : 'invalid',
      message: '',
      details: [],
      actionRequired: false
    };

    if (validationResult.isValid) {
      summary.message = 'Cart is ready for checkout';
    } else {
      summary.message = `${validationResult.errors.length} issue(s) found`;
      summary.actionRequired = true;
      summary.details = validationResult.errors.slice(0, 3); // Show first 3 errors
      
      if (validationResult.errors.length > 3) {
        summary.details.push(`... and ${validationResult.errors.length - 3} more`);
      }
    }

    return summary;
  }
}

// Export singleton instance
export const cartValidator = new CartValidationService();

export default CartValidationService;
