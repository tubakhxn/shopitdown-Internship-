import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function ChatbotAutoAnswerPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const navigate = useNavigate();

  // ShopItDown-specific Q&A logic
  const getAnswer = (question) => {
    const q = question.toLowerCase();
    if (q.includes('owner') || q.includes('who owns')) {
      return 'ShopItDown is owned by Tuba Khan.';
    }
    if (q.includes('location') || q.includes('where')) {
      return 'ShopItDown is located in Infocity, Gandhinagar, Gujarat.';
    }
    if (q.includes('shipping')) {
      return 'We ship all over India. Orders are processed within 24 hours and delivered in 3-7 business days.';
    }
    if (q.includes('contact') || q.includes('email') || q.includes('phone')) {
      return 'You can contact us at support@shopitdown.com.';
    }
    if (q.includes('products') || q.includes('what do you sell')) {
      return 'We sell fashion products including clothing, accessories, and more.';
    }
    if (q.includes('return') || q.includes('refund')) {
      return 'Returns are accepted within 7 days of delivery. Refunds are processed within 5 business days.';
    }
    if (q.includes('payment')) {
      return 'We accept payments via credit/debit cards, UPI, and net banking.';
    }
    if (q.includes('hours') || q.includes('open')) {
      return 'Our online store is open 24/7.';
    }
    return 'Sorry, I can only answer questions about ShopItDown. Please ask about our store, shipping, location, owner, or policies.';
  };

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages(prev => [...prev, { sender: 'user', text: input }]);
    setTimeout(() => {
      setMessages(prev => [...prev, { sender: 'bot', text: getAnswer(input) }]);
    }, 400);
    setInput('');
  };

  return (
    <div style={{ minHeight: '100vh', background: '#181818', color: '#fff', padding: '2rem' }}>
      <button onClick={() => navigate(-1)} style={{ marginBottom: '1rem', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6, padding: '0.5rem 1rem', cursor: 'pointer' }}>Back</button>
      <h2 style={{ textAlign: 'center', marginBottom: '2rem' }}>ShopItDown Info Chatbot</h2>
      <div style={{ maxWidth: 600, margin: '0 auto', background: '#222', borderRadius: 12, padding: '2rem' }}>
        <div style={{ minHeight: 300, marginBottom: '1rem', overflowY: 'auto' }}>
          {messages.map((msg, idx) => (
            <div key={idx} style={{ textAlign: msg.sender === 'user' ? 'right' : 'left', marginBottom: 10 }}>
              <span style={{ background: msg.sender === 'user' ? '#dc2626' : '#333', color: '#fff', borderRadius: 8, padding: '0.5rem 1rem', display: 'inline-block' }}>{msg.text}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask about ShopItDown..."
            style={{ flex: 1, padding: '0.7rem', borderRadius: 6, border: 'none', background: '#333', color: '#fff', fontSize: '1rem' }}
            onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
          />
          <button onClick={handleSend} style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6, padding: '0.7rem 1.2rem', fontWeight: 'bold', cursor: 'pointer' }}>Send</button>
        </div>
      </div>
    </div>
  );
  
}
