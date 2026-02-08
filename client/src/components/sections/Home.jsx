import React from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.4, ease: 'easeOut' } }),
};

export default function Home() {
  const { user, isHost, connectedUsers, hostFiles, clientFiles, chatMessages, sharedTexts, receivedTexts, dispatch } = useApp();

  const stats = [
    { icon: '👥', label: 'Users Online', value: connectedUsers.length, color: '#a855f7' },
    { icon: '📁', label: 'Files Shared', value: hostFiles.length + clientFiles.length, color: '#3b82f6' },
    { icon: '💬', label: 'Chat Messages', value: chatMessages.length, color: '#10b981' },
    { icon: '✉️', label: 'Text Messages', value: sharedTexts.length + receivedTexts.length, color: '#f59e0b' },
  ];

  const quickActions = [
    { icon: '📁', label: 'Share Files', section: 'files', color: '#3b82f6' },
    { icon: '💬', label: 'Open Chat', section: 'chat', color: '#10b981' },
    { icon: '✉️', label: 'Send Message', section: 'messages', color: '#f59e0b' },
    { icon: '👥', label: 'View Users', section: 'community', color: '#a855f7' },
  ];

  return (
    <div className="home">
      {/* Welcome */}
      <motion.div className="home__welcome glow-card" custom={0} variants={cardVariants} initial="hidden" animate="visible">
        <div className="home__welcome-text">
          <h2>Welcome back, <span className="home__name">{user?.name}</span>!</h2>
          <p className="home__role-line">
            You are the <strong>{isHost ? 'Host 👑' : 'Client 👤'}</strong> of this session.
          </p>
        </div>
        <div className="home__welcome-graphic">🏮</div>
      </motion.div>

      {/* Stats Grid */}
      <div className="home__stats">
        {stats.map((stat, i) => (
          <motion.div key={stat.label} className="home__stat-card glow-card" custom={i + 1} variants={cardVariants} initial="hidden" animate="visible" style={{ '--accent': stat.color }}>
            <div className="home__stat-icon">{stat.icon}</div>
            <div className="home__stat-value">{stat.value}</div>
            <div className="home__stat-label">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <motion.div className="home__actions" custom={5} variants={cardVariants} initial="hidden" animate="visible">
        <h3 className="home__section-title">Quick Actions</h3>
        <div className="home__actions-grid">
          {quickActions.map((action) => (
            <motion.button key={action.section} className="home__action-btn glow-card" style={{ '--accent': action.color }} onClick={() => dispatch({ type: 'SET_SECTION', payload: action.section })} whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.97 }}>
              <span className="home__action-icon">{action.icon}</span>
              <span>{action.label}</span>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
