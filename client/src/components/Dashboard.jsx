import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import Dock from './ui/Dock';
import { GlobalSpotlight } from './ui/MagicBento';
import './ui/MagicBento.css';
import Home from './sections/Home';
import Community from './sections/Community';
import Chat from './sections/Chat';
import Files from './sections/Files';
import Messages from './sections/Messages';

const sections = { home: Home, community: Community, chat: Chat, files: Files, messages: Messages };

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.2 } },
};

const navItems = [
  { id: 'home', icon: '🏠', label: 'Home' },
  { id: 'community', icon: '👥', label: 'Community' },
  { id: 'chat', icon: '💬', label: 'Chat' },
  { id: 'files', icon: '📁', label: 'Files' },
  { id: 'messages', icon: '✉️', label: 'Messages' },
];

export default function Dashboard() {
  const { activeSection, user, isHost, isConnected, logout, dispatch } = useApp();
  const Section = sections[activeSection] || Home;
  const dashRef = useRef(null);
  const [networkUrl, setNetworkUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/network-info')
      .then(r => r.json())
      .then(data => {
        if (data.addresses?.length > 0) setNetworkUrl(data.addresses[0]);
      })
      .catch(() => {});
  }, []);

  const dockItems = navItems.map(item => ({
    icon: <span>{item.icon}</span>,
    label: item.label,
    onClick: () => dispatch({ type: 'SET_SECTION', payload: item.id }),
    className: activeSection === item.id ? 'dock-item--active' : '',
  }));

  dockItems.push({
    icon: <span>🚪</span>,
    label: 'Leave Session',
    onClick: logout,
    className: 'dock-item--logout',
  });

  return (
    <motion.div className="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      {/* Top bar */}
      <header className="topbar">
        <div className="topbar__left">
          <span className="topbar__logo">🏮</span>
          <span className="topbar__title">LANtern</span>
        </div>
        <div className="topbar__right">
          {networkUrl && (
            <div className="topbar__network" onClick={() => {
              navigator.clipboard.writeText(networkUrl).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }).catch(() => {});
            }} title="Click to copy network address">
              <span>📡</span>
              <span className="topbar__network-url">{networkUrl.replace('http://', '')}</span>
              <span className="topbar__network-copy">{copied ? '✅' : '📋'}</span>
            </div>
          )}
          <div className={`topbar__status ${isConnected ? 'topbar__status--online' : 'topbar__status--offline'}`}>
            <span className="topbar__status-dot" />
            {isConnected ? 'Connected' : 'Offline'}
          </div>
          <div className="topbar__user">
            <div className="topbar__avatar">{user?.name?.[0]?.toUpperCase() || '?'}</div>
            <span className="topbar__username">{user?.name}</span>
            <span className={`topbar__badge ${isHost ? 'topbar__badge--host' : 'topbar__badge--client'}`}>
              {isHost ? '👑' : '👤'}
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="dashboard__main bento-section" ref={dashRef}>
        <GlobalSpotlight containerRef={dashRef} glowColor="168, 85, 247" />
        <AnimatePresence mode="wait">
          <motion.div key={activeSection} className="dashboard__content" variants={pageVariants} initial="initial" animate="animate" exit="exit">
            <Section />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom dock */}
      <Dock
        items={dockItems}
        magnification={64}
        distance={150}
        panelHeight={58}
        baseItemSize={44}
        spring={{ mass: 0.1, stiffness: 150, damping: 12 }}
      />
    </motion.div>
  );
}
