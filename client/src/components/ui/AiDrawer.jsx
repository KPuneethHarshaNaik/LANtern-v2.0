import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const SUGGESTED_MODELS = [
  { name: 'llama3.2', desc: '3B — fast, general tasks' },
  { name: 'mistral', desc: '7B — balanced quality' },
  { name: 'codellama', desc: '7B — code focused' },
  { name: 'phi3', desc: '3.8B — compact' },
  { name: 'gemma2', desc: '2B — lightweight' },
];

export default function AiDrawer() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [ollamaStatus, setOllamaStatus] = useState('checking');
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const messagesEndRef = useRef(null);
  const abortRef = useRef(null);
  const inputRef = useRef(null);

  // Check Ollama on first open
  const checkedRef = useRef(false);
  useEffect(() => {
    if (open && !checkedRef.current) {
      checkedRef.current = true;
      checkOllama();
    }
  }, [open]);

  // Focus input when opened
  useEffect(() => {
    if (open && ollamaStatus === 'online') {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [open, ollamaStatus]);

  const checkOllama = async () => {
    setOllamaStatus('checking');
    try {
      const res = await fetch('/api/ollama/models');
      if (!res.ok) throw new Error();
      const data = await res.json();
      setModels(data.models || []);
      setOllamaStatus('online');
      if (data.models?.length > 0 && !selectedModel) {
        setSelectedModel(data.models[0].name);
      }
    } catch {
      setOllamaStatus('offline');
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading || ollamaStatus !== 'online' || !selectedModel) return;

    const userMsg = { role: 'user', content: input.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    const assistantMsg = { role: 'assistant', content: '' };
    setMessages([...newMessages, assistantMsg]);

    try {
      const controller = new AbortController();
      abortRef.current = controller;

      const res = await fetch('/api/ollama/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: selectedModel,
          messages: newMessages.map(m => ({ role: m.role, content: m.content })),
          stream: true,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(err.error || 'Request failed');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter(l => l.trim());
        for (const line of lines) {
          try {
            const parsed = JSON.parse(line);
            if (parsed.message?.content) {
              fullContent += parsed.message.content;
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1] = { role: 'assistant', content: fullContent };
                return updated;
              });
            }
          } catch { /* skip */ }
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        setMessages(prev => {
          const updated = [...prev];
          if (updated[updated.length - 1]?.content === '') {
            updated[updated.length - 1].content = '*[Cancelled]*';
          }
          return updated;
        });
      } else {
        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: 'assistant', content: `⚠️ Error: ${err.message}` };
          return updated;
        });
      }
    } finally {
      setIsLoading(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => abortRef.current?.abort();
  const clearChat = () => setMessages([]);

  const formatSize = (bytes) => {
    if (bytes >= 1e9) return (bytes / 1e9).toFixed(1) + ' GB';
    if (bytes >= 1e6) return (bytes / 1e6).toFixed(0) + ' MB';
    return (bytes / 1e3).toFixed(0) + ' KB';
  };

  const renderContent = (text) => {
    if (!text) return null;
    const parts = text.split(/(```[\s\S]*?```)/g);
    return parts.map((part, i) => {
      if (part.startsWith('```') && part.endsWith('```')) {
        const lines = part.slice(3, -3).split('\n');
        const lang = lines[0].trim();
        const code = lang ? lines.slice(1).join('\n') : lines.join('\n');
        return (
          <div key={i} className="ai__code-block">
            {lang && <div className="ai__code-lang">{lang}</div>}
            <pre className="ai__code-pre"><code>{code}</code></pre>
          </div>
        );
      }
      const formatted = part
        .replace(/`([^`]+)`/g, '<code class="ai__inline-code">$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br/>');
      return <span key={i} dangerouslySetInnerHTML={{ __html: formatted }} />;
    });
  };

  // Drawer content based on status
  const renderDrawerBody = () => {
    if (ollamaStatus === 'checking') {
      return (
        <div className="aidrawer__status-panel">
          <div className="landing__spinner" />
          <p>Connecting to Ollama...</p>
        </div>
      );
    }

    if (ollamaStatus === 'offline') {
      return (
        <div className="aidrawer__status-panel">
          <div className="aidrawer__offline-icon">🦙</div>
          <h3>Ollama Not Running</h3>
          <p>Start Ollama for offline AI:</p>
          <div className="aidrawer__steps">
            <span>1. Install from <code className="ai__inline-code">ollama.com</code></span>
            <span>2. <code className="ai__inline-code">ollama pull llama3.2</code></span>
            <span>3. <code className="ai__inline-code">ollama serve</code></span>
          </div>
          <button className="btn btn--primary btn--sm" onClick={checkOllama} style={{ marginTop: 12 }}>🔄 Retry Connection</button>
        </div>
      );
    }

    return (
      <>
        <div className="aidrawer__messages">
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                className={`ai__bubble ${msg.role === 'user' ? 'ai__bubble--user' : 'ai__bubble--assistant'}`}
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.15 }}
                layout
              >
                <div className="ai__bubble-header">
                  {msg.role === 'user' ? '👤 You' : `🤖 ${selectedModel}`}
                </div>
                <div className="ai__bubble-content">
                  {msg.role === 'assistant' && msg.content === '' && isLoading ? (
                    <div className="ai__typing"><span /><span /><span /></div>
                  ) : renderContent(msg.content)}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {messages.length === 0 && (
            <div className="aidrawer__empty">
              <span>🤖</span>
              <p>Ask anything — 100% offline via Ollama</p>
              <div className="aidrawer__quick-prompts">
                {['Explain recursion', 'Sort in Python', 'TCP vs UDP'].map(q => (
                  <button key={q} className="ai__quick-btn" onClick={() => { setInput(q); inputRef.current?.focus(); }}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form className="aidrawer__form" onSubmit={handleSend}>
          <input
            ref={inputRef}
            className="aidrawer__input"
            type="text"
            placeholder={models.length === 0 ? 'No models installed...' : `Ask ${selectedModel}...`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading || models.length === 0}
          />
          {isLoading ? (
            <button className="aidrawer__action-btn aidrawer__action-btn--stop" type="button" onClick={handleStop} title="Stop">⏹️</button>
          ) : (
            <button className="aidrawer__action-btn" type="submit" disabled={!input.trim() || models.length === 0}>📤</button>
          )}
        </form>
      </>
    );
  };

  return (
    <>
      {/* Floating AI toggle button */}
      <AnimatePresence>
        {!open && (
          <motion.button
            className="aidrawer__fab"
            onClick={() => setOpen(true)}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            title="AI Assistant"
          >
            🤖
          </motion.button>
        )}
      </AnimatePresence>

      {/* Backdrop */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="aidrawer__backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            className={`aidrawer ${expanded ? 'aidrawer--expanded' : ''}`}
            initial={{ y: '100%', opacity: 0.5 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          >
            {/* Header */}
            <div className="aidrawer__header">
              <div className="aidrawer__header-left">
                <span className="aidrawer__header-icon">🤖</span>
                <span className="aidrawer__header-title">AI Assistant</span>
                {ollamaStatus === 'online' && (
                  <span className="aidrawer__status-dot" />
                )}
              </div>
              <div className="aidrawer__header-right">
                {/* Model picker */}
                {ollamaStatus === 'online' && (
                  <div style={{ position: 'relative' }}>
                    <button className="aidrawer__header-btn" onClick={() => setShowModelPicker(!showModelPicker)} title="Select model">
                      🦙 {selectedModel ? selectedModel.split(':')[0] : '...'}
                    </button>
                    <AnimatePresence>
                      {showModelPicker && (
                        <motion.div
                          className="aidrawer__model-dropdown"
                          initial={{ opacity: 0, y: 6, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.96 }}
                          transition={{ duration: 0.12 }}
                        >
                          {models.map(m => (
                            <button
                              key={m.name}
                              className={`ai__model-option ${m.name === selectedModel ? 'ai__model-option--active' : ''}`}
                              onClick={() => { setSelectedModel(m.name); setShowModelPicker(false); }}
                            >
                              <span className="ai__model-name">{m.name}</span>
                              <span className="ai__model-size">{formatSize(m.size)}</span>
                            </button>
                          ))}
                          {models.length === 0 && (
                            <div className="ai__model-empty">No models. Run: <code>ollama pull llama3.2</code></div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
                {messages.length > 0 && (
                  <button className="aidrawer__header-btn" onClick={clearChat} title="Clear chat">🗑️</button>
                )}
                <button className="aidrawer__header-btn" onClick={() => setExpanded(!expanded)} title={expanded ? 'Collapse' : 'Expand'}>
                  {expanded ? '⬇️' : '⬆️'}
                </button>
                <button className="aidrawer__header-btn aidrawer__header-btn--close" onClick={() => setOpen(false)} title="Close">✕</button>
              </div>
            </div>

            {/* Body */}
            <div className="aidrawer__body">
              {renderDrawerBody()}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
