#!/usr/bin/env node

import { spawnSync } from 'child_process';

const mode = process.argv[2];
const allowedModes = new Set(['simple', 'advanced']);

if (!allowedModes.has(mode)) {
    console.error('Usage: node scripts/build-mode.js <simple|advanced>');
    process.exit(1);
}

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const result = spawnSync(npmCommand, ['run', 'build'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
        ...process.env,
        VITE_BUILD_MODE: mode,
    },
});

if (result.error) {
    console.error(`Failed to start npm build: ${result.error.message}`);
}

process.exit(result.status ?? 1);
