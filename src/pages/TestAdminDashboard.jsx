import React, { useState, useEffect } from 'react';

export default function TestAdminDashboard() {
    const [message, setMessage] = useState('Loading...');

    useEffect(() => {
        setMessage('Admin Dashboard is Working!');
    }, []);

    return (
        <div style={{ padding: '20px', color: 'white', backgroundColor: '#111', minHeight: '100vh' }}>
            <h1>Test Admin Dashboard</h1>
            <p>{message}</p>
        </div>
    );
}
