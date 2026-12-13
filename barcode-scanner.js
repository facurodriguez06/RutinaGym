(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.BarcodeScannerCore = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  // Run-length patterns (sum = 7 modules each).
  // L and G start with a space (0) and end with a bar (1); R starts with a bar (1) and end with a space (0).
  const L_RUNS = [
    [3, 2, 1, 1],
    [2, 2, 2, 1],
    [2, 1, 2, 2],
    [1, 4, 1, 1],
    [1, 1, 3, 2],
    [1, 2, 3, 1],
    [1, 1, 1, 4],
    [1, 3, 1, 2],
    [1, 2, 1, 3],
    [3, 1, 1, 2]
  ];

  const G_RUNS = [
    [1, 1, 2, 3],
    [1, 2, 2, 2],
    [2, 2, 1, 2],
    [1, 1, 4, 1],
    [2, 3, 1, 1],
    [1, 3, 2, 1],
    [4, 1, 1, 1],
    [2, 1, 3, 1],
    [3, 1, 2, 1],
    [2, 1, 1, 3]
  ];

  const LG_PATTERNS = [
    ...L_RUNS.map((runs, digit) => ({ digit, parity: 'L', runs })),
    ...G_RUNS.map((runs, digit) => ({ digit, parity: 'G', runs }))
  ];

  const R_PATTERNS = L_RUNS.map((runs, digit) => ({ digit, runs }));

  const FIRST_DIGIT_BY_PARITY = {
    LLLLLL: '0',
    LLGLGG: '1',
    LLGGLG: '2',
    LLGGGL: '3',
    LGLLGG: '4',
    LGGLLG: '5',
    LGGGLL: '6',
    LGLGLG: '7',
    LGLGGL: '8',
    LGGLGL: '9'
  };

  const SCAN_BAND_RATIOS = [0.5, 0.4, 0.6, 0.3, 0.7];
  const BARCODE_DETECTOR_FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];

  function hasValidGtinChecksum(code) {
    let sum = 0;
    const dataLen = code.length - 1;
    for (let i = 0; i < dataLen; i += 1) {
      const digit = code.charCodeAt(dataLen - 1 - i) - 48;
      sum += i % 2 === 0 ? digit * 3 : digit;
    }
    const check = (10 - (sum % 10)) % 10;
    return check === code.charCodeAt(dataLen) - 48;
  }

  /** Validate a 13-digit EAN-13 barcode using standard odd*1 + even*3 checksum. */
  function isValidEan13(code) {
    return typeof code === 'string' && /^\d{13}$/.test(code) && hasValidGtinChecksum(code);
  }

  /** Validate a 12-digit UPC-A barcode (equivalent to '0' + code in EAN-13). */
  function isValidUpcA(code) {
    return typeof code === 'string' && /^\d{12}$/.test(code) && isValidEan13(`0${code}`);
  }

  /** Validate an 8-digit EAN-8 barcode. */
  function isValidEan8(code) {
    return typeof code === 'string' && /^\d{8}$/.test(code) && hasValidGtinChecksum(code);
  }

  /** Validate an 8-digit UPC-E barcode by expanding it to UPC-A and verifying checksum. */
  function isValidUpcE(code) {
    if (typeof code !== 'string' || !/^[01]\d{7}$/.test(code)) return false;
    const ns = code[0];
    const d1 = code[1];
    const d2 = code[2];
    const d3 = code[3];
    const d4 = code[4];
    const d5 = code[5];
    const d6 = code[6];
    const chk = code[7];
    let upcA = '';
    if (d6 === '0' || d6 === '1' || d6 === '2') {
      upcA = `${ns}${d1}${d2}${d6}0000${d3}${d4}${d5}${chk}`;
    } else if (d6 === '3') {
      upcA = `${ns}${d1}${d2}${d3}00000${d4}${d5}${chk}`;
    } else if (d6 === '4') {
      upcA = `${ns}${d1}${d2}${d3}${d4}00000${d5}${chk}`;
    } else {
      upcA = `${ns}${d1}${d2}${d3}${d4}${d5}0000${d6}${chk}`;
    }
    return isValidUpcA(upcA);
  }

  function isValidSupportedBarcode(code) {
    return isValidEan13(code) || isValidUpcA(code) || isValidEan8(code) || isValidUpcE(code);
  }

  function matchDigitPattern(r0, r1, r2, r3, patterns) {
    const digitWidth = r0 + r1 + r2 + r3;
    if (digitWidth <= 0) return null;
    const scale = 7 / digitWidth;
    const n0 = r0 * scale;
    const n1 = r1 * scale;
    const n2 = r2 * scale;
    const n3 = r3 * scale;

    let best = null;
    let bestErr = Infinity;
    for (let i = 0; i < patterns.length; i += 1) {
      const p = patterns[i];
      const [p0, p1, p2, p3] = p.runs;
      const e0 = Math.abs(n0 - p0);
      const e1 = Math.abs(n1 - p1);
      const e2 = Math.abs(n2 - p2);
      const e3 = Math.abs(n3 - p3);
      if (e0 > 0.85 || e1 > 0.85 || e2 > 0.85 || e3 > 0.85) continue;
      const totalErr = e0 + e1 + e2 + e3;
      if (totalErr < bestErr) {
        bestErr = totalErr;
        best = p;
      }
    }
    return bestErr <= 1.8 ? best : null;
  }

  function guardRangeValid(runs, startIdx, count, moduleWidth) {
    for (let k = 0; k < count; k += 1) {
      const runLen = runs[startIdx + k].length;
      if (runLen < moduleWidth * 0.35 || runLen > moduleWidth * 2.2) return false;
    }
    return true;
  }

  function decodeDigitGroup(runs, startIdx, moduleWidth, patterns) {
    let digits = '';
    let parities = '';
    for (let d = 0; d < 6; d += 1) {
      const base = startIdx + d * 4;
      const r0 = runs[base].length;
      const r1 = runs[base + 1].length;
      const r2 = runs[base + 2].length;
      const r3 = runs[base + 3].length;
      const digitWidth = r0 + r1 + r2 + r3;
      if (digitWidth < moduleWidth * 4.5 || digitWidth > moduleWidth * 9.5) return null;
      const matched = matchDigitPattern(r0, r1, r2, r3, patterns);
      if (!matched) return null;
      digits += String(matched.digit);
      if (matched.parity) parities += matched.parity;
    }
    return { digits, parities };
  }

  function decodeRunsForward(runs) {
    const count = runs.length;
    if (count < 59) return null;

    for (let i = 0; i <= count - 59; i += 1) {
      if (runs[i].bit !== 1) continue;

      const lgMin = Math.min(runs[i].length, runs[i + 1].length, runs[i + 2].length);
      const lgMax = Math.max(runs[i].length, runs[i + 1].length, runs[i + 2].length);
      if (lgMax > lgMin * 2.5) continue;

      let totalWidth = 0;
      for (let k = 0; k < 59; k += 1) totalWidth += runs[i + k].length;
      const moduleWidth = totalWidth / 95;
      if (moduleWidth < 0.9) continue;

      if (
        !guardRangeValid(runs, i, 3, moduleWidth) ||
        !guardRangeValid(runs, i + 27, 5, moduleWidth) ||
        !guardRangeValid(runs, i + 56, 3, moduleWidth)
      ) continue;

      const left = decodeDigitGroup(runs, i + 3, moduleWidth, LG_PATTERNS);
      if (!left) continue;
      const firstDigit = FIRST_DIGIT_BY_PARITY[left.parities];
      if (!firstDigit) continue;

      const right = decodeDigitGroup(runs, i + 32, moduleWidth, R_PATTERNS);
      if (!right) continue;

      const code = `${firstDigit}${left.digits}${right.digits}`;
      if (isValidEan13(code)) return code;
    }
    return null;
  }

  function buildRuns(bits) {
    const runs = [];
    if (!bits.length) return runs;
    let currentBit = bits[0];
    let currentLen = 1;
    for (let i = 1; i < bits.length; i += 1) {
      if (bits[i] === currentBit) {
        currentLen += 1;
      } else {
        runs.push({ bit: currentBit, length: currentLen });
        currentBit = bits[i];
        currentLen = 1;
      }
    }
    runs.push({ bit: currentBit, length: currentLen });
    return runs;
  }

  function tryDecodeBits(bits) {
    const runs = buildRuns(bits);
    const forward = decodeRunsForward(runs);
    if (forward) return forward;
    return decodeRunsForward(runs.slice().reverse());
  }

  /** Decode an EAN-13 (or 0-prefixed UPC-A) barcode from an 8-bit grayscale scanline. */
  function decodeEan13FromGrayscaleRow(row, width) {
    if (!row || typeof row.length !== 'number') return null;
    const len = typeof width === 'number' && Number.isFinite(width)
      ? Math.min(row.length, Math.max(0, Math.floor(width)))
      : row.length;
    if (len < 95) return null;

    const values = new Float64Array(len);
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < len; i += 1) {
      const raw = row[i];
      const v = typeof raw === 'number' && Number.isFinite(raw) ? raw : 255;
      values[i] = v;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    if (max - min < 15) return null;

    // Pass 1: Global midpoint threshold for clean or high-contrast scanlines.
    const globalThreshold = (min + max) * 0.5;
    const bits = new Uint8Array(len);
    for (let i = 0; i < len; i += 1) {
      bits[i] = values[i] <= globalThreshold ? 1 : 0;
    }
    const globalResult = tryDecodeBits(bits);
    if (globalResult) return globalResult;

    // Pass 2: Local adaptive threshold via prefix sums for uneven illumination.
    const prefix = new Float64Array(len + 1);
    for (let i = 0; i < len; i += 1) {
      prefix[i + 1] = prefix[i] + values[i];
    }
    const halfWin = Math.max(12, Math.floor(len / 10));
    for (let i = 0; i < len; i += 1) {
      const lo = i - halfWin > 0 ? i - halfWin : 0;
      const hi = i + halfWin < len - 1 ? i + halfWin : len - 1;
      const localMean = (prefix[hi + 1] - prefix[lo]) / (hi - lo + 1);
      bits[i] = values[i] < localMean - 4 ? 1 : 0;
    }
    return tryDecodeBits(bits);
  }

  /** Detect a barcode from a canvas using native BarcodeDetector first, then grayscale scanlines. */
  async function detectBarcodeFromCanvas(canvas, nativeDetector) {
    if (!canvas || !canvas.width || !canvas.height) return null;

    if (nativeDetector && typeof nativeDetector.detect === 'function') {
      try {
        const detections = await nativeDetector.detect(canvas);
        if (Array.isArray(detections)) {
          for (let i = 0; i < detections.length; i += 1) {
            const raw = detections[i] && typeof detections[i].rawValue === 'string'
              ? detections[i].rawValue.trim()
              : '';
            if (isValidSupportedBarcode(raw)) return raw;
          }
        }
      } catch (_) {
        // Fall through to pure-JS grayscale scanline fallback.
      }
    }

    if (typeof canvas.getContext !== 'function') return null;
    const ctx = canvas.getContext('2d');
    if (!ctx || typeof ctx.getImageData !== 'function') return null;

    let imageData;
    try {
      imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    } catch (_) {
      return null;
    }
    if (!imageData || !imageData.data || !imageData.width || !imageData.height) return null;

    const width = imageData.width;
    const height = imageData.height;
    const rgba = imageData.data;
    const rowGray = new Uint8Array(width);

    for (let b = 0; b < SCAN_BAND_RATIOS.length; b += 1) {
      const y = Math.max(0, Math.min(height - 1, Math.floor(height * SCAN_BAND_RATIOS[b])));
      const rowOffset = y * width * 4;
      for (let x = 0; x < width; x += 1) {
        const idx = rowOffset + x * 4;
        rowGray[x] = Math.round(0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2]);
      }
      const decoded = decodeEan13FromGrayscaleRow(rowGray, width);
      if (decoded) return decoded;
    }

    return null;
  }

  /** Safely instantiate browser BarcodeDetector when supported, returning null otherwise. */
  function createBarcodeDetectorIfSupported() {
    if (typeof BarcodeDetector !== 'function') return null;
    try {
      return new BarcodeDetector({ formats: BARCODE_DETECTOR_FORMATS.slice() });
    } catch (_) {
      return null;
    }
  }

  return {
    isValidEan13,
    isValidUpcA,
    decodeEan13FromGrayscaleRow,
    detectBarcodeFromCanvas,
    createBarcodeDetectorIfSupported
  };
});
