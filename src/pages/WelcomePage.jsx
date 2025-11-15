import Header from '../components/header';
import { Button } from 'primereact/button';
import { useNavigate } from 'react-router-dom';
import React from 'react';

export default function WelcomePage() {
  const navigate = useNavigate();

  return (
    <Header>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '60vh',
        }}
      >
        <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>
          Welcome to <span style={{ color: '#dc2626' }}>Fashion Store</span> by Tuba Khan
        </h1>
        <p style={{ fontSize: '1.1rem', marginBottom: '2rem' }}>
          Your destination for all cool things :)
        </p>
        <Button
          label="Start Shopping"
          style={{
            padding: '0.75rem 2rem',
            background: '#dc2626',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '1.1rem',
            fontWeight: 'bold'
          }}
          onClick={() => navigate('/login')}
        />
      </div>
    </Header>
  );
}
