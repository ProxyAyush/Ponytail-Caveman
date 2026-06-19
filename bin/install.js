#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

console.log("=== Installing Ponytail-Caveman unified hooks ===");

const claudeDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
const hooksDir = path.join(claudeDir, 'hooks');
const settingsPath = path.join(claudeDir, 'settings.json');

fs.mkdirSync(hooksDir, { recursive: true });

const srcHooks = path.join(__dirname, '..', 'hooks');
['config.js', 'runtime.js', 'activate.js', 'tracker.js', 'statusline.sh', 'statusline.ps1'].forEach(file => {
  fs.copyFileSync(path.join(srcHooks, file), path.join(hooksDir, file));
});

try { fs.chmodSync(path.join(hooksDir, 'statusline.sh'), 0o755); } catch(e) {}
try { fs.chmodSync(path.join(hooksDir, 'activate.js'), 0o755); } catch(e) {}
try { fs.chmodSync(path.join(hooksDir, 'tracker.js'), 0o755); } catch(e) {}

if (!fs.existsSync(settingsPath)) {
  fs.writeFileSync(settingsPath, '{}');
} else {
  fs.copyFileSync(settingsPath, `${settingsPath}.bak`);
}

let settings = {};
try {
  settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8').replace(/^\uFEFF/, ''));
} catch (e) {
  console.error("Warning: Could not parse settings.json");
}

if (!settings.hooks) settings.hooks = {};

if (!settings.hooks.SessionStart) settings.hooks.SessionStart = [];
const hasStart = settings.hooks.SessionStart.some(e => e.hooks && e.hooks.some(h => h.command && h.command.includes('activate.js')));
if (!hasStart) {
  settings.hooks.SessionStart.push({
    hooks: [{
      type: 'command',
      command: `node "${hooksDir}/activate.js"`,
      timeout: 5,
      statusMessage: 'Activating ponytail-caveman...'
    }]
  });
}

if (!settings.hooks.UserPromptSubmit) settings.hooks.UserPromptSubmit = [];
const hasPrompt = settings.hooks.UserPromptSubmit.some(e => e.hooks && e.hooks.some(h => h.command && h.command.includes('tracker.js')));
if (!hasPrompt) {
  settings.hooks.UserPromptSubmit.push({
    hooks: [{
      type: 'command',
      command: `node "${hooksDir}/tracker.js"`,
      timeout: 5,
      statusMessage: 'Tracking ponytail-caveman modes...'
    }]
  });
}

if (!settings.statusLine) {
  settings.statusLine = {
    type: 'command',
    command: process.platform === 'win32' 
      ? `powershell -ExecutionPolicy Bypass -File "${hooksDir}/statusline.ps1"`
      : `bash "${hooksDir}/statusline.sh"`
  };
}

fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + '\n');

console.log("=== Installing Antigravity CLI Plugin ===");
const agPluginDir = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'ponytail-caveman');
fs.mkdirSync(path.join(agPluginDir, 'skills'), { recursive: true });

try {
  const srcSkills = path.join(__dirname, '..', 'skills');
  fs.cpSync(srcSkills, path.join(agPluginDir, 'skills'), { recursive: true });
  fs.writeFileSync(path.join(agPluginDir, 'plugin.json'), JSON.stringify({ name: "ponytail-caveman", version: "1.0.0" }));
} catch(e) {}

if (fs.existsSync(path.join(process.cwd(), '.git')) || fs.existsSync(path.join(process.cwd(), 'package.json'))) {
  console.log("=== Workspace detected, building static rules files ===");
  try {
    require('../scripts/build-static-rules.js');
  } catch (e) {
    console.error("Failed to build static rules:", e.message);
  }
}

console.log("Done! Restart your AI agents to activate.");
