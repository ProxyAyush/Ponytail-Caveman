#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { getMode } = require('../hooks/config');

const ponyMode = getMode('ponytail');
const caveMode = getMode('caveman');

function filterSkill(skillPath, mode) {
  if (mode === 'off') return '';
  try {
    const content = fs.readFileSync(skillPath, 'utf8');
    const body = content.replace(/^---[\s\S]*?---\s*/, '');
    const modeLabel = mode === 'wenyan' ? 'wenyan-full' : mode;

    return body.split(/\r?\n/).reduce((acc, line) => {
      const tableRow = line.match(/^\|\s*\*\*(\S+?)\*\*\s*\|/);
      if (tableRow) {
        if (tableRow[1] === modeLabel || tableRow[1] === mode) acc.push(line);
        return acc;
      }
      const exampleRow = line.match(/^- (\S+?):\s/);
      if (exampleRow) {
        if (exampleRow[1] === modeLabel || exampleRow[1] === mode) acc.push(line);
        return acc;
      }
      acc.push(line);
      return acc;
    }, []).join('\n');
  } catch (e) {
    return `Error reading skill at ${skillPath}`;
  }
}

const ponyRules = filterSkill(path.join(__dirname, '..', 'skills', 'ponytail', 'SKILL.md'), ponyMode);
const caveRules = filterSkill(path.join(__dirname, '..', 'skills', 'caveman', 'SKILL.md'), caveMode);

let output = '';
if (ponyRules) {
  output += `# PONYTAIL MODE ACTIVE (level: ${ponyMode})\n\n${ponyRules}\n`;
}
if (caveRules) {
  if (output) output += '\n---\n\n';
  output += `# CAVEMAN MODE ACTIVE (level: ${caveMode})\n\n${caveRules}\n`;
}

if (!output) {
  output = '# PONYTAIL-CAVEMAN: Both modes configured to OFF.\n';
}

const targets = [
  path.join(process.cwd(), '.cursorrules'),
  path.join(process.cwd(), '.clinerules'),
  path.join(process.cwd(), '.windsurf'),
  path.join(process.cwd(), '.agents', 'rules', 'AGENTS.md'),
  path.join(process.cwd(), '.github', 'copilot-instructions.md')
];

targets.forEach(t => {
  try {
    fs.mkdirSync(path.dirname(t), { recursive: true });
    fs.writeFileSync(t, output, 'utf8');
    console.log(`Generated rules file: ${t}`);
  } catch (e) {
    console.error(`Failed writing to ${t}:`, e.message);
  }
});
