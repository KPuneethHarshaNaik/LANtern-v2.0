import React, { createContext, useContext, useReducer, useCallback, useRef, useEffect } from 'react';
import { io } from 'socket.io-client';
import { CryptoHelper } from '../utils/crypto';
import { OfflineQueue } from '../utils/offlineQueue';

const AppContext = createContext(null);

const initialState = {
  view: 'landing',
  user: null,
  isHost: false,
  sessionPassword: null,
  connectedUsers: [],
  isConnected: false,
  activeSection: 'home',
  sidebarOpen: false,
  hostFiles: [],
  clientFiles: [],
  sharedTexts: [],
  receivedTexts: [],
  chatMessages: [],
  toast: null,
  previewFile: null,
  uploadProgress: null,
};

function reducer(state, action) {
  switch (action.type) {
    case 'SET_VIEW': return { ...state, view: action.payload };
    case 'SET_USER': return { ...state, user: action.payload };
    case 'SET_IS_HOST': return { ...state, isHost: action.payload };
    case 'SET_SESSION_PASSWORD': return { ...state, sessionPassword: action.payload };
    case 'SET_CONNECTED_USERS': return { ...state, connectedUsers: action.payload };
    case 'SET_CONNECTED': return { ...state, isConnected: action.payload };
    case 'SET_SECTION': return { ...state, activeSection: action.payload, sidebarOpen: false };
    case 'TOGGLE_SIDEBAR': return { ...state, sidebarOpen: !state.sidebarOpen };
    case 'CLOSE_SIDEBAR': return { ...state, sidebarOpen: false };
    case 'SET_HOST_FILES': return { ...state, hostFiles: action.payload };
    case 'ADD_HOST_FILE': return { ...state, hostFiles: [action.payload, ...state.hostFiles] };
    case 'SET_CLIENT_FILES': return { ...state, clientFiles: action.payload };
    case 'ADD_CLIENT_FILE': return { ...state, clientFiles: [action.payload, ...state.clientFiles] };
    case 'REMOVE_FILE': return { ...state, hostFiles: state.hostFiles.filter(f => f.id !== action.payload), clientFiles: state.clientFiles.filter(f => f.id !== action.payload) };
    case 'SET_SHARED_TEXTS': return { ...state, sharedTexts: action.payload };
    case 'ADD_SHARED_TEXT': return { ...state, sharedTexts: [action.payload, ...state.sharedTexts] };
    case 'SET_RECEIVED_TEXTS': return { ...state, receivedTexts: action.payload };
    case 'ADD_RECEIVED_TEXT': return { ...state, receivedTexts: [action.payload, ...state.receivedTexts] };
    case 'REMOVE_TEXT': return { ...state, sharedTexts: state.sharedTexts.filter(t => t.id !== action.payload), receivedTexts: state.receivedTexts.filter(t => t.id !== action.payload) };
    case 'ADD_CHAT_MESSAGE': return { ...state, chatMessages: [...state.chatMessages, action.payload] };
    case 'SET_CHAT_MESSAGES': return { ...state, chatMessages: action.payload };
    case 'EXPIRE_CHAT_MESSAGES': return { ...state, chatMessages: state.chatMessages.filter(m => !action.payload.includes(m.id)) };
    case 'SHOW_TOAST': return { ...state, toast: action.payload };
    case 'HIDE_TOAST': return { ...state, toast: null };
    case 'SET_PREVIEW': return { ...state, previewFile: action.payload };
    case 'SET_UPLOAD_PROGRESS': return { ...state, uploadProgress: action.payload };
    default: return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const socketRef = useRef(null);
  const cryptoRef = useRef(new CryptoHelper());
  const offlineQueueRef = useRef(new OfflineQueue());
  const toastTimerRef = useRef(null);
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);

  useEffect(() => {
    const socket = io({ reconnection: true, reconnectionAttempts: Infinity, reconnectionDelay: 1000, reconnectionDelayMax: 5000, timeout: 20000, transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => dispatch({ type: 'SET_CONNECTED', payload: true }));
    socket.on('disconnect', (reason) => {
      dispatch({ type: 'SET_CONNECTED', payload: false });
      if (reason === 'io server disconnect') socket.connect();
      showToast('Disconnected from server', 'error');
    });
    socket.on('reconnect', () => {
      dispatch({ type: 'SET_CONNECTED', payload: true });
      showToast('Reconnected!', 'success');
      const s = stateRef.current;
      if (s.user) {
        socket.emit('register', { name: s.user.name, isHost: s.isHost, password: s.sessionPassword, hostKey: '' });
        loadFiles(); loadTexts(); flushOfflineQueue();
      }
    });
    socket.on('registered', (user) => {
      dispatch({ type: 'SET_USER', payload: user });
      dispatch({ type: 'SET_IS_HOST', payload: user.isHost });
      dispatch({ type: 'SET_VIEW', payload: 'dashboard' });
      loadFiles(); loadTexts(); loadChatHistory();
    });
    socket.on('error', (data) => showToast(data.message, 'error'));
    socket.on('sessionEnded', (data) => { showToast(data.message, 'error'); setTimeout(() => window.location.reload(), 2000); });
    socket.on('kicked', (data) => { showToast(data.message, 'error'); setTimeout(() => window.location.reload(), 2000); });
    socket.on('blocked', (data) => { showToast(data.message, 'error'); setTimeout(() => window.location.reload(), 2000); });
    socket.on('usersUpdate', (data) => dispatch({ type: 'SET_CONNECTED_USERS', payload: data.users }));
    socket.on('userJoined', (user) => showToast(`${user.name} joined`, 'info'));
    socket.on('userLeft', (user) => showToast(`${user.name} left`, 'info'));
    socket.on('newHostFile', (file) => { if (!stateRef.current.isHost) { dispatch({ type: 'ADD_HOST_FILE', payload: file }); showToast(`New file: ${file.originalName}`, 'success'); } });
    socket.on('newClientFile', (file) => { if (stateRef.current.isHost) { dispatch({ type: 'ADD_CLIENT_FILE', payload: file }); showToast(`File received: ${file.originalName}`, 'success'); } });
    socket.on('fileDeleted', ({ fileId }) => dispatch({ type: 'REMOVE_FILE', payload: fileId }));
    socket.on('newHostText', (text) => { if (!stateRef.current.isHost) { dispatch({ type: 'ADD_RECEIVED_TEXT', payload: text }); showToast('New message from host', 'success'); } });
    socket.on('newClientText', (text) => { if (stateRef.current.isHost) { dispatch({ type: 'ADD_RECEIVED_TEXT', payload: text }); showToast('New message received', 'success'); } });
    socket.on('textDeleted', ({ textId }) => dispatch({ type: 'REMOVE_TEXT', payload: textId }));
    socket.on('newChatMessage', (message) => dispatch({ type: 'ADD_CHAT_MESSAGE', payload: message }));
    socket.on('chatMessagesExpired', ({ ids }) => dispatch({ type: 'EXPIRE_CHAT_MESSAGES', payload: ids }));
    return () => { socket.disconnect(); };
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    dispatch({ type: 'SHOW_TOAST', payload: { message, type, id: Date.now() } });
    toastTimerRef.current = setTimeout(() => dispatch({ type: 'HIDE_TOAST' }), 4000);
  }, []);

  const joinSession = useCallback(async (name, password, hostKey, asHost) => {
    if (!name) { showToast('Please enter your name', 'error'); return; }
    if (!password) { showToast('Please enter a session password', 'error'); return; }
    if (asHost && !hostKey) { showToast('Host key required', 'error'); return; }
    try { await cryptoRef.current.deriveKey(password); dispatch({ type: 'SET_SESSION_PASSWORD', payload: password }); }
    catch { showToast('Failed to initialize encryption', 'error'); return; }
    socketRef.current.emit('register', { name, isHost: asHost, password, hostKey });
  }, [showToast]);

  const loadFiles = useCallback(async () => {
    const s = stateRef.current; if (!s.user) return;
    try {
      const res = await fetch(`/api/files?userId=${s.user.id}&isHost=${s.isHost}`);
      const data = await res.json();
      dispatch({ type: 'SET_HOST_FILES', payload: data.hostFiles || [] });
      if (data.clientFiles) dispatch({ type: 'SET_CLIENT_FILES', payload: data.clientFiles || [] });
    } catch (e) { console.error('Load files failed:', e); }
  }, []);

  const loadTexts = useCallback(async () => {
    const s = stateRef.current; if (!s.user) return;
    try {
      const res = await fetch(`/api/texts?userId=${s.user.id}&isHost=${s.isHost}`);
      const data = await res.json();
      const texts = data.texts || [];
      if (s.isHost) { dispatch({ type: 'SET_SHARED_TEXTS', payload: texts.filter(t => t.isFromHost) }); dispatch({ type: 'SET_RECEIVED_TEXTS', payload: texts.filter(t => !t.isFromHost) }); }
      else { dispatch({ type: 'SET_RECEIVED_TEXTS', payload: texts.filter(t => t.isFromHost) }); }
    } catch (e) { console.error('Load texts failed:', e); }
  }, []);

  const loadChatHistory = useCallback(async () => {
    try { const res = await fetch('/api/chat'); const data = await res.json(); dispatch({ type: 'SET_CHAT_MESSAGES', payload: data.messages || [] }); }
    catch (e) { console.error('Load chat failed:', e); }
  }, []);

  const sendChat = useCallback(async (message) => {
    if (!message.trim()) return;
    const s = stateRef.current;
    try {
      const encrypted = await cryptoRef.current.encrypt(message);
      const payload = { content: encrypted, userId: s.user.id, userName: s.user.name, isHost: s.isHost };
      if (s.isConnected) { socketRef.current.emit('chatMessage', payload); }
      else { offlineQueueRef.current.enqueue('chat', payload); showToast('Message queued', 'info'); }
    } catch (e) { showToast('Failed to send: ' + e.message, 'error'); }
  }, [showToast]);

  const sendText = useCallback(async (content, sharedWith = 'all') => {
    if (!content.trim()) { showToast('Enter a message', 'error'); return; }
    const s = stateRef.current;
    try {
      const encrypted = await cryptoRef.current.encrypt(content);
      const payload = { encryptedContent: encrypted, sharedWith: s.isHost ? sharedWith : 'host', isHost: s.isHost, userId: s.user.id };
      if (!s.isConnected) { offlineQueueRef.current.enqueue('text', payload); showToast('Message queued', 'info'); return true; }
      const res = await fetch('/api/text', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const result = await res.json();
      if (result.success) { if (s.isHost) dispatch({ type: 'ADD_SHARED_TEXT', payload: result.text }); showToast('Message sent', 'success'); return true; }
      showToast(result.error || 'Send failed', 'error');
    } catch (e) { showToast('Send failed: ' + e.message, 'error'); }
    return false;
  }, [showToast]);

  const uploadFile = useCallback(async (file, isHost, sharedWith = 'all') => {
    const s = stateRef.current;
    try {
      dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: { name: file.name, progress: 0, speed: null, phase: 'encrypting' } });
      const encryptedBlob = await cryptoRef.current.encryptFile(file);
      if (!s.isConnected) { offlineQueueRef.current.enqueue('file', { encryptedBlob, fileName: file.name, fileSize: file.size, isHost, sharedWith }); dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: null }); showToast('File queued for upload', 'info'); return; }
      const formData = new FormData();
      formData.append('file', encryptedBlob, file.name + '.enc');
      if (isHost && sharedWith !== 'all') formData.append('sharedWith', JSON.stringify(sharedWith));
      formData.append('originalName', file.name);
      formData.append('originalSize', file.size);

      // Use XHR for upload progress tracking with speed
      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        let lastLoaded = 0;
        let lastTime = Date.now();
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const now = Date.now();
            const elapsed = (now - lastTime) / 1000;
            const bytesPerSec = elapsed > 0 ? (e.loaded - lastLoaded) / elapsed : 0;
            lastLoaded = e.loaded;
            lastTime = now;
            const pct = Math.round((e.loaded / e.total) * 100);
            let speedStr = '';
            if (bytesPerSec > 1048576) speedStr = (bytesPerSec / 1048576).toFixed(1) + ' MB/s';
            else if (bytesPerSec > 1024) speedStr = (bytesPerSec / 1024).toFixed(0) + ' KB/s';
            else if (bytesPerSec > 0) speedStr = Math.round(bytesPerSec) + ' B/s';
            dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: { name: file.name, progress: pct, speed: speedStr, phase: 'uploading' } });
          }
        });
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try { resolve(JSON.parse(xhr.responseText)); } catch { resolve({}); }
          } else { reject(new Error('Upload failed')); }
        };
        xhr.onerror = () => reject(new Error('Network error'));
        xhr.open('POST', `/api/upload?isHost=${isHost}&userId=${s.user.id}`);
        xhr.send(formData);
      }).then((result) => {
        dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: { name: file.name, progress: 100, speed: null, phase: 'done' } });
        setTimeout(() => dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: null }), 800);
        if (result.success) { result.file.displayName = file.name; result.file.originalSize = file.size; if (isHost) dispatch({ type: 'ADD_HOST_FILE', payload: result.file }); showToast(`Uploaded: ${file.name}`, 'success'); }
        else showToast(result.error || 'Upload failed', 'error');
      });
    } catch (e) { dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: null }); showToast('Upload failed: ' + e.message, 'error'); }
  }, [showToast]);

  const downloadFile = useCallback(async (fileId, originalName) => {
    const s = stateRef.current;
    showToast('Downloading...', 'info');
    try {
      const res = await fetch(`/api/download/${fileId}?userId=${s.user.id}&isHost=${s.isHost}`);
      if (!res.ok) throw new Error('Download failed');
      const encryptedBlob = await res.blob();
      const decryptedBlob = await cryptoRef.current.decryptFile(encryptedBlob, originalName);
      const url = URL.createObjectURL(decryptedBlob);
      const a = document.createElement('a'); a.href = url; a.download = originalName; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
      showToast('Downloaded!', 'success');
    } catch (e) { showToast('Download failed: ' + e.message, 'error'); }
  }, [showToast]);

  const deleteFile = useCallback(async (fileId) => {
    const s = stateRef.current;
    try { const res = await fetch(`/api/files/${fileId}?isHost=${s.isHost}`, { method: 'DELETE' }); const result = await res.json(); if (result.success) showToast('File deleted', 'success'); else showToast(result.error || 'Delete failed', 'error'); }
    catch { showToast('Delete failed', 'error'); }
  }, [showToast]);

  const deleteText = useCallback(async (textId) => {
    const s = stateRef.current;
    try { const res = await fetch(`/api/texts/${textId}?isHost=${s.isHost}`, { method: 'DELETE' }); const result = await res.json(); if (result.success) showToast('Message deleted', 'success'); }
    catch { showToast('Delete failed', 'error'); }
  }, [showToast]);

  const openPreview = useCallback(async (fileId, originalName) => {
    const s = stateRef.current;
    showToast('Loading preview...', 'info');
    try {
      const res = await fetch(`/api/download/${fileId}?userId=${s.user.id}&isHost=${s.isHost}`);
      if (!res.ok) throw new Error('Failed to load');
      const encryptedBlob = await res.blob();
      const decryptedBlob = await cryptoRef.current.decryptFile(encryptedBlob, originalName);
      const url = URL.createObjectURL(decryptedBlob);
      dispatch({ type: 'SET_PREVIEW', payload: { url, name: originalName, fileId } });
    } catch (e) { showToast('Preview failed: ' + e.message, 'error'); }
  }, [showToast]);

  const closePreview = useCallback(() => {
    if (state.previewFile?.url) URL.revokeObjectURL(state.previewFile.url);
    dispatch({ type: 'SET_PREVIEW', payload: null });
  }, [state.previewFile]);

  const kickUser = useCallback((userId) => { socketRef.current.emit('kickUser', { userId }); showToast('User removed', 'info'); }, [showToast]);
  const blockUser = useCallback((userId) => { socketRef.current.emit('blockUser', { userId }); showToast('User blocked', 'warning'); }, [showToast]);

  const downloadAll = useCallback(async (type) => {
    const s = stateRef.current;
    showToast('Preparing download...', 'info');
    try {
      const res = await fetch(`/api/download-all?type=${type}&userId=${s.user.id}&isHost=${s.isHost}`);
      if (!res.ok) throw new Error('Download failed');
      const zipBlob = await res.blob();
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a'); a.href = url; a.download = `LANtern-${type}-${Date.now()}.zip`; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
      showToast('Download complete', 'success');
    } catch (e) { showToast('Download failed: ' + e.message, 'error'); }
  }, [showToast]);

  const decryptText = useCallback(async (encrypted) => {
    try { return await cryptoRef.current.decrypt(encrypted); } catch { return '[Unable to decrypt]'; }
  }, []);

  const flushOfflineQueue = useCallback(async () => {
    const items = offlineQueueRef.current.dequeueAll();
    if (items.length === 0) return;
    const s = stateRef.current;
    showToast(`Sending ${items.length} queued item(s)...`, 'info');
    for (const item of items) {
      try {
        if (item.type === 'chat') socketRef.current.emit('chatMessage', item.data);
        else if (item.type === 'text') await fetch('/api/text', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item.data) });
        else if (item.type === 'file') { const fd = new FormData(); fd.append('file', item.data.encryptedBlob, item.data.fileName + '.enc'); if (item.data.isHost && item.data.sharedWith) fd.append('sharedWith', JSON.stringify(item.data.sharedWith)); await fetch(`/api/upload?isHost=${item.data.isHost}&userId=${s.user.id}`, { method: 'POST', body: fd }); }
      } catch { offlineQueueRef.current.enqueue(item.type, item.data); }
    }
  }, [showToast]);

  const logout = useCallback(() => window.location.reload(), []);

  const value = { ...state, dispatch, joinSession, sendChat, sendText, uploadFile, downloadFile, deleteFile, deleteText, openPreview, closePreview, kickUser, blockUser, downloadAll, decryptText, logout, showToast, loadFiles, loadTexts };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
