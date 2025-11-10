// This module patches fs operations before any other code runs
// It must be required at the very start of the process

const Module = require('module');
const originalRequire = Module.prototype.require;

// Patch fs before any module loads it
const fs = require('fs');
const path = require('path');

function sanitizePath(pathArg) {
  if (typeof pathArg === 'string') {
    // Replace ALL node:* patterns (node:sea, node:sqlite, etc.) with node-* for Windows compatibility
    return pathArg.replace(/node:([a-z]+)/g, 'node-$1');
  }
  return pathArg;
}

// Store originals
const originals = {
  mkdir: fs.mkdir,
  mkdirSync: fs.mkdirSync,
  promisesMkdir: fs.promises.mkdir,
  writeFile: fs.writeFile,
  writeFileSync: fs.writeFileSync,
  promisesWriteFile: fs.promises.writeFile,
  open: fs.open,
  openSync: fs.openSync,
  promisesOpen: fs.promises.open,
};

// Patch all fs operations
fs.mkdir = function(pathArg, options, callback) {
  return originals.mkdir.call(this, sanitizePath(pathArg), options, callback);
};

fs.mkdirSync = function(pathArg, options) {
  return originals.mkdirSync.call(this, sanitizePath(pathArg), options);
};

fs.promises.mkdir = function(pathArg, options) {
  return originals.promisesMkdir.call(this, sanitizePath(pathArg), options);
};

fs.writeFile = function(file, data, options, callback) {
  return originals.writeFile.call(this, sanitizePath(file), data, options, callback);
};

fs.writeFileSync = function(file, data, options) {
  return originals.writeFileSync.call(this, sanitizePath(file), data, options);
};

fs.promises.writeFile = function(file, data, options) {
  return originals.promisesWriteFile.call(this, sanitizePath(file), data, options);
};

fs.open = function(pathArg, flags, mode, callback) {
  return originals.open.call(this, sanitizePath(pathArg), flags, mode, callback);
};

fs.openSync = function(pathArg, flags, mode) {
  return originals.openSync.call(this, sanitizePath(pathArg), flags, mode);
};

fs.promises.open = function(pathArg, flags, mode) {
  return originals.promisesOpen.call(this, sanitizePath(pathArg), flags, mode);
};

// Also patch path.join
const pathModule = require('path');
const originalJoin = pathModule.join;
pathModule.join = function(...args) {
  const result = originalJoin.apply(this, args);
  return sanitizePath(result);
};

console.log('✅ Applied fs patches for Windows compatibility');

module.exports = {};
