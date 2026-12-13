'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const BarcodeScannerCore = require('../barcode-scanner.js');

const L_BITS = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const G_BITS = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const R_BITS = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
const PARITY_MAP = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

function encodeEan13Bits(code) {
  if (!/^\d{13}$/.test(code)) throw new Error(`Invalid test code: ${code}`);
  const first = Number(code[0]);
  const parity = PARITY_MAP[first];
  let bits = '101';
  for (let i = 0; i < 6; i += 1) {
    const d = Number(code[i + 1]);
    bits += parity[i] === 'L' ? L_BITS[d] : G_BITS[d];
  }
  bits += '01010';
  for (let i = 7; i < 13; i += 1) {
    bits += R_BITS[Number(code[i])];
  }
  bits += '101';
  return bits;
}

function renderBarcodeRow(code, options = {}) {
  const {
    moduleWidth = 3,
    quietModules = 10,
    dark = 15,
    light = 240,
    asArray = false,
    reversed = false,
    bitsOverride = null
  } = options;
  const bits = bitsOverride || encodeEan13Bits(code);
  const fullBits = `${'0'.repeat(quietModules)}${bits}${'0'.repeat(quietModules)}`;
  const totalPixels = Math.round(fullBits.length * moduleWidth);
  const row = asArray ? new Array(totalPixels) : new Uint8Array(totalPixels);
  for (let x = 0; x < totalPixels; x += 1) {
    const modIndex = Math.min(fullBits.length - 1, Math.floor(x / moduleWidth));
    const isDark = fullBits[modIndex] === '1';
    row[x] = isDark ? dark : light;
  }
  if (reversed) {
    return asArray ? row.slice().reverse() : new Uint8Array(Array.from(row).reverse());
  }
  return row;
}

function createMockCanvas(width, height, bandFillFn) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a = 255] = bandFillFn(x, y, width, height);
      const idx = (y * width + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = a;
    }
  }
  return {
    width,
    height,
    getContext(kind) {
      if (kind !== '2d') return null;
      return {
        getImageData(sx, sy, sw, sh) {
          assert.equal(sx, 0);
          assert.equal(sy, 0);
          assert.equal(sw, width);
          assert.equal(sh, height);
          return { width, height, data };
        }
      };
    }
  };
}

test('isValidEan13 validates 13-digit EAN-13 checksums and rejects invalid inputs', () => {
  assert.equal(BarcodeScannerCore.isValidEan13('7790895000997'), true);
  assert.equal(BarcodeScannerCore.isValidEan13('5901234123457'), true);
  assert.equal(BarcodeScannerCore.isValidEan13('4006381333931'), true);
  assert.equal(BarcodeScannerCore.isValidEan13('0012345678905'), true);
  assert.equal(BarcodeScannerCore.isValidEan13('0000000000000'), true);

  assert.equal(BarcodeScannerCore.isValidEan13('7790895000998'), false);
  assert.equal(BarcodeScannerCore.isValidEan13('5901234123450'), false);
  assert.equal(BarcodeScannerCore.isValidEan13('012345678905'), false);
  assert.equal(BarcodeScannerCore.isValidEan13('77908950009971'), false);
  assert.equal(BarcodeScannerCore.isValidEan13('779089500099a'), false);
  assert.equal(BarcodeScannerCore.isValidEan13(''), false);
  assert.equal(BarcodeScannerCore.isValidEan13(null), false);
  assert.equal(BarcodeScannerCore.isValidEan13(undefined), false);
  assert.equal(BarcodeScannerCore.isValidEan13(7790895000997), false);
});

test('isValidUpcA validates 12-digit UPC-A checksums equivalent to 0 + code in EAN-13', () => {
  assert.equal(BarcodeScannerCore.isValidUpcA('012345678905'), true);
  assert.equal(BarcodeScannerCore.isValidUpcA('036000291452'), true);
  assert.equal(BarcodeScannerCore.isValidUpcA('042100005264'), true);

  assert.equal(BarcodeScannerCore.isValidUpcA('012345678906'), false);
  assert.equal(BarcodeScannerCore.isValidUpcA('036000291453'), false);
  assert.equal(BarcodeScannerCore.isValidUpcA('7790895000997'), false);
  assert.equal(BarcodeScannerCore.isValidUpcA('01234567890'), false);
  assert.equal(BarcodeScannerCore.isValidUpcA('01234567890a'), false);
  assert.equal(BarcodeScannerCore.isValidUpcA(null), false);
});

test('decodeEan13FromGrayscaleRow decodes synthetic Uint8Array and Array rows across module widths and L/G parities', () => {
  const codes = [
    '0012345678905', // parity 0 (UPC-A normalized as 13-digit EAN-13)
    '4006381333931', // parity 4
    '5901234123457', // parity 5
    '7790895000997', // parity 7
    '9780201379624'  // parity 9
  ];

  for (const code of codes) {
    const row1 = renderBarcodeRow(code, { moduleWidth: 1, quietModules: 8, dark: 0, light: 255 });
    assert.equal(BarcodeScannerCore.decodeEan13FromGrayscaleRow(row1, row1.length), code);

    const row3 = renderBarcodeRow(code, { moduleWidth: 3, quietModules: 10, dark: 35, light: 215, asArray: true });
    assert.equal(BarcodeScannerCore.decodeEan13FromGrayscaleRow(row3, row3.length), code);
  }

  const fractionalRow = renderBarcodeRow('7790895000997', { moduleWidth: 2.5, quietModules: 9, dark: 25, light: 230 });
  assert.equal(BarcodeScannerCore.decodeEan13FromGrayscaleRow(fractionalRow, fractionalRow.length), '7790895000997');
});

test('decodeEan13FromGrayscaleRow decodes reversed/upside-down scanlines and uneven lighting', () => {
  const reversedRow = renderBarcodeRow('7790895000997', { moduleWidth: 3, quietModules: 10, dark: 20, light: 235, reversed: true });
  assert.equal(BarcodeScannerCore.decodeEan13FromGrayscaleRow(reversedRow, reversedRow.length), '7790895000997');

  const shadedRow = renderBarcodeRow('5901234123457', { moduleWidth: 3, quietModules: 12, dark: 20, light: 220 });
  for (let x = 0; x < shadedRow.length; x += 1) {
    const offset = Math.round((x / shadedRow.length) * 60) - 20;
    shadedRow[x] = Math.max(0, Math.min(255, shadedRow[x] + offset));
  }
  assert.equal(BarcodeScannerCore.decodeEan13FromGrayscaleRow(shadedRow, shadedRow.length), '5901234123457');
});

test('decodeEan13FromGrayscaleRow rejects invalid checksums, uniform rows, noise, and short widths', () => {
  const validBits = encodeEan13Bits('7790895000997');
  // Replace last digit (7 -> R_BITS[7]) with R_BITS[8] to break checksum while keeping valid guards & R-pattern
  const badBits = validBits.slice(0, validBits.length - 10) + R_BITS[8] + '101';
  const badChecksumRow = renderBarcodeRow('7790895000997', { moduleWidth: 3, bitsOverride: badBits });
  assert.equal(BarcodeScannerCore.decodeEan13FromGrayscaleRow(badChecksumRow, badChecksumRow.length), null);

  assert.equal(BarcodeScannerCore.decodeEan13FromGrayscaleRow(new Uint8Array(300).fill(240), 300), null);
  assert.equal(BarcodeScannerCore.decodeEan13FromGrayscaleRow(new Uint8Array(80).fill(0), 80), null);
  assert.equal(BarcodeScannerCore.decodeEan13FromGrayscaleRow(null, 100), null);

  const shortWidthRow = renderBarcodeRow('7790895000997', { moduleWidth: 3, quietModules: 10 });
  assert.equal(BarcodeScannerCore.decodeEan13FromGrayscaleRow(shortWidthRow, 90), null);
});

test('detectBarcodeFromCanvas prefers nativeDetector when it returns a valid EAN/UPC rawValue', async () => {
  let getContextCalled = false;
  const canvas = {
    width: 320,
    height: 120,
    getContext() {
      getContextCalled = true;
      return null;
    }
  };

  const nativeDetector = {
    async detect(target) {
      assert.equal(target, canvas);
      return [
        { rawValue: 'not-a-barcode' },
        { rawValue: '7790895000998' }, // bad checksum
        { rawValue: '7790895000997' }  // valid EAN-13
      ];
    }
  };
  assert.equal(await BarcodeScannerCore.detectBarcodeFromCanvas(canvas, nativeDetector), '7790895000997');
  assert.equal(getContextCalled, false);

  assert.equal(
    await BarcodeScannerCore.detectBarcodeFromCanvas(canvas, { async detect() { return [{ rawValue: '012345678905' }]; } }),
    '012345678905'
  );
  assert.equal(
    await BarcodeScannerCore.detectBarcodeFromCanvas(canvas, { async detect() { return [{ rawValue: '96385074' }]; } }),
    '96385074'
  );
  assert.equal(
    await BarcodeScannerCore.detectBarcodeFromCanvas(canvas, { async detect() { return [{ rawValue: '01234558' }]; } }),
    '01234558'
  );
});

test('detectBarcodeFromCanvas falls back to RGBA luminance horizontal band scanning', async () => {
  const row = renderBarcodeRow('7790895000997', { moduleWidth: 2, quietModules: 10, dark: 10, light: 245 });
  const width = row.length;
  const height = 100;
  // Place the barcode only around 60% height (rows 55..65) with tinted color bars to verify luminance conversion
  const canvas = createMockCanvas(width, height, (x, y) => {
    if (y >= 55 && y <= 65) {
      const lum = row[x];
      return lum < 128 ? [20, 15, 30, 255] : [250, 240, 230, 255];
    }
    return [240, 240, 240, 255];
  });

  const failingNative = {
    async detect() {
      throw new Error('BarcodeDetector failed');
    }
  };

  assert.equal(await BarcodeScannerCore.detectBarcodeFromCanvas(canvas, failingNative), '7790895000997');
  assert.equal(await BarcodeScannerCore.detectBarcodeFromCanvas(canvas, null), '7790895000997');

  const blankCanvas = createMockCanvas(240, 80, () => [255, 255, 255, 255]);
  assert.equal(await BarcodeScannerCore.detectBarcodeFromCanvas(blankCanvas, null), null);
  assert.equal(await BarcodeScannerCore.detectBarcodeFromCanvas(null, null), null);
});

test('createBarcodeDetectorIfSupported handles availability and constructor errors safely', () => {
  const original = global.BarcodeDetector;
  try {
    delete global.BarcodeDetector;
    assert.equal(BarcodeScannerCore.createBarcodeDetectorIfSupported(), null);

    global.BarcodeDetector = function ThrowingDetector() {
      throw new Error('Unsupported formats');
    };
    assert.equal(BarcodeScannerCore.createBarcodeDetectorIfSupported(), null);

    let capturedOptions = null;
    global.BarcodeDetector = function MockDetector(options) {
      capturedOptions = options;
      this.detect = async () => [];
    };
    const detector = BarcodeScannerCore.createBarcodeDetectorIfSupported();
    assert.ok(detector);
    assert.deepEqual(capturedOptions, { formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
  } finally {
    if (original === undefined) delete global.BarcodeDetector;
    else global.BarcodeDetector = original;
  }
});

test('publishes the same API on the browser global window.BarcodeScannerCore', () => {
  const source = fs.readFileSync(require.resolve('../barcode-scanner.js'), 'utf8');
  const context = { window: {} };
  vm.runInNewContext(source, context);
  assert.equal(typeof context.window.BarcodeScannerCore.isValidEan13, 'function');
  assert.equal(typeof context.window.BarcodeScannerCore.isValidUpcA, 'function');
  assert.equal(typeof context.window.BarcodeScannerCore.decodeEan13FromGrayscaleRow, 'function');
  assert.equal(typeof context.window.BarcodeScannerCore.detectBarcodeFromCanvas, 'function');
  assert.equal(typeof context.window.BarcodeScannerCore.createBarcodeDetectorIfSupported, 'function');
});
