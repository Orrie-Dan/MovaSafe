// Runtime patch for fs.mkdir to intercept node:sea directory creation
const fs = require('fs');
const originalMkdir = fs.mkdir;

// Monkey-patch fs.mkdir to replace node:sea with node-sea
fs.mkdir = function(path, options, callback) {
  if (typeof path === 'string' && path.includes('node:sea')) {
    path = path.replace(/node:sea/g, 'node-sea');
  }
  return originalMkdir.call(this, path, options, callback);
};

// Also patch fs.promises.mkdir
const originalPromisesMkdir = fs.promises.mkdir;
fs.promises.mkdir = function(path, options) {
  if (typeof path === 'string' && path.includes('node:sea')) {
    path = path.replace(/node:sea/g, 'node-sea');
  }
  return originalPromisesMkdir.call(this, path, options);
};

// Patch fs.mkdirSync
const originalMkdirSync = fs.mkdirSync;
fs.mkdirSync = function(path, options) {
  if (typeof path === 'string' && path.includes('node:sea')) {
    path = path.replace(/node:sea/g, 'node-sea');
  }
  return originalMkdirSync.call(this, path, options);
};

console.log('✅ Applied runtime Windows compatibility patch');
