import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const SUGGESTED_MODELS = [
  { name: 'llama3.2', desc: '3B — fast, good for general tasks' },
  { name: 'mistral', desc: '7B — balanced quality & speed' },
  { name: 'codellama', desc: '7B — optimized for code' },
  { name: 'phi3', desc: '3.8B — compact Microsoft model' },
  { name: 'gemma2', desc: '2B — lightweight Google model' },
];

export default function AiAssistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [ollamaStatus, setOllamaStatus] = useState('checking'); // 'checking' | 'online' | 'offline'
  const [showModelPicker, setShowModelPicker] = useState(false);
  const messagesEndRef = useRef(null);
  const abortRef = useRef(null);

  // Check Ollama status & load models
  useEffect(() => {
    checkOllama();
  }, []);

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

  // Auto-scroll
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

    // Add placeholder for assistant response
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
        // Ollama streams JSON objects, one per line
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
          } catch { /* skip malformed chunks */ }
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
          updated[updated.length - 1] = {
            role: 'assistant',
            content: `⚠️ Error: ${err.message}`,
          };
          return updated;
        });
      }
    } finally {
      setIsLoading(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const clearChat = () => {
    setMessages([]);
  };

  const formatSize = (bytes) => {
    if (bytes >= 1e9) return (bytes / 1e9).toFixed(1) + ' GB';
    if (bytes >= 1e6) return (bytes / 1e6).toFixed(0) + ' MB';
    return (bytes / 1e3).toFixed(0) + ' KB';
  };

  // Simple markdown-lite renderer for AI responses
  const renderContent = (text) => {
    if (!text) return null;
    // Split into code blocks and text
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
      // Render inline code and bold
      const formatted = part
        .replace(/`([^`]+)`/g, '<code class="ai__inline-code">$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br/>');
      return <span key={i} dangerouslySetInnerHTML={{ __html: formatted }} />;
    });
  };

  // Offline state
  if (ollamaStatus === 'offline') {
    return (
      <div className="ai">
        <div className="section-header">
          <h2 className="section-header__title">🤖 AI Assistant</h2>
          <button className="btn btn--secondary btn--sm" onClick={checkOllama}>🔄 Retry</button>
        </div>
        <div className="ai__offline glow-card">
          <div className="ai__offline-icon">🦙</div>
          <h3>Ollama Not Running</h3>
          <p>Start Ollama to use the offline AI assistant. It runs entirely on your machine — no internet needed!</p>
          <div className="ai__setup-steps">
            <div className="ai__step">
              <span className="ai__step-num">1</span>
              <div>
                <strong>Install Ollama</strong>
                <p>Download from <code className="ai__inline-code">ollama.com</code></p>
              </div>
            </div>
            <div className="ai__step">
              <span className="ai__step-num">2</span>
              <div>
                <strong>Pull a model</strong>
                <p><code className="ai__inline-code">ollama pull llama3.2</code></p>
              </div>
            </div>
            <div className="ai__step">
              <span className="ai__step-num">3</span>
              <div>
                <strong>Start Ollama</strong>
                <p><code className="ai__inline-code">ollama serve</code></p>
              </div>
            </div>
          </div>
          <div className="ai__suggested-models">
            <p className="ai__suggested-title">Recommended models:</p>
            {SUGGESTED_MODELS.map(m => (
              <div key={m.name} className="ai__suggested-item">
                <span className="ai__suggested-name">{m.name}</span>
                <span className="ai__suggested-desc">{m.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (ollamaStatus === 'checking') {
    return (
      <div className="ai">
        <div className="section-header">
          <h2 className="section-header__title">🤖 AI Assistant</h2>
        </div>
        <div className="ai__loading glow-card">
          <div className="landing__spinner" />
          <p>Connecting to Ollama...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="ai">
      <div className="section-header">
        <h2 className="section-header__title">🤖 AI Assistant</h2>
        <div className="section-header__actions">
          <div className="ai__model-select-wrapper" style={{ position: 'relative' }}>
            <button 
              className="btn btn--secondary btn--sm"
              onClick={() => setShowModelPicker(!showModelPicker)}
            >
              🦙 {selectedModel || 'Select model'}
            </button>
            <AnimatePresence>
              {showModelPicker && (
                <motion.div
                  className="ai__model-dropdown"
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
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
                    <div className="ai__model-empty">No models found. Run: <code>ollama pull llama3.2</code></div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {messages.length > 0 && (
            <button className="btn btn--secondary btn--sm" onClick={clearChat}>🗑️ Clear</button>
          )}
        </div>
      </div>

      <div className="ai__container glow-card">
        <div className="ai__messages">
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                className={`ai__bubble ${msg.role === 'user' ? 'ai__bubble--user' : 'ai__bubble--assistant'}`}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.2 }}
                layout
              >
                <div className="ai__bubble-header">
                  {msg.role === 'user' ? '👤 You' : `🤖 ${selectedModel}`}
                </div>
                <div className="ai__bubble-content">
                  {msg.role === 'assistant' && msg.content === '' && isLoading ? (
                    <div className="ai__typing">
                      <span /><span /><span />
                    </div>
                  ) : (
                    renderContent(msg.content)
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {messages.length === 0 && (
            <div className="ai__empty">
              <span className="ai__empty-icon">🤖</span>
              <p>Ask anything! Your AI runs 100% offline via Ollama.</p>
              <div className="ai__quick-prompts">
                {['Explain recursion simply', 'Write a Python sort function', 'What is TCP vs UDP?', 'Debug tips for JavaScript'].map(q => (
                  <button key={q} className="ai__quick-btn" onClick={() => setInput(q)}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <form className="ai__form glow-card" onSubmit={handleSend}>
        <input
          className="ai__input"
          type="text"
          placeholder={models.length === 0 ? 'No models installed...' : `Ask ${selectedModel} anything...`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading || models.length === 0}
        />
        {isLoading ? (
          <motion.button
            className="ai__stop"
            type="button"
            onClick={handleStop}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            title="Stop generating"
          >
            ⏹️
          </motion.button>
        ) : (
          <motion.button
            className="ai__send"
            type="submit"
            disabled={!input.trim() || models.length === 0}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            📤
          </motion.button>
        )}
      </form>
    </div>
  );
}
