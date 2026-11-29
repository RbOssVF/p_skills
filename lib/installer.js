'use strict';

const fs = require('fs');
const path = require('path');
const { hashDir } = require('./hash');
const { skillSource } = require('./catalog');
const { resolveTargets, AGENTS } = require('./agents');
const { readLock, writeLock, lockRoot, relativeTo, absoluteTarget } = require('./lock');

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function copySkill(src, dest) {
  fs.rmSync(dest, { recursive: true, force: true });
  ensureDir(path.dirname(dest));
  fs.cpSync(src, dest, { recursive: true, preserveTimestamps: true });
}

function safeHash(dir) {
  try {
    if (!fs.existsSync(dir)) return null;
    return hashDir(dir);
  } catch {
    return null;
  }
}

function pruneEmpty(dir, stopAt) {
  let cur = path.dirname(dir);
  while (cur.startsWith(stopAt) && cur !== stopAt) {
    try {
      if (fs.readdirSync(cur).length > 0) break;
      fs.rmdirSync(cur);
    } catch {
      break;
    }
    cur = path.dirname(cur);
  }
}

function displayPath(root, abs) {
  const rel = path.relative(root, abs);
  if (!rel.startsWith('..') && !path.isAbsolute(rel)) return rel.split(path.sep).join('/');
  return abs;
}

/**
 * Instala skills en los agentes indicados y actualiza el lockfile.
 */
function install({ catalog, skills, agentIds, root = process.cwd(), global = false, dryRun = false, force = false }) {
  const targets = resolveTargets(agentIds, { global, root });
  const base = lockRoot(root, global);
  const lock = readLock(root, global);
  const report = { targets, installed: [], skipped: [], warnings: [], lockFile: null };

  for (const skill of skills) {
    const entry = lock.skills[skill.id];
    const dirs = [];
    let blocked = false;

    for (const target of targets) {
      const dest = path.join(target.dir, skill.id);
      const current = safeHash(dest);
      if (current && !entry && !force) {
        report.skipped.push({
          id: skill.id,
          agent: target.agents.join(','),
          reason: 'ya existe en el destino y no está en el lockfile (usa --force para sobrescribir)',
        });
        blocked = true;
        continue;
      }
      if (current && entry && current !== entry.hash && !force) {
        report.skipped.push({
          id: skill.id,
          agent: target.agents.join(','),
          reason: 'tiene cambios locales (usa --force para sobrescribir)',
        });
        blocked = true;
        continue;
      }
      dirs.push(dest);
      if (!dryRun) {
        copySkill(skillSource(skill), dest);
        if (safeHash(dest) !== skill.hash) report.warnings.push(`${skill.id}: el contenido copiado no coincide con catalog.json (¿catalog desactualizado?)`);
      }
    }

    if (blocked) continue;

    if (!dryRun) {
      const previous = entry ? new Map(entry.targets.map((t) => [t.agent, t.dir])) : new Map();
      for (const target of targets) {
        for (const agent of target.agents) previous.set(agent, relativeTo(base, path.join(target.dir, skill.id)));
      }
      lock.skills[skill.id] = {
        version: skill.version,
        hash: skill.hash,
        source: skill.source,
        installedAt: new Date().toISOString(),
        targets: [...previous.entries()].map(([agent, dir]) => ({ agent, dir })).sort((a, b) => a.agent.localeCompare(b.agent)),
      };
    }

    report.installed.push({
      id: skill.id,
      version: skill.version,
      agents: targets.flatMap((t) => t.agents),
      paths: dirs.map((d) => displayPath(base, d)),
    });
  }

  if (!dryRun && report.installed.length > 0) report.lockFile = writeLock(lock, root, global);
  return report;
}

/**
 * Elimina skills instaladas (de todos los agentes o solo los indicados).
 */
function remove({ catalog, refs, agentIds, root = process.cwd(), global = false, dryRun = false }) {
  const base = lockRoot(root, global);
  const lock = readLock(root, global);
  const ids = Object.keys(lock.skills).filter((id) => {
    if (!refs || refs.length === 0) return true;
    const skill = catalog.skills.find((s) => s.id === id);
    return refs.some((ref) => ref === id || (skill && (ref === skill.tech || ref === `${skill.category}/${skill.tech}` || ref === '*')));
  });
  const report = { removed: [], missing: [] };

  for (const id of ids) {
    const entry = lock.skills[id];
    const kept = [];
    for (const target of entry.targets) {
      if (agentIds && agentIds.length > 0 && !agentIds.includes(target.agent)) {
        kept.push(target);
        continue;
      }
      const dir = absoluteTarget(base, target);
      if (!dryRun) {
        fs.rmSync(dir, { recursive: true, force: true });
        pruneEmpty(dir, base);
      }
      report.removed.push({ id, agent: target.agent, path: displayPath(base, dir) });
    }
    if (kept.length === 0) delete lock.skills[id];
    else entry.targets = kept;
  }

  if (!dryRun) writeLock(lock, root, global);
  return report;
}

/** Compara cada skill instalada con el catálogo. */
function status({ catalog, root = process.cwd(), global = false }) {
  const base = lockRoot(root, global);
  const lock = readLock(root, global);
  const rows = [];
  for (const [id, entry] of Object.entries(lock.skills)) {
    const skill = catalog.skills.find((s) => s.id === id);
    const localHashes = entry.targets.map((t) => safeHash(absoluteTarget(base, t)));
    const missing = localHashes.some((h) => h === null);
    let state = 'ok';
    if (!skill) state = 'unknown';
    else if (missing) state = 'missing';
    else if (localHashes.some((h) => h !== entry.hash)) state = 'modified';
    else if (skill.hash !== entry.hash) state = 'outdated';
    rows.push({
      id,
      state,
      version: entry.version,
      latest: skill ? skill.version : null,
      source: entry.source,
      agents: entry.targets.map((t) => t.agent),
      paths: entry.targets.map((t) => displayPath(base, absoluteTarget(base, t))),
      updated: skill ? skill.hash !== entry.hash : false,
    });
  }
  return rows.sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * Actualiza skills instaladas cuyo contenido cambió en el catálogo.
 */
function upgrade({ catalog, refs, root = process.cwd(), global = false, dryRun = false, force = false }) {
  const base = lockRoot(root, global);
  const lock = readLock(root, global);
  const rows = status({ catalog, root, global });
  const selected = rows.filter(
    (r) => !refs || refs.length === 0 || refs.includes('*') || refs.includes(r.id) || refs.some((ref) => {
      const skill = catalog.skills.find((s) => s.id === r.id);
      return skill && (ref === skill.tech || ref === `${skill.category}/${skill.tech}`);
    }),
  );

  const report = { updated: [], upToDate: [], skipped: [], unknown: [], warnings: [] };

  for (const row of selected) {
    if (row.state === 'unknown') {
      report.unknown.push(row);
      continue;
    }
    const needsRestore = row.state === 'modified';
    if (!row.updated && !needsRestore) {
      report.upToDate.push(row);
      continue;
    }
    if (needsRestore && !force) {
      report.skipped.push({ ...row, reason: 'tiene cambios locales (usa --force para restaurar)' });
      continue;
    }
    const skill = catalog.skills.find((s) => s.id === row.id);
    if (!dryRun) {
      for (const target of lock.skills[row.id].targets) {
        const dir = absoluteTarget(base, target);
        copySkill(skillSource(skill), dir);
        if (safeHash(dir) !== skill.hash) report.warnings.push(`${skill.id}: el contenido copiado no coincide con catalog.json (¿catalog desactualizado?)`);
      }
      lock.skills[row.id].version = skill.version;
      lock.skills[row.id].hash = skill.hash;
      lock.skills[row.id].installedAt = new Date().toISOString();
    }
    report.updated.push({ ...row, updated: skill.hash !== row.hash, restored: needsRestore && skill.hash === row.hash, newVersion: skill.version, dryRun });
  }

  if (!dryRun && report.updated.length > 0) writeLock(lock, root, global);
  return report;
}

module.exports = { install, remove, status, upgrade };
