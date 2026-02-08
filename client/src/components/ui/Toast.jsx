import React from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';

export default function Toast({ message, type }) {
  const { dispatch } = useApp();
  const colors = { success: '#10b981', error: '#ef4444', warning: '#f59e0b', info: '#3b82f6' };
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };

  return (
    <motion.div className="toast" style={{ '--toast-color': colors[type] || colors.info }} initial={{ opacity: 0, y: 50, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 50, scale: 0.9 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }} onClick={() => dispatch({ type: 'HIDE_TOAST' })}>
      <span className="toast__icon">{icons[type] || icons.info}</span>
      <span className="toast__message">{message}</span>
    </motion.div>
  );
}
