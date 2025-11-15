import React, { useState } from 'react';

export default function ProfileIcon({ onClick }) {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [editing, setEditing] = useState(false);
  const [profilePic, setProfilePic] = useState(user.profilePic || '');
  const [phone, setPhone] = useState(user.phone || '');

  const handleSave = () => {
    const updatedUser = { ...user, profilePic, phone };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setEditing(false);
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', position: 'relative' }}>
      <button onClick={onClick} style={{
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        padding: 0,
        margin: 0,
        position: 'relative',
        width: 40,
        height: 40
      }} aria-label="Profile">
        {profilePic ? (
          <img src={profilePic} alt="Profile" style={{ width: 32, height: 32, borderRadius: '50%' }} />
        ) : (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20c0-4 4-7 8-7s8 3 8 7" />
          </svg>
        )}
      </button>
      <span style={{ fontWeight: 'bold', color: '#222', fontSize: '1rem' }}>{user?.username || user?.name || 'User'}</span>
      {user.email && <span style={{ color: '#666', fontSize: '0.9rem' }}>{user.email}</span>}
      {phone && <span style={{ color: '#666', fontSize: '0.9rem' }}>{phone}</span>}
      <button style={{ marginLeft: 8, fontSize: '0.8rem' }} onClick={e => { e.stopPropagation(); setEditing(true); }}>Edit</button>
      {editing && (
        <div style={{ position: 'absolute', top: 50, right: 0, background: '#222', color: '#fff', padding: 16, borderRadius: 8, zIndex: 100 }}>
          <div style={{ marginBottom: 8 }}>
            <label>Profile Picture URL:</label>
            <input type="text" value={profilePic} onChange={e => setProfilePic(e.target.value)} style={{ width: '100%' }} />
          </div>
          <div style={{ marginBottom: 8 }}>
            <label>Phone Number:</label>
            <input type="text" value={phone} onChange={e => setPhone(e.target.value)} style={{ width: '100%' }} />
          </div>
          <button onClick={handleSave} style={{ marginRight: 8 }}>Save</button>
          <button onClick={() => setEditing(false)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
