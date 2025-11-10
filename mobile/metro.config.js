// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const fs = require('fs');
const path = require('path');

// Windows workaround: Patch ALL fs operations before Metro loads
function sanitizePath(pathArg) {
  if (typeof pathArg === 'string') {
    // Replace ALL node:* patterns (node:sea, node:sqlite, etc.) with node-* for Windows compatibility
    return pathArg.replace(/node:([a-z]+)/g, 'node-$1');
  }
  return pathArg;
}

// Patch fs.mkdir
const originalMkdir = fs.mkdir;
const originalMkdirSync = fs.mkdirSync;
const originalPromisesMkdir = fs.promises.mkdir;

fs.mkdir = function(pathArg, options, callback) {
  return originalMkdir.call(this, sanitizePath(pathArg), options, callback);
};

fs.mkdirSync = function(pathArg, options) {
  return originalMkdirSync.call(this, sanitizePath(pathArg), options);
};

fs.promises.mkdir = function(pathArg, options) {
  return originalPromisesMkdir.call(this, sanitizePath(pathArg), options);
};

// Patch fs.writeFile
const originalWriteFile = fs.writeFile;
const originalWriteFileSync = fs.writeFileSync;
const originalPromisesWriteFile = fs.promises.writeFile;

fs.writeFile = function(file, data, options, callback) {
  if (typeof file === 'string') {
    file = sanitizePath(file);
  }
  return originalWriteFile.call(this, file, data, options, callback);
};

fs.writeFileSync = function(file, data, options) {
  if (typeof file === 'string') {
    file = sanitizePath(file);
  }
  return originalWriteFileSync.call(this, file, data, options);
};

fs.promises.writeFile = function(file, data, options) {
  if (typeof file === 'string') {
    file = sanitizePath(file);
  }
  return originalPromisesWriteFile.call(this, file, data, options);
};

// Patch fs.open
const originalOpen = fs.open;
const originalOpenSync = fs.openSync;
const originalPromisesOpen = fs.promises.open;

fs.open = function(pathArg, flags, mode, callback) {
  return originalOpen.call(this, sanitizePath(pathArg), flags, mode, callback);
};

fs.openSync = function(pathArg, flags, mode) {
  return originalOpenSync.call(this, sanitizePath(pathArg), flags, mode);
};

fs.promises.open = function(pathArg, flags, mode) {
  return originalPromisesOpen.call(this, sanitizePath(pathArg), flags, mode);
};

// Create directory structure manually
try {
  const expoDir = path.join(__dirname, '.expo');
  const metroDir = path.join(expoDir, 'metro');
  const externalsDir = path.join(metroDir, 'externals');
  
  [expoDir, metroDir, externalsDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
  
  // Pre-create common node:* directories (Windows-safe names)
  const nodePatterns = ['node-sea', 'node-sqlite', 'node-fs', 'node-crypto'];
  nodePatterns.forEach(pattern => {
    const nodeDir = path.join(externalsDir, pattern);
    if (!fs.existsSync(nodeDir)) {
      fs.mkdirSync(nodeDir, { recursive: true });
    }
  });
} catch (e) {
  // Ignore errors
}

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Disable problematic node externals
config.resolver = {
  ...config.resolver,
  unstable_enablePackageExports: false,
};

module.exports = config;
