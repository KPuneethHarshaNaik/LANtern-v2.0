import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../../context/AppContext';

export default function Community() {
  const { connectedUsers, isHost, kickUser, blockUser } = useApp();

  return (
    <div className="community">
      <div className="section-header">
        <h2 className="section-header__title">👥 Community</h2>
        <span className="section-header__count">{connectedUsers.length} online</span>
      </div>

      <div className="community__list">
        <AnimatePresence>
          {connectedUsers.map((u, i) => (
            <motion.div key={u.id} className="community__card glow-card" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0, transition: { delay: i * 0.05 } }} exit={{ opacity: 0, x: 20 }} layout>
              <div className="community__card-left">
                <div className="community__avatar">{u.name[0].toUpperCase()}</div>
                <div className="community__info">
                  <div className="community__name">{u.name}</div>
                  <div className={`community__role ${u.isHost ? 'community__role--host' : ''}`}>
                    {u.isHost ? '👑 Host' : '👤 Client'}
                  </div>
                </div>
              </div>
              <div className="community__status-dot" />
              {isHost && !u.isHost && (
                <div className="community__actions">
                  <motion.button className="community__btn community__btn--kick" title="Kick user" onClick={() => kickUser(u.id)} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                    🚫
                  </motion.button>
                  <motion.button className="community__btn community__btn--block" title="Block user" onClick={() => blockUser(u.id)} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                    ⛔
                  </motion.button>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        {connectedUsers.length === 0 && (
          <div className="community__empty">
            <span className="community__empty-icon">👻</span>
            <p>No one here yet. Share this session!</p>
          </div>
        )}
      </div>
    </div>
  );
}
