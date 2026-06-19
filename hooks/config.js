const fs = require('fs');
const path = require('path');
const os = require('os');

const PONYTAIL_VALID_MODES = ['off', 'lite', 'full', 'ultra', 'review'];
const CAVEMAN_VALID_MODES = [
  'off', 'lite', 'full', 'ultra',
  'wenyan-lite', 'wenyan', 'wenyan-full', 'wenyan-ultra',
  'commit', 'review', 'compress'
];

function getClaudeDir() {
  return process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
}

function getConfigDir() {
  if (process.env.XDG_CONFIG_HOME) return path.join(process.env.XDG_CONFIG_HOME, 'ponytail-caveman');
  if (process.platform === 'win32') {
    return path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'ponytail-caveman');
  }
  return path.join(os.homedir(), '.config', 'ponytail-caveman');
}

function findRepoConfigPath(start) {
  try {
    let dir = path.resolve(start || process.cwd());
    const candidates = ['.ponytail-caveman/config.json', '.ponytail-caveman.json'];
    for (let i = 0; i < 64; i++) {
      for (const rel of candidates) {
        const p = path.join(dir, rel);
        try {
          const st = fs.lstatSync(p);
          if (!st.isSymbolicLink() && st.isFile()) return p;
        } catch (e) {}
      }
      const parent = path.dirname(dir);
      if (parent === dir) return null;
      dir = parent;
    }
  } catch (e) {}
  return null;
}

function getDefaultModes() {
  let userConfig = {};
  let repoConfig = {};
  try { userConfig = JSON.parse(fs.readFileSync(path.join(getConfigDir(), 'config.json'), 'utf8')); } catch (e) {}
  const repoPath = findRepoConfigPath(process.cwd());
  if (repoPath) {
    try { repoConfig = JSON.parse(fs.readFileSync(repoPath, 'utf8')); } catch (e) {}
  }
  
  let ponytail = process.env.PONYTAIL_DEFAULT_MODE || repoConfig.ponytailDefaultMode || userConfig.ponytailDefaultMode || 'full';
  if (!PONYTAIL_VALID_MODES.includes(ponytail.toLowerCase())) ponytail = 'full';

  let caveman = process.env.CAVEMAN_DEFAULT_MODE || repoConfig.cavemanDefaultMode || userConfig.cavemanDefaultMode || 'full';
  if (!CAVEMAN_VALID_MODES.includes(caveman.toLowerCase())) caveman = 'full';

  return { ponytail: ponytail.toLowerCase(), caveman: caveman.toLowerCase() };
}

module.exports = { getClaudeDir, getDefaultModes, PONYTAIL_VALID_MODES, CAVEMAN_VALID_MODES };
