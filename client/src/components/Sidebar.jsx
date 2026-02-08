import React from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';

const navItems = [
  { id: 'home', icon: '🏠', label: 'Home' },
  { id: 'community', icon: '👥', label: 'Community' },
  { id: 'chat', icon: '💬', label: 'Chat' },
  { id: 'files', icon: '📁', label: 'Files' },
  { id: 'messages', icon: '✉️', label: 'Messages' },
];

export default function Sidebar() {
  const { activeSection, sidebarOpen, user, isHost, isConnected, connectedUsers, chatMessages, hostFiles, clientFiles, sharedTexts, receivedTexts, dispatch, logout } = useApp();

  const badges = {
    community: connectedUsers.length || 0,
    chat: chatMessages.length || 0,
    files: (hostFiles.length + clientFiles.length) || 0,
    messages: (sharedTexts.length + receivedTexts.length) || 0,
  };

  return (
    <aside className={`sidebar ${sidebarOpen ? 'sidebar--open' : ''}`}>
      {/* Header */}
      <div className="sidebar__header">
        <div className="sidebar__brand">
          <span className="sidebar__logo">🏮</span>
          <span className="sidebar__title">LANtern</span>
        </div>
        <button className="sidebar__close" onClick={() => dispatch({ type: 'CLOSE_SIDEBAR' })}>✕</button>
      </div>

      {/* User info */}
      <div className="sidebar__user">
        <div className="sidebar__avatar">{user?.name?.[0]?.toUpperCase() || '?'}</div>
        <div className="sidebar__user-info">
          <div className="sidebar__username">{user?.name || 'Unknown'}</div>
          <div className="sidebar__role">
            <span className={`sidebar__badge ${isHost ? 'sidebar__badge--host' : 'sidebar__badge--client'}`}>
              {isHost ? '👑 Host' : '👤 Client'}
            </span>
          </div>
        </div>
      </div>

      {/* Connection status */}
      <div className={`sidebar__status ${isConnected ? 'sidebar__status--online' : 'sidebar__status--offline'}`}>
        <span className="sidebar__status-dot" />
        {isConnected ? 'Connected' : 'Disconnected'}
      </div>

      {/* Nav */}
      <nav className="sidebar__nav">
        {navItems.map(item => (
          <motion.button key={item.id} className={`sidebar__nav-item ${activeSection === item.id ? 'sidebar__nav-item--active' : ''}`} onClick={() => dispatch({ type: 'SET_SECTION', payload: item.id })} whileHover={{ x: 4 }} whileTap={{ scale: 0.97 }}>
            <span className="sidebar__nav-icon">{item.icon}</span>
            <span className="sidebar__nav-label">{item.label}</span>
            {badges[item.id] > 0 && <span className="sidebar__nav-badge">{badges[item.id]}</span>}
          </motion.button>
        ))}
      </nav>

      {/* Logout */}
      <div className="sidebar__footer">
        <motion.button className="sidebar__logout" onClick={logout} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          🚪 Leave Session
        </motion.button>
      </div>
    </aside>
  );
}
