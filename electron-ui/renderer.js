// ═══════════════════════════════════════════════════════════
//  LANtern Control Panel — Renderer
// ═══════════════════════════════════════════════════════════

console.log('[LANtern] Renderer script loaded');
console.log('[LANtern] window.lantern:', typeof window.lantern, window.lantern);

if (!window.lantern) {
  document.body.innerHTML = '<div style="padding:40px;color:#f44;font-family:monospace;"><h2>Error: Preload bridge not found</h2><p>window.lantern is undefined. Check preload.js path.</p></div>';
  throw new Error('window.lantern is undefined — preload.js did not load');
}

const { startServer, stopServer, openInBrowser, onServerLog, onServerStatus, onNetworkInfo } = window.lantern;

// ─── DOM Elements ───
const toggleBtn    = document.getElementById('toggleBtn');
const btnIcon      = document.getElementById('btnIcon');
const btnText      = document.getElementById('btnText');
const statusChip   = document.getElementById('statusChip');
const statusDot    = document.getElementById('statusDot');
const statusLabel  = document.getElementById('statusLabel');
const heroCard     = document.getElementById('heroCard');
const networkCard  = document.getElementById('networkCard');
const urlList      = document.getElementById('urlList');
const qrCanvas     = document.getElementById('qrCanvas');
const qrSection    = document.getElementById('qrSection');
const logConsole   = document.getElementById('logConsole');
const clearLogsBtn = document.getElementById('clearLogsBtn');

let isRunning = false;
let firstLog  = true;

// ─── Server Toggle ───
toggleBtn.addEventListener('click', async () => {
  toggleBtn.disabled = true;
  try {
    if (isRunning) {
      await stopServer();
    } else {
      await startServer();
    }
  } catch (err) {
    appendLog(`Error: ${err.message}`, 'error');
  }
  toggleBtn.disabled = false;
});

// ─── Clear Logs ───
clearLogsBtn.addEventListener('click', () => {
  logConsole.innerHTML = '<p class="log-placeholder">Server logs will appear here…</p>';
  firstLog = true;
});

// ─── Status Updates ───
onServerStatus((status) => {
  isRunning = status.running;

  if (isRunning) {
    statusChip.className   = 'status-chip running';
    statusLabel.textContent = 'Running';
    heroCard.classList.add('running');
    toggleBtn.className    = 'btn-primary stop';
    btnIcon.textContent    = '■';
    btnText.textContent    = 'Stop Server';
  } else {
    statusChip.className   = 'status-chip stopped';
    statusLabel.textContent = 'Stopped';
    heroCard.classList.remove('running');
    toggleBtn.className    = 'btn-primary';
    btnIcon.textContent    = '▶';
    btnText.textContent    = 'Start Server';
    networkCard.classList.add('hidden');
    urlList.innerHTML      = '';
    qrSection.classList.add('hidden');
  }
});

// ─── Network Info ───
onNetworkInfo((info) => {
  networkCard.classList.remove('hidden');
  urlList.innerHTML = '';

  // Local URL
  addUrlItem('Local', info.local, false);

  // Network URLs
  if (info.addresses && info.addresses.length > 0) {
    info.addresses.forEach((addr, i) => {
      addUrlItem(`Network${info.addresses.length > 1 ? ' ' + (i + 1) : ''}`, addr, true);
    });

    // QR Code for first network address
    renderQR(info.addresses[0]);
  }
});

function addUrlItem(label, url, showOpen) {
  const item = document.createElement('div');
  item.className = 'url-item';

  const left = document.createElement('div');
  left.className = 'url-item-left';

  const labelEl = document.createElement('span');
  labelEl.className = 'url-label';
  labelEl.textContent = label;

  const valueEl = document.createElement('span');
  valueEl.className = 'url-value';
  valueEl.textContent = url;

  left.appendChild(labelEl);
  left.appendChild(valueEl);

  const btnGroup = document.createElement('div');
  btnGroup.style.display = 'flex';
  btnGroup.style.gap = '6px';

  const copyBtn = document.createElement('button');
  copyBtn.className = 'btn-copy';
  copyBtn.textContent = 'Copy';
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url);
      copyBtn.textContent = '✓ Copied';
      copyBtn.classList.add('copied');
      setTimeout(() => {
        copyBtn.textContent = 'Copy';
        copyBtn.classList.remove('copied');
      }, 1500);
    } catch { /* clipboard API may fail silently */ }
  });

  btnGroup.appendChild(copyBtn);

  if (showOpen) {
    const openBtn = document.createElement('button');
    openBtn.className = 'btn-open';
    openBtn.textContent = 'Open';
    openBtn.addEventListener('click', () => openInBrowser(url));
    btnGroup.appendChild(openBtn);
  }

  item.appendChild(left);
  item.appendChild(btnGroup);
  urlList.appendChild(item);
}

// ─── Server Logs ───
onServerLog((data) => {
  appendLog(data.message, data.type || 'stdout');
});

function appendLog(message, type) {
  if (firstLog) {
    logConsole.innerHTML = '';
    firstLog = false;
  }

  const line = document.createElement('div');
  line.className = `log-line ${type}`;
  line.textContent = message;

  // Colorize certain keywords
  if (message.includes('🏮') || message.includes('Server running') || message.includes('LANtern')) {
    line.className = 'log-line info';
  }
  if (message.includes('successfully') || message.includes('listening')) {
    line.className = 'log-line success';
  }
  if (message.includes('Error') || message.includes('error')) {
    line.className = 'log-line error';
  }

  logConsole.appendChild(line);

  // Auto-scroll to bottom
  logConsole.scrollTop = logConsole.scrollHeight;

  // Cap log lines at 500
  while (logConsole.children.length > 500) {
    logConsole.removeChild(logConsole.firstChild);
  }
}

// ─── QR Code Renderer (minimal Canvas implementation) ───
// We generate QR codes purely with Canvas + a tiny QR matrix generator
// to avoid needing an npm dependency in the renderer.

function renderQR(text) {
  try {
    const matrix = generateQRMatrix(text);
    const size = 160;
    const moduleCount = matrix.length;
    const cellSize = Math.floor(size / moduleCount);
    const totalSize = cellSize * moduleCount;

    qrCanvas.width = totalSize;
    qrCanvas.height = totalSize;
    const ctx = qrCanvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, totalSize, totalSize);

    ctx.fillStyle = '#1a1a2e';
    for (let row = 0; row < moduleCount; row++) {
      for (let col = 0; col < moduleCount; col++) {
        if (matrix[row][col]) {
          ctx.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        }
      }
    }

    qrSection.classList.remove('hidden');
  } catch (e) {
    // QR generation failed — hide section silently
    qrSection.classList.add('hidden');
  }
}

// ─── Minimal QR Code Matrix Generator ───
// Generates a Version 2 (25x25) QR Code with ECC Level L
// Supports only alphanumeric/byte mode for short URLs

function generateQRMatrix(data) {
  // For simplicity we use a proven approach: encode URL into a known-size QR
  // This is a minimal implementation sufficient for short URLs (< 77 chars)
  const QRCode = createQREncoder();
  return QRCode.generate(data);
}

function createQREncoder() {
  // Minimal QR Encoder — supports byte mode, ECC L, version auto-select (1-4)
  const GF256_EXP = new Uint8Array(256);
  const GF256_LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF256_EXP[i] = x;
    GF256_LOG[x] = i;
    x = (x << 1) ^ (x >= 128 ? 0x11d : 0);
  }
  GF256_EXP[255] = GF256_EXP[0];

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF256_EXP[(GF256_LOG[a] + GF256_LOG[b]) % 255];
  }

  function polyMul(p1, p2) {
    const result = new Uint8Array(p1.length + p2.length - 1);
    for (let i = 0; i < p1.length; i++)
      for (let j = 0; j < p2.length; j++)
        result[i + j] ^= gfMul(p1[i], p2[j]);
    return result;
  }

  function generatorPoly(n) {
    let g = new Uint8Array([1]);
    for (let i = 0; i < n; i++)
      g = polyMul(g, new Uint8Array([1, GF256_EXP[i]]));
    return g;
  }

  function eccEncode(data, eccLen) {
    const gen = generatorPoly(eccLen);
    const msg = new Uint8Array(data.length + eccLen);
    msg.set(data);
    for (let i = 0; i < data.length; i++) {
      const coef = msg[i];
      if (coef !== 0)
        for (let j = 0; j < gen.length; j++)
          msg[i + j] ^= gfMul(gen[j], coef);
    }
    return msg.slice(data.length);
  }

  // Version configs: [version, size, dataBytes (ECC L), eccPerBlock, numBlocks]
  const VERSIONS = [
    [1, 21, 19, 7, 1],
    [2, 25, 34, 10, 1],
    [3, 29, 55, 15, 1],
    [4, 33, 80, 20, 1],
  ];

  function selectVersion(dataLen) {
    // Byte mode overhead: 4 (mode) + 8/16 (count) + data*8 + terminator up to 4
    for (const v of VERSIONS) {
      if (dataLen <= v[2] - 2) return v; // -2 for mode indicator + count byte overhead
    }
    throw new Error('Data too long for QR');
  }

  function buildDataCodewords(data, totalBytes) {
    const bits = [];
    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--)
        bits.push((val >> i) & 1);
    }

    // Mode: byte (0100)
    pushBits(0b0100, 4);
    // Character count (8 bits for versions 1-9)
    pushBits(data.length, 8);
    // Data
    for (let i = 0; i < data.length; i++)
      pushBits(data.charCodeAt(i), 8);
    // Terminator
    const remaining = totalBytes * 8 - bits.length;
    pushBits(0, Math.min(4, remaining));
    // Pad to byte boundary
    while (bits.length % 8 !== 0) bits.push(0);
    // Pad codewords
    const padBytes = [0xEC, 0x11];
    let padIdx = 0;
    while (bits.length < totalBytes * 8) {
      pushBits(padBytes[padIdx % 2], 8);
      padIdx++;
    }

    const codewords = new Uint8Array(totalBytes);
    for (let i = 0; i < totalBytes; i++) {
      let byte = 0;
      for (let b = 0; b < 8; b++)
        byte = (byte << 1) | bits[i * 8 + b];
      codewords[i] = byte;
    }
    return codewords;
  }

  function createMatrix(size) {
    const m = [];
    const reserved = [];
    for (let i = 0; i < size; i++) {
      m.push(new Uint8Array(size));
      reserved.push(new Uint8Array(size));
    }
    return { m, reserved, size };
  }

  function setModule(qr, row, col, val) {
    if (row >= 0 && row < qr.size && col >= 0 && col < qr.size) {
      qr.m[row][col] = val ? 1 : 0;
      qr.reserved[row][col] = 1;
    }
  }

  function addFinderPattern(qr, row, col) {
    for (let r = -1; r <= 7; r++)
      for (let c = -1; c <= 7; c++) {
        const rr = row + r, cc = col + c;
        if (rr < 0 || rr >= qr.size || cc < 0 || cc >= qr.size) continue;
        const inOuter = r === 0 || r === 6 || c === 0 || c === 6;
        const inInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        const inSep = r === -1 || r === 7 || c === -1 || c === 7;
        setModule(qr, rr, cc, (inOuter || inInner) && !inSep);
      }
  }

  function addAlignmentPattern(qr, row, col) {
    for (let r = -2; r <= 2; r++)
      for (let c = -2; c <= 2; c++) {
        const dark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
        setModule(qr, row + r, col + c, dark);
      }
  }

  function addTimingPatterns(qr) {
    for (let i = 8; i < qr.size - 8; i++) {
      setModule(qr, 6, i, i % 2 === 0);
      setModule(qr, i, 6, i % 2 === 0);
    }
  }

  function reserveFormatArea(qr) {
    // Format info areas around finders
    for (let i = 0; i < 8; i++) {
      qr.reserved[8][i] = 1;
      qr.reserved[i][8] = 1;
      qr.reserved[8][qr.size - 1 - i] = 1;
      qr.reserved[qr.size - 1 - i][8] = 1;
    }
    qr.reserved[8][8] = 1;
    // Dark module
    setModule(qr, qr.size - 8, 8, 1);
  }

  function placeData(qr, data) {
    let bitIdx = 0;
    let upward = true;
    for (let col = qr.size - 1; col >= 0; col -= 2) {
      if (col === 6) col = 5; // skip timing column
      const rows = upward
        ? Array.from({ length: qr.size }, (_, i) => qr.size - 1 - i)
        : Array.from({ length: qr.size }, (_, i) => i);
      for (const row of rows) {
        for (let c = 0; c < 2; c++) {
          const cc = col - c;
          if (cc < 0) continue;
          if (qr.reserved[row][cc]) continue;
          const bit = bitIdx < data.length ? data[bitIdx] : 0;
          qr.m[row][cc] = bit;
          bitIdx++;
        }
      }
      upward = !upward;
    }
  }

  function applyMask(qr, maskId) {
    const maskFn = [
      (r, c) => (r + c) % 2 === 0,
      (r, c) => r % 2 === 0,
      (r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2 + (r * c) % 3) === 0,
      (r, c) => ((r * c) % 2 + (r * c) % 3) % 2 === 0,
      (r, c) => ((r + c) % 2 + (r * c) % 3) % 2 === 0,
    ][maskId];

    for (let r = 0; r < qr.size; r++)
      for (let c = 0; c < qr.size; c++)
        if (!qr.reserved[r][c])
          qr.m[r][c] ^= maskFn(r, c) ? 1 : 0;
  }

  // Format info (ECC L, mask 0-7) lookup — precomputed BCH(15,5)
  const FORMAT_INFO = [
    0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976,
    0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0,
  ];

  function writeFormatInfo(qr, maskId) {
    // ECC Level L = 01, so index = 0b01_000 | maskId = 8 + maskId
    // Actually for L: bits = 01, so format = (01 << 3) | mask = 8 | mask  ... but the lookup is 0-indexed for L
    // Standard: L=1, so info index = 8 + maskId ... but our array may differ
    // Corrected: ECC L format info bits start at index 8
    // But simpler: just use mask 0 with ECC L
    const info = FORMAT_INFO[maskId]; // ECC L, mask 0-7 (first 8 entries are L)
    const bits = [];
    for (let i = 14; i >= 0; i--)
      bits.push((info >> i) & 1);

    // Horizontal: row 8
    const hPositions = [0, 1, 2, 3, 4, 5, 7, 8, qr.size - 8, qr.size - 7, qr.size - 6, qr.size - 5, qr.size - 4, qr.size - 3, qr.size - 2];
    for (let i = 0; i < 15; i++)
      qr.m[8][hPositions[i]] = bits[i];

    // Vertical: col 8
    const vPositions = [qr.size - 1, qr.size - 2, qr.size - 3, qr.size - 4, qr.size - 5, qr.size - 6, qr.size - 7, 8, 7, 5, 4, 3, 2, 1, 0];
    for (let i = 0; i < 15; i++)
      qr.m[vPositions[i]][8] = bits[i];
  }

  function scorePenalty(qr) {
    let score = 0;
    // Rule 1: runs of same color
    for (let r = 0; r < qr.size; r++) {
      let count = 1;
      for (let c = 1; c < qr.size; c++) {
        if (qr.m[r][c] === qr.m[r][c - 1]) {
          count++;
          if (count === 5) score += 3;
          else if (count > 5) score++;
        } else count = 1;
      }
    }
    for (let c = 0; c < qr.size; c++) {
      let count = 1;
      for (let r = 1; r < qr.size; r++) {
        if (qr.m[r][c] === qr.m[r - 1][c]) {
          count++;
          if (count === 5) score += 3;
          else if (count > 5) score++;
        } else count = 1;
      }
    }
    return score;
  }

  return {
    generate(text) {
      const [ver, size, dataBytes, eccPerBlock, numBlocks] = selectVersion(text.length);

      // Build data codewords
      const dataCW = buildDataCodewords(text, dataBytes);

      // ECC
      const eccCW = eccEncode(dataCW, eccPerBlock);

      // Interleave (single block for versions 1-4 ECC L)
      const allBits = [];
      const allCW = new Uint8Array(dataCW.length + eccCW.length);
      allCW.set(dataCW);
      allCW.set(eccCW, dataCW.length);
      for (let i = 0; i < allCW.length; i++)
        for (let b = 7; b >= 0; b--)
          allBits.push((allCW[i] >> b) & 1);

      // Create matrix
      const qr = createMatrix(size);

      // Finder patterns
      addFinderPattern(qr, 0, 0);
      addFinderPattern(qr, 0, size - 7);
      addFinderPattern(qr, size - 7, 0);

      // Alignment pattern (version 2+)
      if (ver >= 2) {
        const alignPos = [6, size - 7];
        for (const r of alignPos)
          for (const c of alignPos) {
            // Skip if overlaps with finder
            if (r <= 8 && c <= 8) continue;
            if (r <= 8 && c >= size - 8) continue;
            if (r >= size - 8 && c <= 8) continue;
            addAlignmentPattern(qr, r, c);
          }
      }

      // Timing
      addTimingPatterns(qr);
      reserveFormatArea(qr);

      // Version info (only version >= 7, not needed here)

      // Place data
      placeData(qr, allBits);

      // Find best mask
      let bestMask = 0;
      let bestScore = Infinity;
      for (let mask = 0; mask < 8; mask++) {
        // Clone matrix
        const clone = createMatrix(size);
        for (let r = 0; r < size; r++) {
          clone.m[r].set(qr.m[r]);
          clone.reserved[r].set(qr.reserved[r]);
        }
        applyMask(clone, mask);
        writeFormatInfo(clone, mask);
        const s = scorePenalty(clone);
        if (s < bestScore) {
          bestScore = s;
          bestMask = mask;
        }
      }

      applyMask(qr, bestMask);
      writeFormatInfo(qr, bestMask);

      return qr.m;
    }
  };
}
