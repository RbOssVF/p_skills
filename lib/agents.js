'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

/**
 * Rutas de skills por agente.
 * project: relativa a la raíz del proyecto
 * global: relativa al home del usuario
 */
const AGENTS = {
  pi: {
    label: 'pi',
    project: '.pi/skills',
    global: '.pi/agent/skills',
    markers: ['.pi'],
  },
  opencode: {
    label: 'opencode',
    project: '.opencode/skills',
    global: '.config/opencode/skills',
    markers: ['.opencode', '.config/opencode'],
  },
  codex: {
    label: 'codex',
    project: '.agents/skills',
    global: '.agents/skills',
    markers: ['.codex'],
  },
  antigravity: {
    label: 'antigravity',
    project: '.agents/skills',
    global: '.gemini/config/skills',
    markers: ['.gemini', '.gemini/antigravity', '.gemini/antigravity-cli'],
  },
  claude: {
    label: 'claude',
    project: '.claude/skills',
    global: '.claude/skills',
    markers: ['.claude'],
  },
};

const AGENT_IDS = Object.keys(AGENTS);

function home() {
  return os.homedir();
}

function expand(p) {
  if (!p) return p;
  if (p === '~') return home();
  if (p.startsWith('~/') || p.startsWith('~\\')) return path.join(home(), p.slice(2));
  return p;
}

function globalBase() {
  return home();
}

/**
 * Resuelve los agentes pedidos a destinos únicos.
 * Devuelve [{ dir, agents: [id, ...] }]
 */
function resolveTargets(agentIds, { global = false, root = process.cwd() } = {}) {
  const base = global ? globalBase() : path.resolve(root);
  const map = new Map();
  for (const id of agentIds) {
    const def = AGENTS[id];
    if (!def) throw new Error(`Agente desconocido: ${id}. Opciones: ${AGENT_IDS.join(', ')}`);
    const dir = path.join(base, global ? def.global : def.project);
    if (!map.has(dir)) map.set(dir, { dir, agents: [] });
    map.get(dir).agents.push(id);
  }
  return [...map.values()];
}

/** Agentes detectados en el proyecto o en el home. */
function detectAgents({ root = process.cwd() } = {}) {
  const found = [];
  for (const [id, def] of Object.entries(AGENTS)) {
    const inProject = def.markers.some((m) => fs.existsSync(path.join(root, m)));
    const inHome = def.markers.some((m) => fs.existsSync(path.join(home(), m)));
    if (inProject || inHome) found.push(id);
  }
  return found;
}

function parseAgentList(value) {
  if (!value) return [];
  return String(value)
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .map((s) => (s === 'agy' ? 'antigravity' : s));
}

module.exports = { AGENTS, AGENT_IDS, resolveTargets, detectAgents, parseAgentList, home, expand };
