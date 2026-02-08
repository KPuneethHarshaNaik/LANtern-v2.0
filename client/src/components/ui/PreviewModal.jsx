import React from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { getMimeType } from '../../utils/crypto';

export default function PreviewModal() {
  const { previewFile, closePreview, downloadFile } = useApp();
  if (!previewFile) return null;

  const { url, name, fileId } = previewFile;
  const mime = getMimeType(name);
  const ext = name.split('.').pop()?.toLowerCase() || '';

  const renderContent = () => {
    if (mime.startsWith('image/')) {
      return <img className="preview__media" src={url} alt={name} />;
    }
    if (mime.startsWith('video/')) {
      return <video className="preview__media" src={url} controls autoPlay />;
    }
    if (mime.startsWith('audio/')) {
      return <audio className="preview__audio" src={url} controls autoPlay />;
    }
    if (mime === 'application/pdf') {
      return <iframe className="preview__iframe" src={url} title={name} />;
    }
    if (mime.startsWith('text/') || ['json', 'xml', 'csv', 'md', 'js', 'ts', 'jsx', 'tsx', 'py', 'html', 'css', 'yaml', 'yml', 'sh', 'bat'].includes(ext)) {
      return <TextPreview url={url} />;
    }
    return (
      <div className="preview__unsupported">
        <span className="preview__unsupported-icon">📄</span>
        <p>Preview not available for <strong>.{ext}</strong> files</p>
        <motion.button className="btn btn--primary" onClick={() => { downloadFile(fileId, name); closePreview(); }} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
          📥 Download Instead
        </motion.button>
      </div>
    );
  };

  return (
    <motion.div className="preview__backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closePreview}>
      <motion.div className="preview__modal" initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.85, opacity: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 22 }} onClick={(e) => e.stopPropagation()}>
        <div className="preview__header">
          <div className="preview__title" title={name}>{name}</div>
          <div className="preview__header-actions">
            <motion.button className="preview__btn" title="Download" onClick={() => downloadFile(fileId, name)} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>📥</motion.button>
            <motion.button className="preview__btn preview__btn--close" onClick={closePreview} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>✕</motion.button>
          </div>
        </div>
        <div className="preview__body">
          {renderContent()}
        </div>
      </motion.div>
    </motion.div>
  );
}

function TextPreview({ url }) {
  const [text, setText] = React.useState('Loading...');
  React.useEffect(() => {
    fetch(url).then(r => r.text()).then(setText).catch(() => setText('Failed to load text content'));
  }, [url]);
  return <pre className="preview__text">{text}</pre>;
}
