import React, { useState } from "react";

const QUESTIONS = [
  "Where is my order?",
  "How do I return a product?",
  "How can I contact support?"
];

const ANSWERS = {
  "Where is my order?": "You can track your order status in your account's 'Orders' section.",
  "How do I return a product?": "Go to 'Orders', select the product, and click 'Return'. Follow the instructions provided.",
  "How can I contact support?": "You can reach our support team via the 'Contact Us' page or email us at support@fashionstore.com."
};

const ChatModal = ({ open, onClose }) => {
  const [selectedQ, setSelectedQ] = useState(null);
  if (!open) return null;
  return (
    <div className="chat-modal" style={{
      position: "fixed",
      bottom: "80px",
      right: "32px",
      zIndex: 1100,
      background: "#fff",
      borderRadius: "16px",
      boxShadow: "0 4px 24px rgba(0,0,0,0.18)",
      width: "340px",
      maxWidth: "95vw",
      minHeight: "220px",
      padding: "24px 16px 16px 16px",
      display: "flex",
      flexDirection: "column",
      boxSizing: "border-box"
    }}>
      {/* Responsive style for mobile */}
      <style>{`
        @media (max-width: 600px) {
          .chat-modal {
            width: 95vw !important;
            min-width: 0 !important;
            padding: 12px 4px 8px 4px !important;
          }
          .chat-modal h3 {
            font-size: 1.1rem !important;
          }
          .chat-modal button {
            font-size: 0.98rem !important;
            padding: 8px 8px !important;
          }
        }
      `}</style>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ margin: 0 }}>Chat</h3>
        <button onClick={onClose} style={{ background: "none", border: "none", fontSize: "20px", cursor: "pointer" }}>&times;</button>
      </div>
      <div style={{ flex: 1, marginTop: "16px", color: "#222", display: 'flex', flexDirection: 'column', gap: 12 }}>
        {!selectedQ ? (
          <>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>How can we help you?</div>
            {QUESTIONS.map(q => (
              <button
                key={q}
                style={{
                  background: '#e3f2fd',
                  color: '#1976d2',
                  border: 'none',
                  borderRadius: 8,
                  padding: '10px 12px',
                  marginBottom: 6,
                  fontWeight: 500,
                  fontSize: 15,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background 0.2s'
                }}
                onClick={() => setSelectedQ(q)}
              >{q}</button>
            ))}
          </>
        ) : (
          <>
            <div style={{ fontWeight: 600, marginBottom: 8, color: '#1976d2' }}>{selectedQ}</div>
            <div style={{ color: '#333', marginBottom: 16 }}>{ANSWERS[selectedQ]}</div>
            <button
              style={{
                background: '#1976d2',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '8px 16px',
                fontWeight: 500,
                fontSize: 15,
                cursor: 'pointer',
                alignSelf: 'flex-end'
              }}
              onClick={() => setSelectedQ(null)}
            >Ask another question</button>
          </>
        )}
      </div>
    </div>
  );
};

const ChatIcon = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div
        style={{
          position: "fixed",
          bottom: "24px",
          right: "24px",
          zIndex: 1000,
          cursor: "pointer",
          background: "#fff",
          borderRadius: "50%",
          boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
          padding: "12px"
        }}
        onClick={() => setOpen(true)}
        title="Chat"
      >
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="#1976d2" strokeWidth="2" fill="#e3f2fd"/>
          <path d="M8 13h8M8 9h8" stroke="#1976d2" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </div>
      <ChatModal open={open} onClose={() => setOpen(false)} />
    </>
  );
};

export default ChatIcon;
