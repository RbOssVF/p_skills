'use strict';

const fs = require('fs');
const path = require('path');
const { home } = require('./agents');

const LOCK_NAME = '.pskills-lock.json';
const LOCK_VERSION = 1;

function lockPath(root = process.cwd(), global = false) {
  return global ? path.join(home(), LOCK_NAME) : path.join(root, LOCK_NAME);
}

function readLock(root = process.cwd(), global = false) {
  const file = lockPath(root, global);
  if (!fs.existsSync(file)) {
    return { lockfileVersion: LOCK_VERSION, generatedBy: '@ribinvf/skills', scope: global ? 'global' : 'project', skills: {} };
  }
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    data.skills ||= {};
    return data;
  } catch (err) {
    throw new Error(`No se pudo leer ${file}: ${err.message}`);
  }
}

function writeLock(lock, root = process.cwd(), global = false) {
  const file = lockPath(root, global);
  lock.lockfileVersion = LOCK_VERSION;
  lock.scope = global ? 'global' : 'project';
  lock.updatedAt = new Date().toISOString();
  const sorted = Object.fromEntries(Object.entries(lock.skills).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(file, JSON.stringify({ ...lock, skills: sorted }, null, 2) + '\n');
  return file;
}

function lockRoot(root = process.cwd(), global = false) {
  return global ? home() : path.resolve(root);
}

function relativeTo(root, absolute) {
  const rel = path.relative(root, absolute).split(path.sep).join('/');
  return rel.startsWith('..') ? absolute.split(path.sep).join('/') : rel;
}

function absoluteTarget(root, entry) {
  return path.isAbsolute(entry.dir) ? entry.dir : path.join(root, entry.dir);
}

module.exports = { LOCK_NAME, LOCK_VERSION, lockPath, readLock, writeLock, lockRoot, relativeTo, absoluteTarget };
