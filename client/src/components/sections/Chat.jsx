import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../../context/AppContext';

function CountdownTimer({ expiresAt }) {
  const [seconds, setSeconds] = useState(() => {
    const remaining = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000));
    return remaining;
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining <= 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const pct = Math.min(100, (seconds / 60) * 100);
  const isUrgent = seconds <= 10;

  return (
    <div className={`chat__countdown ${isUrgent ? 'chat__countdown--urgent' : ''}`}>
      <div className="chat__countdown-bar">
        <div className="chat__countdown-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="chat__countdown-text">💣 {seconds}s</span>
    </div>
  );
}

export default function Chat() {
  const { chatMessages, user, sendChat, decryptText } = useApp();
  const [message, setMessage] = useState('');
  const [decrypted, setDecrypted] = useState({});
  const messagesEndRef = useRef(null);
  const containerRef = useRef(null);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Decrypt new messages
  useEffect(() => {
    chatMessages.forEach(async (msg) => {
      if (!decrypted[msg.id] && msg.content) {
        try {
          const text = await decryptText(msg.content);
          setDecrypted(prev => ({ ...prev, [msg.id]: text }));
        } catch {
          setDecrypted(prev => ({ ...prev, [msg.id]: '[Encrypted]' }));
        }
      }
    });
  }, [chatMessages, decryptText, decrypted]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    await sendChat(message);
    setMessage('');
  };

  return (
    <div className="chat">
      <div className="section-header">
        <h2 className="section-header__title">💬 Chat</h2>
        <span className="section-header__count">{chatMessages.length} messages</span>
      </div>

      <div className="chat__container glow-card" ref={containerRef}>
        <div className="chat__messages">
          <AnimatePresence initial={false}>
            {chatMessages.map((msg) => {
              const isMe = msg.userId === user?.id;
              return (
                <motion.div key={msg.id} className={`chat__bubble ${isMe ? 'chat__bubble--me' : 'chat__bubble--other'}`} initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.8, filter: 'blur(8px)', transition: { duration: 0.4 } }} transition={{ duration: 0.2 }} layout>
                  {!isMe && <div className="chat__sender">{msg.userName} {msg.isHost ? '👑' : ''}</div>}
                  <div className="chat__text">{decrypted[msg.id] || '🔓 Decrypting...'}</div>
                  <div className="chat__meta">
                    <span className="chat__time">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    {msg.expiresAt && <CountdownTimer expiresAt={msg.expiresAt} />}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {chatMessages.length === 0 && (
            <div className="chat__empty">
              <span>💬</span>
              <p>No messages yet. Start a conversation!</p>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <form className="chat__form glow-card" onSubmit={handleSend}>
        <input className="chat__input" type="text" placeholder="Type an encrypted message..." value={message} onChange={(e) => setMessage(e.target.value)} />
        <motion.button className="chat__send" type="submit" disabled={!message.trim()} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          📤
        </motion.button>
      </form>
    </div>
  );
}
