import React from 'react';
import OrderHistory from './OrderHistory';

export default function ProfilePage() {
  // You can add more user info here if needed
  return (
    <div style={{ minHeight: '100vh', background: '#f5f5f5', color: '#222', padding: '2rem' }}>
      <h2 style={{ textAlign: 'center', marginBottom: '2rem' }}>My Profile</h2>
      {/* User Info Section (add more fields as needed) */}
      <div style={{ maxWidth: 600, margin: '0 auto', background: '#fff', borderRadius: 12, padding: '2rem', marginBottom: '2rem', boxShadow: '0 2px 8px #ddd' }}>
        <h3 style={{ marginBottom: '1rem' }}>User Information</h3>
        <div>Email: {JSON.parse(localStorage.getItem('user') || '{}').email || 'Not logged in'}</div>
        {/* Add more user info fields here if needed */}
      </div>
      {/* Order History Section */}
      <div style={{ maxWidth: 600, margin: '0 auto', background: '#fff', borderRadius: 12, padding: '2rem', boxShadow: '0 2px 8px #ddd' }}>
        <OrderHistory />
      </div>
    </div>
  );
}
