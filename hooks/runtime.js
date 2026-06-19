const fs = require('fs');
const path = require('path');
const os = require('os');
const { getClaudeDir } = require('./config');

const isCopilot = Boolean(process.env.COPILOT_PLUGIN_DATA);
const isCodex = !isCopilot && Boolean(process.env.PLUGIN_DATA);

let stateDir = getClaudeDir();
if (isCodex) stateDir = process.env.PLUGIN_DATA;
if (isCopilot) stateDir = process.env.COPILOT_PLUGIN_DATA;

const PONYTAIL_FLAG = path.join(stateDir, '.ponytail-active');
const CAVEMAN_FLAG = path.join(stateDir, '.caveman-active');
const MAX_FLAG_BYTES = 64;

function safeWriteFlag(flagPath, content) {
  try {
    const flagDir = path.dirname(flagPath);
    fs.mkdirSync(flagDir, { recursive: true });

    let realFlagDir = flagDir;
    try {
      const lstat = fs.lstatSync(flagDir);
      if (lstat.isSymbolicLink()) {
        realFlagDir = fs.realpathSync(flagDir);
        const realStat = fs.statSync(realFlagDir);
        if (!realStat.isDirectory()) return;
        if (typeof process.getuid === 'function') {
          if (realStat.uid !== process.getuid()) return;
        } else {
          const home = os.homedir();
          const normReal = path.resolve(realFlagDir).toLowerCase();
          const normHome = path.resolve(home).toLowerCase();
          if (!normReal.startsWith(normHome + path.sep) && normReal !== normHome) return;
        }
      }
    } catch (e) { return; }

    const realFlagPath = path.join(realFlagDir, path.basename(flagPath));
    try {
      if (fs.lstatSync(realFlagPath).isSymbolicLink()) return;
    } catch (e) { if (e.code !== 'ENOENT') return; }

    const tempPath = path.join(realFlagDir, `.${path.basename(flagPath)}.${process.pid}.${Date.now()}`);
    const O_NOFOLLOW = typeof fs.constants.O_NOFOLLOW === 'number' ? fs.constants.O_NOFOLLOW : 0;
    const flags = fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | O_NOFOLLOW;
    let fd;
    try {
      fd = fs.openSync(tempPath, flags, 0o600);
      fs.writeSync(fd, String(content));
    } finally {
      if (fd !== undefined) fs.closeSync(fd);
    }
    fs.renameSync(tempPath, realFlagPath);
  } catch (e) {}
}

function readFlag(flagPath, validModes) {
  try {
    const st = fs.lstatSync(flagPath);
    if (st.isSymbolicLink() || !st.isFile() || st.size > MAX_FLAG_BYTES) return null;

    const O_NOFOLLOW = typeof fs.constants.O_NOFOLLOW === 'number' ? fs.constants.O_NOFOLLOW : 0;
    const flags = fs.constants.O_RDONLY | O_NOFOLLOW;
    let fd, out;
    try {
      fd = fs.openSync(flagPath, flags);
      const buf = Buffer.alloc(MAX_FLAG_BYTES);
      const n = fs.readSync(fd, buf, 0, MAX_FLAG_BYTES, 0);
      out = buf.slice(0, n).toString('utf8').trim().toLowerCase();
    } finally {
      if (fd !== undefined) fs.closeSync(fd);
    }
    return validModes.includes(out) ? out : null;
  } catch (e) { return null; }
}

function writeHookOutput(event, ponytailMode, cavemanMode, context = '') {
  const statusStr = `PONYTAIL:${ponytailMode.toUpperCase()}|CAVEMAN:${cavemanMode.toUpperCase()}`;
  if (isCopilot) {
    process.stdout.write(JSON.stringify(event === 'SessionStart' && context ? { additionalContext: context } : {}));
    return;
  }
  if (isCodex) {
    const output = { systemMessage: statusStr };
    if (context) {
      output.hookSpecificOutput = { hookEventName: event, additionalContext: context };
    }
    process.stdout.write(JSON.stringify(output));
    return;
  }
  process.stdout.write(context);
}

module.exports = { PONYTAIL_FLAG, CAVEMAN_FLAG, isCodex, safeWriteFlag, readFlag, writeHookOutput };
