import React, { useState, useEffect } from 'react';
import OrderHistory from './OrderHistory';

export default function UserDashboard({ user, orders, onReorder }) {
  // --- AI Chat Bot State ---
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    { sender: 'bot', text: 'Hi! How can I help you today?' }
  ]);
  // 3 auto-answers
  const autoAnswers = [
    {
      q: 'How do I track my order?',
      a: 'You can track your order in the Order History section.'
    },
    {
      q: 'How do I cancel my order?',
      a: 'To cancel, go to Order History and click Cancel on your order.'
    },
    {
      q: 'How do I change my address?',
      a: 'Please update your address in your profile settings.'
    }
  ];
  // Simulate sending to admin (store in localStorage)
  const sendToAdmin = (question) => {
    const pending = JSON.parse(localStorage.getItem('pendingUserQuestions') || '[]');
    pending.push({ user: user?.username || 'N/A', question });
    localStorage.setItem('pendingUserQuestions', JSON.stringify(pending));
  };
  const handleSend = () => {
    if (!chatInput.trim()) return;
    setChatMessages(msgs => [...msgs, { sender: 'user', text: chatInput }]);
    // Check for auto-answer
    const found = autoAnswers.find(a => chatInput.toLowerCase().includes(a.q.toLowerCase()));
    if (found) {
      setChatMessages(msgs => [...msgs, { sender: 'bot', text: found.a }]);
    } else {
      setChatMessages(msgs => [...msgs, { sender: 'bot', text: 'Your question has been sent to the admin. You will get a reply soon.' }]);
      sendToAdmin(chatInput);
    }
    setChatInput('');
  };
  return (
    <div style={{ padding: '2rem', background: '#f9f9f9', color: '#222', borderRadius: 8, maxWidth: 600, margin: '2rem auto', position: 'relative' }}>
      <h1>User Profile</h1>
      <div style={{ marginBottom: '1.5rem', background: '#fff', padding: '1rem', borderRadius: 8 }}>
        <div><strong>Username:</strong> {user?.username || 'N/A'}</div>
        <div><strong>Email:</strong> {user?.email || 'N/A'}</div>
      </div>
      <OrderHistory orders={orders} onReorder={onReorder} />
      {/* Floating AI Chat Bot Button */}
      <div style={{ position: 'fixed', bottom: 30, right: 30, zIndex: 999 }}>
        <button onClick={() => setChatOpen(o => !o)} style={{ background: '#007bff', color: '#fff', borderRadius: '50%', width: 60, height: 60, fontSize: 30, border: 'none', boxShadow: '0 2px 8px #aaa', cursor: 'pointer' }}>💬</button>
        {chatOpen && (
          <div style={{ width: 320, background: '#fff', borderRadius: 10, boxShadow: '0 2px 12px #aaa', padding: 16, position: 'absolute', bottom: 70, right: 0 }}>
            <div style={{ fontWeight: 'bold', marginBottom: 8 }}>AI Chat Bot</div>
            <div style={{ maxHeight: 180, overflowY: 'auto', marginBottom: 8 }}>
              {chatMessages.map((m, i) => (
                <div key={i} style={{ textAlign: m.sender === 'user' ? 'right' : 'left', margin: '6px 0' }}>
                  <span style={{ background: m.sender === 'user' ? '#e0f7fa' : '#f1f1f1', padding: '6px 12px', borderRadius: 8 }}>{m.text}</span>
                </div>
              ))}
            </div>
            <div style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 13, color: '#555', marginBottom: 4 }}>Quick Questions:</div>
              {/* 3 custom auto-answers */}
              <button onClick={() => { setChatInput('How do I track my order?'); handleSend(); }} style={{ marginRight: 6, marginBottom: 4, background: '#eee', border: 'none', borderRadius: 6, padding: '4px 10px', fontSize: 13, cursor: 'pointer' }}>How do I track my order?</button>
              <button onClick={() => { setChatInput('How do I cancel my order?'); handleSend(); }} style={{ marginRight: 6, marginBottom: 4, background: '#eee', border: 'none', borderRadius: 6, padding: '4px 10px', fontSize: 13, cursor: 'pointer' }}>How do I cancel my order?</button>
              <button onClick={() => { setChatInput('How do I get a refund?'); handleSend(); }} style={{ marginRight: 6, marginBottom: 4, background: '#eee', border: 'none', borderRadius: 6, padding: '4px 10px', fontSize: 13, cursor: 'pointer' }}>How do I get a refund?</button>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Type your question..." style={{ flex: 1, padding: '6px 8px', borderRadius: 6, border: '1px solid #ccc' }} />
              <button onClick={handleSend} style={{ background: '#007bff', color: '#fff', borderRadius: 6, border: 'none', padding: '6px 12px', cursor: 'pointer' }}>Send</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
