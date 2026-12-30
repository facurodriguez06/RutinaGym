const fs = require('fs');
const path = require('path');

const filesToCopy = [
  'index.html',
  'privacy.html',
  'script.js',
  'auth-core.js',
  'admin-core.js',
  'duo-core.js',
  'catalog-core.js',
  'routine-builder.js',
  'progression-core.js',
  'ai-routine-core.js',
  'nutrition-core.js',
  'barcode-scanner.js',
  'styles.css',
  'manifest.json',
  'favicon.svg',
  'sw.js',
  'recovery_script.js',
  'tailwind.min.js',
  'lucide.min.js'
];

const PRIVATE_SECRET_ENV_KEYS = [
  ['SUPABASE', 'SERVICE', 'ROLE', 'KEY'].join('_'),
  ['GEMINI', 'API', 'KEY'].join('_'),
  ['OPENROUTER', 'API', 'KEY'].join('_'),
];
const SERVICE_ROLE_CLAIM_RE = new RegExp(`"role"\\s*:\\s*"service${'_'}role"`);

function assertNoPrivateSecrets(content, env = process.env) {
  for (const keyName of PRIVATE_SECRET_ENV_KEYS) {
    if (content.includes(keyName)) {
      throw new Error(`Refusing to write www/config.js: forbidden identifier ${keyName} detected.`);
    }
    const secretVal = String(env[keyName] || '').trim();
    if (secretVal && content.includes(secretVal)) {
      throw new Error(`Refusing to write www/config.js: private secret value from ${keyName} detected.`);
    }
  }
  if (SERVICE_ROLE_CLAIM_RE.test(content)) {
    throw new Error('Refusing to write www/config.js: forbidden server role claim detected.');
  }
  const jwtMatches = content.match(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g) || [];
  for (const jwt of jwtMatches) {
    const payloadSegment = jwt.split('.')[1] || '';
    let decoded = '';
    try {
      decoded = Buffer.from(payloadSegment, 'base64url').toString('utf8');
    } catch (_) {
      decoded = '';
    }
    if (decoded && SERVICE_ROLE_CLAIM_RE.test(decoded)) {
      throw new Error('Refusing to write www/config.js: embedded server role JWT detected.');
    }
  }
}

function generateConfigContent(env = process.env) {
  const cloudApiUrl = String(env.CLOUD_API_URL || env.VITE_CLOUD_API_URL || '').trim().replace(/\/+$/, '');
  const supabaseUrl = String(env.SUPABASE_URL || 'https://gyocrhodtttlmgkszpeh.supabase.co').trim();
  const supabaseAnonKey = String(env.SUPABASE_ANON_KEY || '').trim();
  const authRequiredRaw = String(env.AUTH_REQUIRED || '').trim().toLowerCase();

  let configContent = `window.__SUPABASE_URL__ = ${JSON.stringify(supabaseUrl)};\nwindow.__SUPABASE_ANON_KEY__ = ${JSON.stringify(supabaseAnonKey)};\n`;
  if (cloudApiUrl) {
    configContent += `window.__CLOUD_API_URL__ = ${JSON.stringify(cloudApiUrl)};\n`;
  }
  if (authRequiredRaw === 'true' || authRequiredRaw === 'false') {
    configContent += `window.__AUTH_REQUIRED__ = ${authRequiredRaw === 'true'};\n`;
  }

  assertNoPrivateSecrets(configContent, env);
  return configContent;
}

function buildWebAssets({ rootDir = __dirname, env = process.env, logger = console } = {}) {
  const destDir = path.join(rootDir, 'www');
  logger.log('Building web assets for Capacitor...');

  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  // Ensure capacitor.js is copied from node_modules for vanilla JS usage without a bundler
  const capSrc = path.join(rootDir, 'node_modules', '@capacitor', 'core', 'dist', 'capacitor.js');
  const capDest = path.join(destDir, 'capacitor.js');
  if (fs.existsSync(capSrc)) {
    fs.copyFileSync(capSrc, capDest);
    logger.log('[OK] Copied: capacitor core -> www/capacitor.js');
  } else {
    logger.warn('[WARN] capacitor.js not found in node_modules!');
  }

  filesToCopy.forEach(file => {
    const src = path.join(rootDir, file);
    const dest = path.join(destDir, file);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
      logger.log(`[OK] Copied: ${file} -> www/${file}`);
    } else {
      logger.warn(`[WARN] File not found: ${file}`);
    }
  });

  const assetsSrc = path.join(rootDir, 'assets');
  const assetsDest = path.join(destDir, 'assets');
  if (fs.existsSync(assetsSrc)) {
    fs.cpSync(assetsSrc, assetsDest, { recursive: true });
    logger.log('[OK] Copied assets folder -> www/assets');
  }

  const configContent = generateConfigContent(env);
  if (/window\.__CLOUD_API_URL__\s*=/.test(configContent)) {
    logger.log('[OK] www/config.js generated with mobile CLOUD_API_URL');
  } else {
    logger.log('[OK] www/config.js generated in same-origin web mode');
  }

  // Write ONLY www/config.js — never overwrite tracked root config.js
  fs.writeFileSync(path.join(destDir, 'config.js'), configContent);
  logger.log('Build completed successfully!');
}

if (require.main === module) {
  buildWebAssets();
}

module.exports = {
  filesToCopy,
  PRIVATE_SECRET_ENV_KEYS,
  assertNoPrivateSecrets,
  generateConfigContent,
  buildWebAssets,
};
