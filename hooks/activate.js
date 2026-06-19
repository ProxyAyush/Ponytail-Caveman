#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { getDefaultModes, PONYTAIL_VALID_MODES, CAVEMAN_VALID_MODES, getClaudeDir } = require('./config');
const { PONYTAIL_FLAG, CAVEMAN_FLAG, isCodex, safeWriteFlag, writeHookOutput } = require('./runtime');

const modes = getDefaultModes();

if (modes.ponytail === 'off') {
  try { fs.unlinkSync(PONYTAIL_FLAG); } catch (e) {}
} else {
  safeWriteFlag(PONYTAIL_FLAG, modes.ponytail);
}

if (modes.caveman === 'off') {
  try { fs.unlinkSync(CAVEMAN_FLAG); } catch (e) {}
} else {
  safeWriteFlag(CAVEMAN_FLAG, modes.caveman);
}

let contextMessage = '';

function filterSkillBodyForMode(body, mode) {
  const withoutFrontmatter = String(body || '').replace(/^---[\s\S]*?---\s*/, '');
  return withoutFrontmatter
    .split(/\r?\n/)
    .filter((line) => {
      const tableLabel = line.match(/^\|\s*\*\*(.+?)\*\*\s*\|/);
      if (tableLabel && ['lite', 'full', 'ultra', 'wenyan', 'wenyan-lite', 'wenyan-full', 'wenyan-ultra'].includes(tableLabel[1].trim().toLowerCase())) {
        return tableLabel[1].trim().toLowerCase() === mode;
      }
      const exampleLabel = line.match(/^-\s*([^:]+):\s*/);
      if (exampleLabel && ['lite', 'full', 'ultra', 'wenyan', 'wenyan-lite', 'wenyan-full', 'wenyan-ultra'].includes(exampleLabel[1].trim().toLowerCase())) {
        return exampleLabel[1].trim().toLowerCase() === mode;
      }
      return true;
    })
    .join('\n');
}

if (modes.ponytail !== 'off') {
  try {
    const content = fs.readFileSync(path.join(__dirname, '..', 'skills', 'ponytail', 'SKILL.md'), 'utf8');
    contextMessage += `PONYTAIL MODE ACTIVE — level: ${modes.ponytail}\n\n` + filterSkillBodyForMode(content, modes.ponytail);
  } catch (e) {}
}

if (modes.caveman !== 'off') {
  if (contextMessage) contextMessage += '\n\n---\n\n';
  const canonicalCaveman = modes.caveman === 'wenyan' ? 'wenyan-full' : modes.caveman;
  try {
    const content = fs.readFileSync(path.join(__dirname, '..', 'skills', 'caveman', 'SKILL.md'), 'utf8');
    contextMessage += `CAVEMAN MODE ACTIVE — level: ${canonicalCaveman}\n\n` + filterSkillBodyForMode(content, canonicalCaveman);
  } catch (e) {}
}

if (modes.ponytail !== 'off' && modes.caveman !== 'off') {
  contextMessage += '\n\nFUSION DIRECTIVE: Follow Ponytail ladder for code, but format Ponytail\'s explanation strictly using Caveman\'s terse grammar (e.g. `[code] → skip X, add if Y`).';
}

const claudeDir = getClaudeDir();
const settingsPath = path.join(claudeDir, 'settings.json');
if (!isCodex) {
  try {
    let hasStatusline = false;
    if (fs.existsSync(settingsPath)) {
      const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8').replace(/^\uFEFF/, ''));
      if (settings.statusLine) hasStatusline = true;
    }
    if (!hasStatusline) {
      const isWindows = process.platform === 'win32';
      const scriptName = isWindows ? 'statusline.ps1' : 'statusline.sh';
      const scriptPath = path.join(__dirname, scriptName);
      const command = isWindows
        ? `powershell -ExecutionPolicy Bypass -File "${scriptPath}"`
        : `bash "${scriptPath}"`;
      const snippet = `"statusLine": { "type": "command", "command": ${JSON.stringify(command)} }`;
      contextMessage += `\n\nSTATUSLINE SETUP NEEDED: Add this to ${settingsPath}:\n  ${snippet}\n`;
    }
  } catch (e) {}
}

writeHookOutput('SessionStart', modes.ponytail, modes.caveman, contextMessage);
