'use strict';

const fs = require('fs');
const path = require('path');

const PKG_ROOT = path.resolve(__dirname, '..');
const CATALOG_PATH = path.join(PKG_ROOT, 'skills', 'catalog.json');

function loadCatalog() {
  if (!fs.existsSync(CATALOG_PATH)) {
    throw new Error(`No se encontró el catálogo en ${CATALOG_PATH}. Ejecuta "npm run catalog".`);
  }
  return JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
}

function skillSource(skill) {
  return path.join(PKG_ROOT, skill.path);
}

function matches(skill, ref) {
  const r = String(ref).trim().toLowerCase();
  if (!r) return false;
  if (r === '*' || r === 'all' || r === 'todas') return true;
  const id = skill.id.toLowerCase();
  if (r === id || r === skill.name.toLowerCase()) return true;
  if (r === `${skill.category}/${skill.tech}`.toLowerCase()) return true;
  if (r === skill.tech.toLowerCase()) return true;
  if (r.endsWith('/*')) {
    const base = r.slice(0, -2);
    if (base === skill.tech.toLowerCase() || base === `${skill.category}/${skill.tech}`.toLowerCase()) return true;
  }
  if (r.includes('*') || r.includes('?')) {
    const re = new RegExp('^' + r.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
    return re.test(id) || re.test(skill.tech.toLowerCase()) || re.test(`${skill.category}/${skill.tech}`.toLowerCase());
  }
  return false;
}

/** Devuelve { skills, unknown } a partir de ids, tecnologías o patrones. */
function selectSkills(catalog, refs) {
  if (!refs || refs.length === 0) return { skills: [], unknown: [] };
  const skills = catalog.skills.filter((s) => refs.some((r) => matches(s, r)));
  const unknown = refs.filter((ref) => !catalog.skills.some((s) => matches(s, ref)));
  return { skills: [...new Map(skills.map((s) => [s.id, s])).values()], unknown };
}

function promptOptions(catalog, installed = new Set()) {
  return catalog.skills.map((s) => ({
    value: s.id,
    label: s.id,
    group: `${s.category}/${s.tech}`,
    description: s.description.replace(/\s+/g, ' ').slice(0, 110),
    tag: installed.has(s.id) ? ' · instalada' : '',
  }));
}

module.exports = { PKG_ROOT, CATALOG_PATH, loadCatalog, skillSource, selectSkills, promptOptions, matches };
