#!/usr/bin/env node
/**
 * Genera el índice del catálogo a partir de las carpetas de skills.
 *
 *   node scripts/generate-catalog.js
 *
 * Salidas:
 *   skills/catalog.json  -> índice consumido por la CLI (pskills) y por curl
 *   skills/README.md     -> catálogo legible con fuentes y descripciones
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const SKILLS = path.join(ROOT, 'skills');
const SOURCES_FILE = path.join(__dirname, 'sources.txt');

function readSources() {
  if (!fs.existsSync(SOURCES_FILE)) return new Map();
  const map = new Map();
  for (const line of fs.readFileSync(SOURCES_FILE, 'utf8').split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [target, repo, skill] = line.split('|');
    if (target && repo && skill) map.set(`${target}/${skill}`, `${repo}@${skill}`);
  }
  return map;
}

function frontmatter(text) {
  const normalized = text.replace(/\r\n/g, '\n');
  const m = normalized.match(/^---\n([\s\S]*?)\n---/);
  return m ? m[1] : '';
}

function scalar(fm, key) {
  const lines = fm.split('\n');
  const idx = lines.findIndex((l) => new RegExp(`^${key}:`).test(l));
  if (idx === -1) return '';
  const rest = lines[idx].slice(key.length + 1).trim();
  if (rest === '' || rest === '~' || rest === 'null' || rest.startsWith('>') || rest.startsWith('|')) {
    const collected = [];
    for (let i = idx + 1; i < lines.length; i++) {
      if (/^\S/.test(lines[i]) && lines[i].trim() !== '') break;
      collected.push(lines[i].trim());
    }
    return collected.join(' ').trim();
  }
  return rest.replace(/^['"]|['"]$/g, '').trim();
}

function blockValue(fm, key) {
  const lines = fm.split('\n');
  const idx = lines.findIndex((l) => new RegExp(`^${key}:`).test(l));
  if (idx === -1) return null;
  const out = [];
  for (let i = idx + 1; i < lines.length; i++) {
    if (lines[i].trim() !== '' && /^\S/.test(lines[i])) break;
    out.push(lines[i]);
  }
  return out.join('\n');
}

function nestedScalar(fm, block, key) {
  const body = blockValue(fm, block);
  if (!body) return '';
  const m = body.match(new RegExp(`^\\s+${key}:\\s*(.+)$`, 'm'));
  return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : '';
}

function listFiles(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, base));
    else if (entry.isFile()) out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
}

function hashSkill(dir) {
  const hash = crypto.createHash('sha256');
  for (const rel of listFiles(dir)) {
    hash.update(rel);
    hash.update('\0');
    hash.update(fs.readFileSync(path.join(dir, rel)));
    hash.update('\0');
  }
  return 'sha256-' + hash.digest('hex');
}

function shortDescription(text, fm) {
  let desc = scalar(fm, 'description').replace(/\s+/g, ' ').trim();
  if (!desc) {
    const body = text.replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---\n/, '');
    const para = body
      .split('\n\n')
      .map((p) => p.replace(/^#+\s*/gm, '').trim())
      .find((p) => p.length > 40 && !p.startsWith('|') && !p.startsWith('-'));
    desc = (para || '').replace(/\s+/g, ' ');
  }
  return desc;
}

const sources = readSources();
const order = ['languages', 'backend', 'frontend', 'mobile', 'database', 'api', 'testing', 'architecture'];
const labels = {
  languages: 'Lenguajes',
  backend: 'Backend',
  frontend: 'Frontend',
  mobile: 'Móvil',
  database: 'Base de datos',
  api: 'API',
  testing: 'Testing',
  architecture: 'Arquitectura',
};

const catalog = {
  schema: 1,
  name: 'p_skills',
  generatedAt: new Date().toISOString(),
  skills: [],
};

for (const category of order) {
  const categoryPath = path.join(SKILLS, category);
  if (!fs.existsSync(categoryPath)) continue;
  for (const tech of fs.readdirSync(categoryPath).sort()) {
    const techPath = path.join(categoryPath, tech);
    if (!fs.statSync(techPath).isDirectory()) continue;
    for (const dir of fs.readdirSync(techPath).sort()) {
      const skillPath = path.join(techPath, dir);
      if (!fs.statSync(skillPath).isDirectory()) continue;
      const file = path.join(skillPath, 'SKILL.md');
      if (!fs.existsSync(file)) continue;
      const text = fs.readFileSync(file, 'utf8');
      const fm = frontmatter(text);
      const fullDescription = shortDescription(text, fm);
      catalog.skills.push({
        id: dir,
        name: scalar(fm, 'name') || dir,
        category,
        tech,
        path: path.relative(ROOT, skillPath).split(path.sep).join('/'),
        version: scalar(fm, 'version') || nestedScalar(fm, 'metadata', 'version') || null,
        description: fullDescription,
        license: scalar(fm, 'license') || nestedScalar(fm, 'metadata', 'license') || null,
        author: nestedScalar(fm, 'metadata', 'author') || null,
        source: sources.get(`${category}/${tech}/${dir}`) || 'local',
        hash: hashSkill(skillPath),
        files: listFiles(skillPath).length,
      });
    }
  }
}

fs.writeFileSync(path.join(SKILLS, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');

/* ------------------------------- README ------------------------------- */

const total = catalog.skills.length;
const techCount = new Set(catalog.skills.map((s) => `${s.category}/${s.tech}`)).size;

const tree = {};
for (const s of catalog.skills) {
  tree[s.category] ||= {};
  tree[s.category][s.tech] ||= [];
  tree[s.category][s.tech].push(s.id);
}

let md = `# Skills

Catálogo personal de skills para agentes de programación, organizado por categoría y tecnología.
Cada carpeta contiene una skill instalada desde [skills.sh](https://skills.sh/) (o escrita localmente) con su \`SKILL.md\` y los archivos de referencia que necesite.

**${total} skills · ${Object.keys(tree).length} categorías · ${techCount} tecnologías**

> Índice legible por máquinas: [\`catalog.json\`](catalog.json) (nombre, ruta, versión, hash y fuente de cada skill).

## Estructura

\`\`\`text
skills/
`;

for (const category of order) {
  if (!tree[category]) continue;
  const techs = Object.keys(tree[category]).sort();
  md += `├── ${category}/\n`;
  techs.forEach((tech, i) => {
    const lastTech = i === techs.length - 1;
    md += `│   ${lastTech ? '└──' : '├──'} ${tech}/\n`;
    tree[category][tech].forEach((skill, j) => {
      const lastSkill = j === tree[category][tech].length - 1;
      md += `│   ${lastTech ? '    ' : '│   '}${lastSkill ? '└──' : '├──'} ${skill}/\n`;
    });
  });
  md += '│\n';
}
md = md.replace(/│\n$/, '');
md += `\`\`\`

## Instalación

Sin argumentos se abre un menú interactivo (instalar, actualizar, ver y eliminar) que pregunta alcance, agentes, categorías y skills, y confirma antes de escribir.

Las skills también se instalan con la CLI del repositorio:

\`\`\`bash
# Menú interactivo
npx skills-cloud

# O directamente
npx skills-cloud add fastapi vercel-react-best-practices --agents pi,codex

# Actualizar skills instaladas
npx skills-cloud upgrade
\`\`\`

Agentes soportados: \`pi\`, \`opencode\`, \`codex\`, \`antigravity\` y \`claude\`.

| Agente | Proyecto | Global |
|---|---|---|
| pi | \`.pi/skills/\` | \`~/.pi/agent/skills/\` |
| opencode | \`.opencode/skills/\` | \`~/.config/opencode/skills/\` |
| codex | \`.agents/skills/\` | \`~/.agents/skills/\` |
| antigravity | \`.agents/skills/\` | \`~/.gemini/config/skills/\` |
| claude | \`.claude/skills/\` | \`~/.claude/skills/\` |

El estado de cada instalación se guarda en \`.pskills-lock.json\` (o \`~/.pskills-lock.json\` en modo global) con la versión y el hash del contenido, lo que permite detectar cambios y actualizar solo lo que cambió.

## Reglas del catálogo

1. Una skill por carpeta, con nombre en \`kebab-case\` y \`SKILL.md\` en la raíz.
2. La ruta refleja la tecnología: \`skills/<categoría>/<tecnología>/<skill>/\`.
3. Se prefieren skills oficiales del proyecto (\`fastapi/fastapi\`, \`prisma/skills\`, \`expo/skills\`, \`flutter/agent-plugins\`, \`dart-lang/skills\`, \`apollographql/skills\`, \`vercel-labs/agent-skills\`) y, si no existen, las de mayor adopción y mejor contenido.
4. En \`architecture/\` solo se usan dos enfoques: \`clean-architecture\` y \`simple-architecture\` (esta última es propia y actúa como opción por defecto).
5. No se duplican skills entre carpetas; si una skill sirve a dos tecnologías, se deja en la más específica y se referencia desde la otra.
6. Al añadir, quitar o editar una skill hay que regenerar el índice: \`node scripts/generate-catalog.js\`.

## Catálogo

`;

for (const category of order) {
  if (!tree[category]) continue;
  md += `### ${labels[category]} (\`${category}/\`)\n\n`;
  for (const tech of Object.keys(tree[category]).sort()) {
    md += `#### ${tech}\n\n`;
    md += '| Skill | Qué aporta | Versión | Fuente |\n|---|---|---|---|\n';
    for (const s of catalog.skills.filter((x) => x.category === category && x.tech === tech).sort((a, b) => a.id.localeCompare(b.id))) {
      const desc = s.description.length > 170 ? s.description.slice(0, 167).replace(/[,;:\s]+$/, '') + '...' : s.description;
      const src = s.source === 'local' ? 'Local (propia)' : `[\`${s.source}\`](https://skills.sh/${s.source.split('@')[0]})`;
      md += `| \`${s.id}\` | ${desc.replace(/\|/g, '/')} | ${s.version || '—'} | ${src} |\n`;
    }
    md += '\n';
  }
}

md += `---

Generado con \`scripts/generate-catalog.js\`. Las skills de terceros conservan su licencia y autoría originales.
`;

fs.writeFileSync(path.join(SKILLS, 'README.md'), md);
console.log(`catalog.json + README.md generados con ${total} skills`);
