import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function ShopitdownInfoChatbotPage() {
  const [messages, setMessages] = useState([
    { sender: 'bot', text: 'Welcome to ShopItDown! Ask any question about our store, shipping, location, owner, or your order.' }
  ]);
  const [input, setInput] = useState('');
  const [awaitingOrderId, setAwaitingOrderId] = useState(null); // null or { type: 'track'|'refund', originalQuestion: string }
  const [awaitingEmail, setAwaitingEmail] = useState(null); // null or { type: 'history'|'details', originalQuestion: string }
  const navigate = useNavigate();

  // Enhanced Q&A logic for ShopItDown info, order/refund status, and order history/details
  const getAnswer = async (question, orderId = null, email = null, awaitingOrderIdArg = null, awaitingEmailArg = null) => {
    const q = question.toLowerCase();
    // Always use the latest awaiting states passed in, not closure
    const _awaitingOrderId = typeof awaitingOrderIdArg !== 'undefined' && awaitingOrderIdArg !== null ? awaitingOrderIdArg : awaitingOrderId;
    const _awaitingEmail = typeof awaitingEmailArg !== 'undefined' && awaitingEmailArg !== null ? awaitingEmailArg : awaitingEmail;
    // Robust order intent detection (only for order history, not for unrelated queries)
    if (
      (q.trim() === 'order' || q.trim() === 'orders' || q.trim() === 'my order' || q.trim() === 'my orders' || q.trim() === 'previous order' || q.trim() === 'my previous order') &&
      !q.includes('owner') && !q.includes('location') && !q.includes('contact') && !q.includes('shipping') && !q.includes('product') && !q.includes('refund') && !q.includes('return') && !q.includes('payment') && !q.includes('hours') && !q.includes('open')
    ) {
      setAwaitingEmail({ type: 'history', originalQuestion: question });
      return 'Do you want to see your order history? Please provide your email.';
    }
    // Track order intent: prompt for Order ID if not provided
    if (
      (q.includes('track order') || q.includes('where is my order') || q.includes('order status') || q.includes('track my order') || q.includes('order not delivered') || q.includes('order didn\'t deliver') || q.includes('order delivery') || q.includes('order delivery status'))
      || (q.includes('order') && (q.includes('not deliver') || q.includes('didn\'t deliver') || q.includes('when will') || q.includes('delivery status') || q.includes('track') || q.includes('where is')))
      || (orderId && _awaitingOrderId?.type === 'track')
    ) {
      if (!orderId) {
        setAwaitingOrderId({ type: 'track', originalQuestion: question });
        return 'To track your order, please provide your Order ID. (e.g., 123456)';
      }
      try {
        const res = await fetch(`/shopitdown-backend/track-orders?orderId=${orderId}`);
        if (!res.ok) throw new Error('Not found');
        const data = await res.json();
        let msg = `Order ${orderId} status: ${data.status || 'In transit'}`;
        if (data.estimatedDelivery) msg += `\nEstimated delivery: ${data.estimatedDelivery}`;
        if (data.address) msg += `\nDelivery address: ${data.address}`;
        if (data.items && data.items.length) msg += `\nItems: ${data.items.map(i => i.name + (i.qty ? ` (x${i.qty})` : '')).join(', ')}`;
        return msg;
      } catch {
        return `Sorry, could not find status for Order ID: ${orderId}. Please check your Order ID.`;
      }
    }
    // Refund status
    if ((q.includes('refund') || q.includes('return')) && (q.includes('status') || q.includes('where') || q.includes('when') || q.includes('my')) || (orderId && _awaitingOrderId?.type === 'refund')) {
      if (!orderId) {
        setAwaitingOrderId({ type: 'refund', originalQuestion: question });
        return 'Please provide your Order ID to check the refund status.';
      }
      try {
        const res = await fetch(`/shopitdown-backend/refund-status?orderId=${orderId}`);
        if (!res.ok) throw new Error('Not found');
        const data = await res.json();
        let msg = `Refund status for Order ${orderId}: ${data.status || 'Processing'}`;
        if (data.refundedItems && data.refundedItems.length) msg += `\nRefunded items: ${data.refundedItems.map(i => i.name + (i.qty ? ` (x${i.qty})` : '')).join(', ')}`;
        if (data.estimatedRefundDate) msg += `\nEstimated refund date: ${data.estimatedRefundDate}`;
        if (data.refundAmount) msg += `\nRefund amount: ₹${data.refundAmount}`;
        if (data.address) msg += `\nRefund to: ${data.address}`;
        return msg;
      } catch {
        return `Sorry, could not find refund status for Order ID: ${orderId}.`;
      }
    }
    // Order history (show all my orders, my order history, what did I order, etc.)
    if ((q.includes('order history') || q.includes('my orders') || q.includes('show all my orders') || q.includes('what did i order') || q.includes('list my orders') || q.includes('previous orders') || q.includes('all orders')) || (email && _awaitingEmail?.type === 'history')) {
      if (!email) {
        setAwaitingEmail({ type: 'history', originalQuestion: question });
        return 'Please provide your email to fetch your order history.';
      }
      try {
        const res = await fetch(`/shopitdown-backend/order-history?email=${encodeURIComponent(email)}`);
        if (!res.ok) throw new Error('Not found');
        const data = await res.json();
        if (!data.orders || !data.orders.length) return 'No orders found for this email.';
        // Format each order as a multi-line string for chat display
        return (
          `Order history for ${email}:\n` +
          data.orders.map((o, i) => {
            let lines = [];
            lines.push(`${i+1}.`);
            lines.push(`Order ID: ${o.id}`);
            lines.push(`Status: ${o.status}`);
            lines.push(`Date: ${o.date}`);
            if (o.items && o.items.length) lines.push(`Products: ${o.items.map(p => p.name + (p.qty ? ` (x${p.qty})` : '')).join(', ')}`);
            if (o.address) lines.push(`Delivery address: ${o.address}`);
            if (o.refundedItems && o.refundedItems.length) lines.push(`Refunded: ${o.refundedItems.map(p => p.name + (p.qty ? ` (x${p.qty})` : '')).join(', ')}`);
            if (o.estimatedDelivery) lines.push(`Estimated delivery: ${o.estimatedDelivery}`);
            if (o.estimatedRefundDate) lines.push(`Estimated refund date: ${o.estimatedRefundDate}`);
            if (o.refundAmount) lines.push(`Refund amount: ₹${o.refundAmount}`);
            return lines.join('\n');
          }).join('\n----------------------\n')
        );
      } catch {
        return `Sorry, could not fetch order history for email: ${email}.`;
      }
    }
    // Order details (where was my last order delivered, what did I order last month, etc.)
    if ((q.includes('last order') || q.includes('where was my order delivered') || q.includes('order details') || q.includes('what did i order last') || q.includes('delivery address')) || (email && _awaitingEmail?.type === 'details')) {
      if (!email) {
        setAwaitingEmail({ type: 'details', originalQuestion: question });
        return 'Please provide your email to fetch your last order details.';
      }
      try {
        const res = await fetch(`/shopitdown-backend/last-order-details?email=${encodeURIComponent(email)}`);
        if (!res.ok) throw new Error('Not found');
        const data = await res.json();
        if (!data.order) return 'No recent order found for this email.';
        let lines = [];
        lines.push(`Last order for ${email}:`);
        lines.push(`Order ID: ${data.order.id}`);
        lines.push(`Status: ${data.order.status}`);
        lines.push(`Date: ${data.order.date}`);
        if (data.order.products && data.order.products.length) lines.push(`Products: ${data.order.products.map(p => p.name + (p.qty ? ` (x${p.qty})` : '')).join(', ')}`);
        if (data.order.address) lines.push(`Delivery Address: ${data.order.address}`);
        if (data.order.refundedItems && data.order.refundedItems.length) lines.push(`Refunded: ${data.order.refundedItems.map(p => p.name + (p.qty ? ` (x${p.qty})` : '')).join(', ')}`);
        if (data.order.estimatedDelivery) lines.push(`Estimated delivery: ${data.order.estimatedDelivery}`);
        if (data.order.estimatedRefundDate) lines.push(`Estimated refund date: ${data.order.estimatedRefundDate}`);
        if (data.order.refundAmount) lines.push(`Refund amount: ₹${data.order.refundAmount}`);
        return lines.join('\n');
      } catch {
        return `Sorry, could not fetch last order details for email: ${email}.`;
      }
    }
    // ...existing code for static Q&A...
    if (q.includes('owner') || q.includes('who owns')) {
      setAwaitingEmail(null);
      setAwaitingOrderId(null);
      return 'ShopItDown is owned by Tuba Khan.';
    }
    if (q.includes('location') || (q.includes('where') && !q.includes('order'))) {
      setAwaitingEmail(null);
      setAwaitingOrderId(null);
      return 'ShopItDown is located in Infocity, Gandhinagar, Gujarat.';
    }
    if (q.includes('shipping')) {
      setAwaitingEmail(null);
      setAwaitingOrderId(null);
      return 'We ship all over India. Orders are processed within 24 hours and delivered in 3-7 business days.';
    }
    if (q.includes('contact') || q.includes('email') || q.includes('phone')) {
      setAwaitingEmail(null);
      setAwaitingOrderId(null);
      return 'You can contact us at support@shopitdown.com or call +91-9876543210.';
    }
    if (q.includes('products') || q.includes('what do you sell')) {
      setAwaitingEmail(null);
      setAwaitingOrderId(null);
      return 'We sell fashion products including clothing, accessories, and more.';
    }
    if (q.includes('return') || q.includes('refund')) {
      setAwaitingEmail(null);
      setAwaitingOrderId(null);
      return 'Returns are accepted within 7 days of delivery. Refunds are processed within 5 business days.';
    }
    if (q.includes('payment')) {
      setAwaitingEmail(null);
      setAwaitingOrderId(null);
      return 'We accept payments via credit/debit cards, UPI, and net banking.';
    }
    if (q.includes('hours') || q.includes('open')) {
      setAwaitingEmail(null);
      setAwaitingOrderId(null);
      return 'Our online store is open 24/7.';
    }
    // Fallback for vague or unsupported queries
    // Only show this if not currently awaiting orderId/email
    if (q.includes('order') && !_awaitingOrderId && !_awaitingEmail) {
      return 'Could you please specify your question about your order? For example, you can ask: "track order", "order status", "order history", or "refund status".';
    }
    return 'Sorry, I can only answer questions about ShopItDown. Please ask about our store, shipping, location, owner, or policies.';
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    setMessages(prev => [...prev, { sender: 'user', text: input }]);
    setInput('');

    // Always reset awaiting states on new user question unless the last bot message was a prompt for email/orderId
    let lastBotMsg = messages.length > 0 ? messages[messages.length - 1].text : '';
    let isAwaitingOrderIdPrompt = lastBotMsg && lastBotMsg.toLowerCase().includes('please provide your order id');
    let isAwaitingEmailPrompt = lastBotMsg && (lastBotMsg.toLowerCase().includes('please provide your email') || lastBotMsg.toLowerCase().includes('enter your email'));

    // If bot is waiting for Order ID and last message was a prompt
    if (awaitingOrderId && isAwaitingOrderIdPrompt) {
      const orderId = input.trim();
      setAwaitingOrderId(null);
      setMessages(prev => [...prev, { sender: 'bot', text: 'Checking status for Order ID: ' + orderId }]);
      const answer = await getAnswer(awaitingOrderId.originalQuestion, orderId, null, awaitingOrderId, awaitingEmail);
      setMessages(prev => [...prev, { sender: 'bot', text: answer }]);
      return;
    }
    // If bot is waiting for email and last message was a prompt
    if (awaitingEmail && isAwaitingEmailPrompt) {
      const email = input.trim();
      setAwaitingEmail(null);
      if (!email || !email.includes('@') || !email.includes('.')) {
        setMessages(prev => [...prev, { sender: 'bot', text: 'Please enter a valid email address to fetch your order info.' }]);
        return;
      }
      setMessages(prev => [...prev, { sender: 'bot', text: 'Fetching info for email: ' + email }]);
      let answer = await getAnswer(awaitingEmail.originalQuestion, null, email, awaitingOrderId, awaitingEmail);
      // If the answer is another prompt for email, show a fallback error
      if (answer && answer.toLowerCase().includes('please provide your email')) {
        setMessages(prev => prev.slice(0, -1).concat({ sender: 'bot', text: 'Sorry, could not fetch your order info. Please check your email and try again.' }));
      } else {
        setMessages(prev => prev.slice(0, -1).concat({ sender: 'bot', text: answer }));
      }
      return;
    }

    // Reset awaiting states if user asks a new unrelated question (always, unless last bot message was a prompt)
    if (!isAwaitingOrderIdPrompt && awaitingOrderId) setAwaitingOrderId(null);
    if (!isAwaitingEmailPrompt && awaitingEmail) setAwaitingEmail(null);

    // Normal flow
    setMessages(prev => [...prev, { sender: 'bot', text: '...' }]); // loading
    const answer = await getAnswer(input, null, null, null, null);
    setMessages(prev => prev.slice(0, -1).concat({ sender: 'bot', text: answer }));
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
            placeholder={awaitingOrderId ? 'Enter your Order ID...' : awaitingEmail ? 'Enter your email...' : 'Ask about ShopItDown...'}
            style={{ flex: 1, padding: '0.7rem', borderRadius: 6, border: 'none', background: '#333', color: '#fff', fontSize: '1rem' }}
            onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
            disabled={false}
          />
          <button onClick={handleSend} style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6, padding: '0.7rem 1.2rem', fontWeight: 'bold', cursor: 'pointer' }}>Send</button>
        </div>
      </div>
    </div>
  );
}
