import React from 'react';
import { AnimatePresence } from 'framer-motion';
import { useApp } from './context/AppContext';
import Landing from './components/Landing';
import Dashboard from './components/Dashboard';
import Toast from './components/ui/Toast';
import PreviewModal from './components/ui/PreviewModal';
import ClickSpark from './components/ui/ClickSpark';

export default function App() {
  const { view, toast, previewFile } = useApp();

  return (
    <ClickSpark sparkColor="#a855f7" sparkSize={10} sparkRadius={15} sparkCount={8} duration={400}>
      <AnimatePresence mode="wait">
        {view === 'landing' ? <Landing key="landing" /> : <Dashboard key="dashboard" />}
      </AnimatePresence>
      <AnimatePresence>
        {toast && <Toast key={toast.id} message={toast.message} type={toast.type} />}
      </AnimatePresence>
      <AnimatePresence>
        {previewFile && <PreviewModal key="preview" />}
      </AnimatePresence>
    </ClickSpark>
  );
}
