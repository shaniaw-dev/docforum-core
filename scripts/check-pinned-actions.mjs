#!/usr/bin/env node
// check-pinned-actions.mjs
// Fails if any uses: in .github/workflows/ is not a 40-character SHA,
// except local ./ actions.

import fs from 'fs';
import path from 'path';

const workflowsDir = path.resolve('.github/workflows');
const workflowFiles = fs.readdirSync(workflowsDir).filter(f => f.endsWith('.yml') || f.endsWith('.yaml'));

let hasError = false;

for (const file of workflowFiles) {
  const filePath = path.join(workflowsDir, file);
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const usesMatch = line.match(/^(\s+)- uses: (.+)$/);
    if (!usesMatch) continue;

    const indent = usesMatch[1];
    const fullUses = usesMatch[2];

    // Skip local ./ actions (exception)
    if (fullUses.startsWith('./')) continue;

    // Check if the uses: contains a 40-character SHA after @
    // Format: actions/name@sha-or-tag
    const shaMatch = fullUses.match(/@(.+)$/);
    if (!shaMatch) {
      console.error(`❌ ${file}:${i + 1} - uses: "${fullUses}" has no @ ref`);
      hasError = true;
      continue;
    }

    const shaRef = shaMatch[1].trim();
    // Remove any trailing comment (e.g., # v4.2.2)
    const shaClean = shaRef.split(' # ')[0].trim();

    if (shaClean.length !== 40) {
      console.error(`❌ ${file}:${i + 1} - uses: "${fullUses}" has SHA (“${shaClean}”) that is ${shaClean.length} chars, expected 40`);
      hasError = true;
    } else {
      console.log(`✅ ${file}:${i + 1} - uses: "${fullUses}" has valid 40-char SHA`);
    }
  }
}

if (hasError) {
  console.error('\n🚨 Pin check failed. Pin all actions to 40-character SHAs.');
  process.exit(1);
} else {
  console.log('\n✓ All uses: lines are properly pinned.');
  process.exit(0);
}