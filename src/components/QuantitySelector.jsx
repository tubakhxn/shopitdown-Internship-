import React from 'react';
import { Button } from 'primereact/button';

const MAX_QUANTITY = 5;
const MIN_QUANTITY = 1;

export default function QuantitySelector({ value, onChange, max = MAX_QUANTITY, disabled = false }) {
  const effectiveMax = Math.min(max, MAX_QUANTITY);
  
  const increment = () => {
    if (value < effectiveMax && !disabled) {
      onChange(value + 1);
    }
  };

  const decrement = () => {
    if (value > MIN_QUANTITY && !disabled) {
      onChange(value - 1);
    }
  };

  const handleChange = (e) => {
    if (disabled) return;
    
    let newValue = parseInt(e.target.value, 10);
    if (isNaN(newValue)) newValue = MIN_QUANTITY;
    if (newValue < MIN_QUANTITY) newValue = MIN_QUANTITY;
    if (newValue > effectiveMax) newValue = effectiveMax;
    onChange(newValue);
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
      <Button
        icon="pi pi-minus"
        onClick={decrement}
        disabled={value <= MIN_QUANTITY || disabled}
        className="p-button-rounded p-button-secondary"
      />
      <input
        type="number"
        value={value}
        onChange={handleChange}
        min={MIN_QUANTITY}
        max={effectiveMax}
        disabled={disabled}
        style={{
          width: '3rem',
          textAlign: 'center',
          padding: '0.4rem',
          borderRadius: '4px',
          border: '1px solid #ccc',
          backgroundColor: disabled ? '#f5f5f5' : 'white',
          color: disabled ? '#666' : 'black'
        }}
      />
      <Button
        icon="pi pi-plus"
        onClick={increment}
        disabled={value >= effectiveMax || disabled}
        className="p-button-rounded p-button-secondary"
      />
    </div>
  );
}
