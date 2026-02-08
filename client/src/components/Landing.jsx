import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import MagnetLines from './ui/MagnetLines';

export default function Landing() {
  const { joinSession } = useApp();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [hostKey, setHostKey] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [joining, setJoining] = useState(false);
  const [networkUrl, setNetworkUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [discoveredSession, setDiscoveredSession] = useState(null);

  useEffect(() => {
    fetch('/api/network-info')
      .then(r => r.json())
      .then(data => {
        if (data.addresses?.length > 0) setNetworkUrl(data.addresses[0]);
      })
      .catch(() => {});

    // Poll for active sessions
    const checkSession = () => {
      fetch('/api/discover')
        .then(r => r.json())
        .then(data => {
          if (data.hasSession) setDiscoveredSession(data);
          else setDiscoveredSession(null);
        })
        .catch(() => setDiscoveredSession(null));
    };
    checkSession();
    const interval = setInterval(checkSession, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setJoining(true);
    await joinSession(name, password, hostKey, isHost);
    setJoining(false);
  };

  return (
    <motion.div className="landing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.4 }}>
      {/* Background effects */}
      <div className="landing__bg">
        <div className="landing__orb landing__orb--1" />
        <div className="landing__orb landing__orb--2" />
        <div className="landing__orb landing__orb--3" />
        <div className="landing__magnet">
          <MagnetLines rows={12} columns={12} containerSize="100%" lineColor="rgba(168,85,247,0.12)" lineWidth="0.4vmin" lineHeight="4vmin" baseAngle={-10} />
        </div>
      </div>

      <motion.div className="landing__card" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, duration: 0.6, type: 'spring', stiffness: 80 }}>
        {/* Logo */}
        <div className="landing__logo">
          <span className="landing__logo-icon">🏮</span>
          <h1 className="landing__title">LANtern</h1>
          <p className="landing__subtitle">Encrypted LAN File Sharing</p>
        </div>

        {/* Role toggle */}
        <div className="landing__toggle">
          <button type="button" className={`landing__toggle-btn ${!isHost ? 'landing__toggle-btn--active' : ''}`} onClick={() => setIsHost(false)}>
            <span className="landing__toggle-icon">👤</span> Client
          </button>
          <button type="button" className={`landing__toggle-btn ${isHost ? 'landing__toggle-btn--active' : ''}`} onClick={() => setIsHost(true)}>
            <span className="landing__toggle-icon">👑</span> Host
          </button>
        </div>

        {/* Discovered session */}
        <AnimatePresence>
          {discoveredSession && !isHost && (
            <motion.div className="landing__discovered" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }}>
              <div className="landing__discovered-card">
                <div className="landing__discovered-pulse" />
                <div className="landing__discovered-info">
                  <span className="landing__discovered-label">🔍 Active Session Found</span>
                  <span className="landing__discovered-host">Hosted by <strong>{discoveredSession.name}</strong></span>
                  <span className="landing__discovered-users">👥 {discoveredSession.userCount} connected</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form */}
        <form className="landing__form" onSubmit={handleSubmit}>
          <div className="landing__field">
            <label className="landing__label">Display Name</label>
            <input className="landing__input" type="text" placeholder="Enter your name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </div>

          <div className="landing__field">
            <label className="landing__label">Session Password</label>
            <input className="landing__input" type="password" placeholder="Encryption password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          {isHost && (
            <motion.div className="landing__field" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}>
              <label className="landing__label">Host Key</label>
              <input className="landing__input" type="password" placeholder="Enter host key" value={hostKey} onChange={(e) => setHostKey(e.target.value)} />
            </motion.div>
          )}

          <motion.button className="landing__submit" type="submit" disabled={joining} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            {joining ? (
              <span className="landing__spinner" />
            ) : (
              <>{isHost ? '🚀 Create Session' : '🔗 Join Session'}</>
            )}
          </motion.button>
        </form>

        {/* Info */}
        <div className="landing__info">
          <div className="landing__info-item"><span>🔒</span> End-to-end encrypted</div>
          <div className="landing__info-item"><span>📡</span> LAN only — no internet</div>
          <div className="landing__info-item"><span>⚡</span> Real-time transfers</div>
        </div>

        {/* Network address */}
        {networkUrl && (
          <motion.div className="landing__network" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
            <span className="landing__network-label">📡 Network Address</span>
            <div className="landing__network-url" onClick={() => {
              navigator.clipboard.writeText(networkUrl).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }).catch(() => {});
            }} title="Click to copy">
              <code>{networkUrl}</code>
              <span className="landing__network-copy">{copied ? '✅' : '📋'}</span>
            </div>
            <span className="landing__network-hint">Share this with others on the same WiFi</span>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}
