import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { formatFileSize, getFileIcon } from '../../utils/crypto';
import Folder from '../ui/Folder';

export default function Files() {
  const { hostFiles, clientFiles, isHost, uploadFile, downloadFile, deleteFile, openPreview, downloadAll, uploadProgress } = useApp();
  const [dragOver, setDragOver] = useState(false);
  const [shareMode, setShareMode] = useState('all');
  const fileInputRef = useRef(null);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    files.forEach(f => uploadFile(f, isHost, shareMode));
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    files.forEach(f => uploadFile(f, isHost, shareMode));
    e.target.value = '';
  };

  const myFiles = isHost ? hostFiles : clientFiles;
  const receivedFiles = isHost ? clientFiles : hostFiles;

  return (
    <div className="files">
      <div className="section-header">
        <h2 className="section-header__title">📁 Files</h2>
        <div className="section-header__actions">
          {(hostFiles.length > 0 || clientFiles.length > 0) && (
            <motion.button className="btn btn--secondary btn--sm" onClick={() => downloadAll(isHost ? 'host' : 'client')} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              📥 Download All
            </motion.button>
          )}
        </div>
      </div>

      {/* Upload zone */}
      <motion.div className={`files__dropzone glow-card ${dragOver ? 'files__dropzone--active' : ''}`} onDragOver={(e) => { e.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)} onDrop={handleDrop} onClick={() => fileInputRef.current?.click()} whileHover={{ borderColor: 'rgba(168,85,247,0.5)' }}>
        <input ref={fileInputRef} type="file" multiple hidden onChange={handleFileSelect} />
        <div className="files__dropzone-content">
          <Folder size={1.2} color="#a855f7" className="files__dropzone-folder" />
          <p className="files__dropzone-text">{dragOver ? 'Drop files here!' : 'Drag & drop files or click to browse'}</p>
          <p className="files__dropzone-hint">Max 25 MB per file • End-to-end encrypted</p>
        </div>
      </motion.div>

      {/* Share mode toggle for host */}
      {isHost && (
        <div className="files__share-mode">
          <span className="files__share-label">Share with:</span>
          <div className="files__share-toggle">
            <button className={`files__share-btn ${shareMode === 'all' ? 'files__share-btn--active' : ''}`} onClick={() => setShareMode('all')}>Everyone</button>
            <button className={`files__share-btn ${shareMode === 'select' ? 'files__share-btn--active' : ''}`} onClick={() => setShareMode('select')}>Select Users</button>
          </div>
        </div>
      )}

      {/* Upload progress */}
      <AnimatePresence>
        {uploadProgress && (
          <motion.div className="files__progress" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <div className="files__progress-info">
              <span>📤 {uploadProgress.name}</span>
              <div className="files__progress-stats">
                {uploadProgress.speed && <span className="files__progress-speed">⚡ {uploadProgress.speed}</span>}
                <span>{uploadProgress.phase === 'encrypting' ? '🔒 Encrypting...' : `${uploadProgress.progress}%`}</span>
              </div>
            </div>
            <div className="files__progress-bar">
              <motion.div className="files__progress-fill" animate={{ width: `${uploadProgress.phase === 'encrypting' ? 0 : uploadProgress.progress}%` }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* My files */}
      {myFiles.length > 0 && (
        <div className="files__section">
          <h3 className="files__section-title">{isHost ? '📤 Shared Files' : '📤 My Uploads'}</h3>
          <div className="files__grid">
            <AnimatePresence>
              {myFiles.map((file, i) => (
                <FileCard key={file.id} file={file} index={i} onDownload={downloadFile} onDelete={isHost ? deleteFile : null} onPreview={openPreview} canDelete={isHost} />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Received files */}
      {receivedFiles.length > 0 && (
        <div className="files__section">
          <h3 className="files__section-title">{isHost ? '📥 Received Files' : '📥 Available Files'}</h3>
          <div className="files__grid">
            <AnimatePresence>
              {receivedFiles.map((file, i) => (
                <FileCard key={file.id} file={file} index={i} onDownload={downloadFile} onDelete={isHost ? deleteFile : null} onPreview={openPreview} canDelete={isHost} />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {myFiles.length === 0 && receivedFiles.length === 0 && (
        <div className="files__empty">
          <span>📭</span>
          <p>No files shared yet</p>
        </div>
      )}
    </div>
  );
}

function FileCard({ file, index, onDownload, onDelete, onPreview, canDelete }) {
  const name = file.displayName || file.originalName || 'Unnamed';
  const size = file.originalSize || file.size;
  const icon = getFileIcon(name);

  return (
    <motion.div className="file-card glow-card" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0, transition: { delay: index * 0.05 } }} exit={{ opacity: 0, scale: 0.9 }} layout>
      <div className="file-card__icon">{icon}</div>
      <div className="file-card__info">
        <div className="file-card__name" title={name}>{name}</div>
        <div className="file-card__meta">
          {size && <span>{formatFileSize(size)}</span>}
          {file.uploadedBy && <span>by {file.uploadedBy}</span>}
        </div>
      </div>
      <div className="file-card__actions">
        <motion.button className="file-card__btn" title="Preview" onClick={() => onPreview(file.id, name)} whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}>👁️</motion.button>
        <motion.button className="file-card__btn" title="Download" onClick={() => onDownload(file.id, name)} whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}>📥</motion.button>
        {canDelete && <motion.button className="file-card__btn file-card__btn--danger" title="Delete" onClick={() => onDelete(file.id)} whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}>🗑️</motion.button>}
      </div>
    </motion.div>
  );
}
