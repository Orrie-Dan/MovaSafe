// Wrapper script to start Expo with Windows compatibility patches
const { spawn } = require('child_process');
const path = require('path');

// Get absolute path to preload script
const preloadPath = path.resolve(__dirname, 'preload-patches.js');

console.log('✅ Starting Expo with Windows compatibility patches');

// Find npx - try common locations or use 'npx.cmd' on Windows
const isWindows = process.platform === 'win32';
const npxCommand = isWindows ? 'npx.cmd' : 'npx';

// Now start Expo with NODE_OPTIONS to preload our patches
const expoArgs = process.argv.slice(2);
const expoProcess = spawn(npxCommand, ['expo', 'start', ...expoArgs], {
  stdio: 'inherit',
  shell: isWindows, // Use shell on Windows to find commands in PATH
  cwd: path.join(__dirname, '..'),
  env: {
    ...process.env,
    NODE_OPTIONS: `--require ${preloadPath}`
  }
});

expoProcess.on('error', (error) => {
  console.error('❌ Failed to start Expo:', error);
  process.exit(1);
});

expoProcess.on('exit', (code) => {
  process.exit(code || 0);
});
