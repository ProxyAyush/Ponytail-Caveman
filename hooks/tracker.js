#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { getDefaultModes, PONYTAIL_VALID_MODES, CAVEMAN_VALID_MODES } = require('./config');
const { PONYTAIL_FLAG, CAVEMAN_FLAG, readFlag, safeWriteFlag, writeHookOutput } = require('./runtime');

let input = '';
process.stdin.on('data', chunk => { input += chunk; });
process.stdin.on('end', () => {
  try {
    const data = JSON.parse(input.replace(/^\uFEFF/, ''));
    const prompt = (data.prompt || '').trim().toLowerCase();
    const defaults = getDefaultModes();

    let ponytailActive = readFlag(PONYTAIL_FLAG, PONYTAIL_VALID_MODES) || 'off';
    let cavemanActive = readFlag(CAVEMAN_FLAG, CAVEMAN_VALID_MODES) || 'off';

    // Slash command parser
    if (prompt.startsWith('/ponytail')) {
      const arg = prompt.split(/\s+/)[1] || '';
      ponytailActive = PONYTAIL_VALID_MODES.includes(arg) ? arg : defaults.ponytail;
      if (ponytailActive !== 'off') safeWriteFlag(PONYTAIL_FLAG, ponytailActive);
      else { try { fs.unlinkSync(PONYTAIL_FLAG); } catch (e) {} }
    }

    if (prompt.startsWith('/caveman')) {
      const arg = prompt.split(/\s+/)[1] || '';
      cavemanActive = arg === 'wenyan-full' ? 'wenyan' : (CAVEMAN_VALID_MODES.includes(arg) ? arg : defaults.caveman);
      if (cavemanActive !== 'off') safeWriteFlag(CAVEMAN_FLAG, cavemanActive);
      else { try { fs.unlinkSync(CAVEMAN_FLAG); } catch (e) {} }
    }

    // Natural Deactivation
    if (prompt === 'stop ponytail') {
      ponytailActive = 'off';
      try { fs.unlinkSync(PONYTAIL_FLAG); } catch (e) {}
    }
    if (prompt === 'stop caveman') {
      cavemanActive = 'off';
      try { fs.unlinkSync(CAVEMAN_FLAG); } catch (e) {}
    }
    if (prompt === 'normal mode') {
      ponytailActive = 'off';
      cavemanActive = 'off';
      try { fs.unlinkSync(PONYTAIL_FLAG); } catch (e) {}
      try { fs.unlinkSync(CAVEMAN_FLAG); } catch (e) {}
    }

    // Context reinforcement assembly
    let reinforcement = '';
    if (ponytailActive !== 'off' && ponytailActive !== 'review') {
      reinforcement += `PONYTAIL ACTIVE (${ponytailActive.toUpperCase()}): Enforce YAGNI. Standard library and native platforms first. Write code first, then max 3 short lines summarizing what was skipped and when to add it. Mark simplifications with 'ponytail:' comment.\n`;
    }
    if (cavemanActive !== 'off' && !['commit', 'review', 'compress'].includes(cavemanActive)) {
      reinforcement += `CAVEMAN ACTIVE (${cavemanActive === 'wenyan' ? 'WENYAN-FULL' : cavemanActive.toUpperCase()}): Speak terse. Drop articles (a/an/the), pleasantries, and hedging. Keep code, errors, and commands exact.\n`;
    }

    if (ponytailActive !== 'off' && cavemanActive !== 'off') {
      reinforcement += 'FUSION DIRECTIVE: Provide Ponytail explanation strictly using Caveman grammar (e.g. `[code] → skip X, add if Y`).';
    }

    if (reinforcement) {
      process.stdout.write(JSON.stringify({
        hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: reinforcement.trim() }
      }));
    } else {
      writeHookOutput('UserPromptSubmit', ponytailActive, cavemanActive);
    }
  } catch (e) {}
});
