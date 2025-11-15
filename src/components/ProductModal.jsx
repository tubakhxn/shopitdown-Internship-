import React, { useState, useEffect } from 'react';
import { Dialog } from 'primereact/dialog';
import { RadioButton } from 'primereact/radiobutton';
import { Button } from 'primereact/button';
import QuantitySelector from './QuantitySelector';

export default function ProductModal({ visible, onHide, product, onAddToCart }) {
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [customization, setCustomization] = useState(null);
  const [loading, setLoading] = useState(false);
  const maxQuantity = 5;

  // Fetch customization options when product changes
  useEffect(() => {
    if (product && visible) {
      console.log('Product data:', product); // Debug log
      fetchCustomization();
    }
  }, [product, visible]);

  const fetchCustomization = async () => {
    try {
      setLoading(true);
      
      // First try to fetch product-specific customizations
      let customization = null;
      
      if (product._id) {
        try {
          console.log('Fetching customization for product ID:', product._id);
          const response = await fetch(`http://192.168.120.133:5000/api/customizations/product/${product._id}`);
          if (response.ok) {
            const data = await response.json();
            console.log('Customization data received:', data);
            
            // If it's not a default response (has sizes and colors)
            if (data && (data.sizes || data.colors) && !data.isDefault) {
              customization = data;
            }
          }
        } catch (error) {
          console.log('Failed to fetch product customization:', error);
        }
      }
      
      // Fallback to defaults if no product-specific customization found
      if (!customization) {
        console.log('Using default customization options');
        customization = {
          sizes: ['S', 'M', 'L', 'XL'],
          colors: ['Black', 'White', 'Red', 'Blue', 'Green']
        };
      }
      
      setCustomization(customization);
    } catch (error) {
      console.error('Error fetching customization:', error);
      // Always provide defaults as final fallback
      setCustomization({
        sizes: ['S', 'M', 'L', 'XL'],
        colors: ['Black', 'White', 'Red', 'Blue', 'Green']
      });
    } finally {
      setLoading(false);
    }
  };

  const getTotal = () => {
    return quantity * product.price;
  };

  const handleAddToCart = () => {
    if (quantity > maxQuantity) {
      alert(`You can only add up to ${maxQuantity} items.`);
      return;
    }

    if (!selectedSize) {
      alert('Please select a size');
      return;
    }

    if (!selectedColor) {
      alert('Please select a color');
      return;
    }

    onAddToCart({
      product,
      selectedSize,
      selectedColor,
      quantity,
    });
    onHide();
  };

  // Check if all required customizations are selected
  const isAddToCartDisabled = () => {
    // Disable if quantity exceeds max
    if (quantity > maxQuantity) return true;
    
    // Disable if customization options exist but not selected
    if (customization) {
      if (customization.sizes && customization.sizes.length > 0 && !selectedSize) return true;
      if (customization.colors && customization.colors.length > 0 && !selectedColor) return true;
    }
    
    return false;
  };

  // Reset selections when modal opens
  useEffect(() => {
    if (visible) {
      setSelectedSize(null);
      setSelectedColor(null);
      setQuantity(1);
    }
  }, [visible]);

  return (
    <Dialog header={product?.name} visible={visible} style={{ width: '50vw', maxWidth: '95vw' }} onHide={onHide}>
      {/* Responsive style for mobile */}
      <style>{`
        @media (max-width: 600px) {
          .p-dialog {
            width: 95vw !important;
            min-width: 0 !important;
            padding: 0.5rem !important;
          }
        }
      `}</style>
      {product && (
        <>
          <img src={product.image} style={{ width: '100%', marginBottom: '1rem' }} alt={product.name} />
          <p style={{ color: '#666', marginBottom: '1rem' }}>Category: {product.category?.name}</p>
          <p style={{ marginBottom: '1.5rem' }}>{product.description}</p>

          {loading ? (
            <p>Loading customization options...</p>
          ) : customization ? (
            <>
              {/* SIZE OPTIONS */}
              <h4 style={{ marginBottom: '0.5rem', color: '#333' }}>
                SIZE <span style={{ color: '#e74c3c' }}>*</span>
              </h4>
              <div style={{ marginBottom: '1.5rem' }}>
                {customization.sizes?.map((size, i) => (
                  <div key={i} style={{ display: 'inline-block', margin: '0.5rem' }}>
                    <RadioButton
                      inputId={`size-${size}`}
                      name="size"
                      value={size}
                      onChange={(e) => setSelectedSize(e.value)}
                      checked={selectedSize === size}
                    />
                    <label 
                      htmlFor={`size-${size}`} 
                      style={{ 
                        marginLeft: '0.5rem',
                        cursor: 'pointer',
                        padding: '0.3rem 0.8rem',
                        border: selectedSize === size ? '2px solid #007ad9' : '1px solid #ddd',
                        borderRadius: '4px',
                        backgroundColor: selectedSize === size ? '#f0f8ff' : 'white',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {size}
                    </label>
                  </div>
                ))}
              </div>

              {/* COLOR OPTIONS */}
              <h4 style={{ marginBottom: '0.5rem', color: '#333' }}>
                COLOR <span style={{ color: '#e74c3c' }}>*</span>
              </h4>
              <div style={{ marginBottom: '1.5rem' }}>
                {customization.colors?.map((color, i) => (
                  <div key={i} style={{ display: 'inline-block', margin: '0.5rem' }}>
                    <RadioButton
                      inputId={`color-${color}`}
                      name="color"
                      value={color}
                      onChange={(e) => setSelectedColor(e.value)}
                      checked={selectedColor === color}
                    />
                    <label 
                      htmlFor={`color-${color}`} 
                      style={{ 
                        marginLeft: '0.5rem',
                        cursor: 'pointer',
                        padding: '0.3rem 0.8rem',
                        border: selectedColor === color ? '2px solid #007ad9' : '1px solid #ddd',
                        borderRadius: '4px',
                        backgroundColor: selectedColor === color ? '#f0f8ff' : 'white',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {color}
                    </label>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p>No customization options available.</p>
          )}

          <h4 style={{ marginBottom: '0.5rem', color: '#333' }}>Quantity</h4>
          <QuantitySelector value={quantity} onChange={setQuantity} />

          <div style={{ marginTop: '1.5rem' }}>
            <Button
              label={`Add ₹${getTotal()} to Cart`}
              onClick={handleAddToCart}
              disabled={isAddToCartDisabled()}
              style={{
                opacity: isAddToCartDisabled() ? 0.5 : 1,
                cursor: isAddToCartDisabled() ? 'not-allowed' : 'pointer'
              }}
            />
            {isAddToCartDisabled() && customization && (
              <p style={{ 
                color: '#e74c3c', 
                fontSize: '0.9rem', 
                marginTop: '0.5rem',
                fontStyle: 'italic' 
              }}>
                {!selectedSize && customization.sizes?.length > 0 && 'Please select a size. '}
                {!selectedColor && customization.colors?.length > 0 && 'Please select a color. '}
                {quantity > maxQuantity && `Maximum ${maxQuantity} items allowed.`}
              </p>
            )}
          </div>
        </>
      )}
    </Dialog>
  );
}
