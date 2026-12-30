const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim().replace(/^['\"]|['\"]$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvFile(path.join(__dirname, ".env"));

const { resolveCorsHeaders } = require("./api/_auth");
const apiStateHandler = require("./api/state");
const apiCustomExercisesHandler = require("./api/exercises/custom");
const apiCustomExerciseItemHandler = require("./api/exercises/custom/[id]");
const { CUSTOM_EXERCISES_PATH } = require("./api/exercises/_custom");
const apiGenerateRoutineHandler = require("./api/routines/generate");
const { GENERATE_ROUTINE_PATH } = require("./api/routines/_ai");
const apiAdminInvitesHandler = require("./api/admin/invite-codes");
const apiAdminInviteItemHandler = require("./api/admin/invite-codes/[code]");
const apiAdminUsersHandler = require("./api/admin/users");
const apiAdminUserItemHandler = require("./api/admin/users/[id]");
const { ADMIN_INVITES_PATH, ADMIN_USERS_PATH } = require("./api/admin/_admin");
const apiAnalyzeFoodHandler = require("./api/analyze-food");
const apiBarcodeFoodHandler = require("./api/barcode-food");
const apiAuthRegisterInviteHandler = require("./api/auth/register-invite");
const apiAuthAccountHandler = require("./api/auth/account");
const apiDuoStatusHandler = require("./api/duo/status");
const apiDuoOnboardingHandler = require("./api/duo/onboarding");
const apiDuoInviteHandler = require("./api/duo/invite");
const apiDuoJoinHandler = require("./api/duo/join");
const apiDuoUnlinkHandler = require("./api/duo/unlink");

const rootDir = __dirname;
const startPort = Number(process.env.PORT) || 3000;

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

let activePort = startPort;

function openBrowser(url) {
  if (process.platform === "win32") {
    spawn("cmd", ["/c", "start", "", url], { stdio: "ignore", detached: true });
    return;
  }
  if (process.platform === "darwin") {
    spawn("open", [url], { stdio: "ignore", detached: true });
    return;
  }
  spawn("xdg-open", [url], { stdio: "ignore", detached: true });
}

function send(res, status, body, headers = {}, req = null) {
  res.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    ...resolveCorsHeaders(req, "GET, POST, OPTIONS"),
    ...headers,
  });
  res.end(body);
}

function injectConfig(html) {
  return html.replace(
    "</head>",
    `<script>window.__CLOUD_PORT__ = ${JSON.stringify(String(activePort))};</script></head>`,
  );
}

const BLOCKED_STATIC_PREFIXES = new Set([
  "api",
  "supabase",
  "tests",
  "functions",
  "docs",
  "openspec",
]);

const BLOCKED_STATIC_FILES = new Set([
  "server.js",
  "build.js",
  "package.json",
  "package-lock.json",
  "vercel.json",
]);

function isBlockedStaticPath(pathname, filePath) {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.some((seg) => seg.startsWith("."))) return true;
  if (path.basename(filePath).startsWith(".")) return true;
  const relPath = path.relative(rootDir, filePath).replace(/\\/g, "/");
  if (!relPath || relPath.startsWith("..") || path.isAbsolute(relPath)) return true;
  if (BLOCKED_STATIC_PREFIXES.has(segments[0]) || BLOCKED_STATIC_FILES.has(relPath)) return true;
  return false;
}

function createRequestHandler() {
  return (req, res) => {
    let url;
    try {
      url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    } catch (_) {
      return send(res, 400, "Bad Request", {}, req);
    }

    if (url.pathname === "/api/analyze-food") {
      return apiAnalyzeFoodHandler(req, res);
    }

    if (url.pathname === "/api/barcode-food") {
      return apiBarcodeFoodHandler(req, res);
    }

    if (url.pathname === "/api/auth/register-invite") {
      return apiAuthRegisterInviteHandler(req, res);
    }

    if (url.pathname === "/api/auth/account") {
      return apiAuthAccountHandler(req, res);
    }

    if (url.pathname === "/api/duo/status") {
      return apiDuoStatusHandler(req, res);
    }

    if (url.pathname === "/api/duo/onboarding") {
      return apiDuoOnboardingHandler(req, res);
    }

    if (url.pathname === "/api/duo/invite") {
      return apiDuoInviteHandler(req, res);
    }

    if (url.pathname === "/api/duo/join") {
      return apiDuoJoinHandler(req, res);
    }

    if (url.pathname === "/api/duo/unlink") {
      return apiDuoUnlinkHandler(req, res);
    }

    if (url.pathname === GENERATE_ROUTINE_PATH) {
      return apiGenerateRoutineHandler(req, res);
    }

    if (url.pathname === ADMIN_INVITES_PATH || url.pathname === `${ADMIN_INVITES_PATH}/`) {
      return apiAdminInvitesHandler(req, res);
    }

    if (url.pathname.startsWith(`${ADMIN_INVITES_PATH}/`) &&
        /^\/[^/]+\/?$/.test(url.pathname.slice(ADMIN_INVITES_PATH.length))) {
      return apiAdminInviteItemHandler(req, res);
    }

    if (url.pathname === ADMIN_USERS_PATH || url.pathname === `${ADMIN_USERS_PATH}/`) {
      return apiAdminUsersHandler(req, res);
    }

    if (url.pathname.startsWith(`${ADMIN_USERS_PATH}/`) &&
        /^\/[^/]+\/?$/.test(url.pathname.slice(ADMIN_USERS_PATH.length))) {
      return apiAdminUserItemHandler(req, res);
    }

    if (url.pathname === CUSTOM_EXERCISES_PATH || url.pathname === `${CUSTOM_EXERCISES_PATH}/`) {
      return apiCustomExercisesHandler(req, res);
    }

    if (url.pathname.startsWith(`${CUSTOM_EXERCISES_PATH}/`) &&
        /^\/[^/]+\/?$/.test(url.pathname.slice(CUSTOM_EXERCISES_PATH.length))) {
      return apiCustomExerciseItemHandler(req, res);
    }

    if (url.pathname === "/api/state") {
      return apiStateHandler(req, res);
    }

    if (req.method === "OPTIONS") {
      return send(res, 204, "", {}, req);
    }

    let decodedPath;
    try {
      decodedPath = decodeURIComponent(url.pathname);
    } catch (_) {
      return send(res, 404, "Not found", {}, req);
    }

    const target = decodedPath === "/" ? "/index.html" : path.posix.normalize(decodedPath);
    const filePath = path.resolve(rootDir, "." + (target.startsWith("/") ? target : `/${target}`));
    if (isBlockedStaticPath(target, filePath)) {
      return send(res, 404, "Not found", {}, req);
    }

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      return send(res, 404, "Not found", {}, req);
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = contentTypes[ext] || "application/octet-stream";

    if (ext === ".html") {
      const html = fs.readFileSync(filePath, "utf8");
      res.writeHead(200, { "Content-Type": contentType });
      return res.end(injectConfig(html));
    }

    res.writeHead(200, { "Content-Type": contentType });
    fs.createReadStream(filePath).pipe(res);
  };
}

const server = http.createServer(createRequestHandler());

function listen(port) {
  activePort = port;
  server.once("error", (error) => {
    if (error.code === "EADDRINUSE" && port < startPort + 20) {
      console.log(`Port ${port} busy, trying ${port + 1}...`);
      listen(port + 1);
      return;
    }
    console.error(error);
    process.exit(1);
  });

  server.listen(port, () => {
    const url = `http://localhost:${port}`;
    console.log(`Local server running at ${url}`);
    openBrowser(url);
  });
}

if (require.main === module) {
  listen(startPort);
}

module.exports = { createRequestHandler, isBlockedStaticPath };
