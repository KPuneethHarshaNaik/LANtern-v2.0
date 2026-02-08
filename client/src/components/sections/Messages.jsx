import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../../context/AppContext';

export default function Messages() {
  const { sharedTexts, receivedTexts, isHost, sendText, deleteText, decryptText } = useApp();
  const [content, setContent] = useState('');
  const [shareMode, setShareMode] = useState('all');
  const [sending, setSending] = useState(false);
  const [decrypted, setDecrypted] = useState({});

  // Decrypt messages
  useEffect(() => {
    const allTexts = [...sharedTexts, ...receivedTexts];
    allTexts.forEach(async (t) => {
      if (!decrypted[t.id] && t.encryptedContent) {
        try {
          const text = await decryptText(t.encryptedContent);
          setDecrypted(prev => ({ ...prev, [t.id]: text }));
        } catch {
          setDecrypted(prev => ({ ...prev, [t.id]: '[Unable to decrypt]' }));
        }
      }
    });
  }, [sharedTexts, receivedTexts, decryptText, decrypted]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!content.trim() || sending) return;
    setSending(true);
    const ok = await sendText(content, shareMode);
    if (ok) setContent('');
    setSending(false);
  };

  return (
    <div className="messages">
      <div className="section-header">
        <h2 className="section-header__title">✉️ Messages</h2>
      </div>

      {/* Compose */}
      <div className="messages__compose glow-card">
        <h3 className="messages__compose-title">📝 New Message</h3>
        <form className="messages__form" onSubmit={handleSend}>
          <textarea className="messages__textarea" placeholder="Type an encrypted message..." value={content} onChange={(e) => setContent(e.target.value)} rows={3} />
          {isHost && (
            <div className="messages__share-mode">
              <span>Share with:</span>
              <div className="messages__share-toggle">
                <button type="button" className={`messages__share-btn ${shareMode === 'all' ? 'messages__share-btn--active' : ''}`} onClick={() => setShareMode('all')}>Everyone</button>
                <button type="button" className={`messages__share-btn ${shareMode === 'host' ? 'messages__share-btn--active' : ''}`} onClick={() => setShareMode('host')}>Host Only</button>
              </div>
            </div>
          )}
          <motion.button className="btn btn--primary" type="submit" disabled={!content.trim() || sending} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            {sending ? '⏳ Sending...' : '📤 Send Message'}
          </motion.button>
        </form>
      </div>

      {/* Shared texts */}
      {sharedTexts.length > 0 && (
        <div className="messages__section">
          <h3 className="messages__section-title">📤 Sent Messages</h3>
          <div className="messages__list">
            <AnimatePresence>
              {sharedTexts.map((t, i) => (
                <MessageCard key={t.id} text={t} decrypted={decrypted[t.id]} index={i} onDelete={isHost ? deleteText : null} isMine />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Received texts */}
      {receivedTexts.length > 0 && (
        <div className="messages__section">
          <h3 className="messages__section-title">📥 Received Messages</h3>
          <div className="messages__list">
            <AnimatePresence>
              {receivedTexts.map((t, i) => (
                <MessageCard key={t.id} text={t} decrypted={decrypted[t.id]} index={i} onDelete={isHost ? deleteText : null} isMine={false} />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {sharedTexts.length === 0 && receivedTexts.length === 0 && (
        <div className="messages__empty">
          <span>📭</span>
          <p>No messages yet</p>
        </div>
      )}
    </div>
  );
}

function MessageCard({ text, decrypted, index, onDelete, isMine }) {
  return (
    <motion.div className={`message-card glow-card ${isMine ? 'message-card--mine' : ''}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: index * 0.05 } }} exit={{ opacity: 0, x: -20 }} layout>
      <div className="message-card__content">{decrypted || '🔓 Decrypting...'}</div>
      <div className="message-card__footer">
        <span className="message-card__time">{new Date(text.timestamp).toLocaleString()}</span>
        {text.sharedWith && <span className="message-card__shared">Shared: {text.sharedWith}</span>}
        {onDelete && (
          <motion.button className="message-card__delete" onClick={() => onDelete(text.id)} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>🗑️</motion.button>
        )}
      </div>
    </motion.div>
  );
}
