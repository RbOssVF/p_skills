'use strict';

const { ui } = require('./ui');
const { multiselect, select, pause } = require('./prompt');
const { loadCatalog } = require('./catalog');
const { AGENTS, detectAgents } = require('./agents');
const { readLock, lockPath } = require('./lock');
const installer = require('./installer');

const AGENT_ORDER = ['pi', 'opencode', 'codex', 'claude', 'antigravity'];
const AGENT_LABELS = {
  pi: 'Pi',
  opencode: 'OpenCode',
  codex: 'Codex',
  claude: 'Claude Code',
  antigravity: 'Antigravity',
};

const CATEGORY_ORDER = ['backend', 'frontend', 'mobile', 'languages', 'database', 'testing', 'architecture', 'api'];
const CATEGORY_LABELS = {
  backend: 'Backend',
  frontend: 'Frontend',
  mobile: 'Mobile',
  languages: 'Languages',
  database: 'Database',
  testing: 'Testing',
  architecture: 'Architecture',
  api: 'API',
};

const TECH_LABELS = {
  python: 'Python',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  dart: 'Dart',
  django: 'Django',
  fastapi: 'FastAPI',
  express: 'Express',
  nestjs: 'NestJS',
  react: 'React',
  nextjs: 'Next.js',
  tailwind: 'Tailwind CSS',
  'react-native': 'React Native',
  expo: 'Expo',
  flutter: 'Flutter',
  postgresql: 'PostgreSQL',
  sqlite: 'SQLite',
  sqlalchemy: 'SQLAlchemy',
  prisma: 'Prisma',
  'rest-api': 'REST API',
  graphql: 'GraphQL',
  authentication: 'Authentication',
  pytest: 'pytest',
  vitest: 'Vitest',
  playwright: 'Playwright',
  'clean-architecture': 'Clean Architecture',
  'simple-architecture': 'Simple Architecture',
};

const TECH_ORDER = [
  'python', 'javascript', 'typescript', 'dart',
  'django', 'fastapi', 'express', 'nestjs',
  'react', 'nextjs', 'tailwind',
  'react-native', 'expo', 'flutter',
  'postgresql', 'sqlite', 'sqlalchemy', 'prisma',
  'rest-api', 'graphql', 'authentication',
  'pytest', 'vitest', 'playwright',
  'clean-architecture', 'simple-architecture',
];

const techLabel = (tech) => TECH_LABELS[tech] || tech;
const techKey = (skill) => `${skill.category}/${skill.tech}`;

function installedSkills(root, global) {
  return readLock(root, global).skills;
}

function emptyText() {
  return 'No hay skills instaladas todavía. Usa "Instalar skills" para empezar.';
}

function scopeLabel(global) {
  return global ? 'Global' : 'Proyecto actual';
}

async function chooseScope({ root, defaultGlobal = true, onlyWithSkills = false, message = '¿Dónde quieres instalar las skills?', title = '' }) {
  const projectCount = Object.keys(installedSkills(root, false)).length;
  const globalCount = Object.keys(installedSkills(root, true)).length;

  if (onlyWithSkills) {
    if (projectCount === 0 && globalCount === 0) return null;
    if (projectCount === 0) return true;
    if (globalCount === 0) return false;
  }

  const options = [
    {
      value: 'global',
      label: 'Global',
      description: `disponibles en todos tus proyectos${globalCount ? ` · ${globalCount} instaladas` : ''}`,
    },
    {
      value: 'project',
      label: 'Proyecto actual',
      description: `solo este proyecto${projectCount ? ` · ${projectCount} instaladas` : ''}`,
    },
  ];
  const choice = await select({
    title,
    message,
    options,
    initial: defaultGlobal ? 'global' : 'project',
  });
  return choice === 'global';
}

async function pickAgents(root, title = '') {
  const detected = detectAgents({ root });
  const initial = AGENT_ORDER.filter((id) => detected.includes(id));
  const chosen = await multiselect({
    title,
    message: '¿Para qué agentes quieres instalar?',
    options: AGENT_ORDER.map((id) => ({
      value: id,
      label: AGENT_LABELS[id],
      description: `${AGENTS[id].project}  ·  global: ${AGENTS[id].global}`,
      tag: detected.includes(id) ? '· detectado' : '',
    })),
    initial: initial.length > 0 ? initial : ['pi'],
  });
  return chosen;
}

async function pickCategories(catalog, title = '') {
  const present = CATEGORY_ORDER.filter((c) => catalog.skills.some((s) => s.category === c));
  const chosen = await multiselect({
    title,
    message: '¿Qué tipo de desarrollo te interesa?',
    options: present.map((c) => ({
      value: c,
      label: CATEGORY_LABELS[c],
      description: `${catalog.skills.filter((s) => s.category === c).length} skills`,
    })),
    initial: [],
  });
  return chosen;
}

async function pickTechs({ catalog, categories, root, global, title = '' }) {
  const lock = installedSkills(root, global);
  const options = [];
  for (const category of CATEGORY_ORDER) {
    if (!categories.includes(category)) continue;
    const techs = TECH_ORDER.filter((tech) => catalog.skills.some((s) => s.category === category && s.tech === tech));
    for (const tech of techs) {
      const skills = catalog.skills.filter((s) => s.category === category && s.tech === tech);
      const installed = skills.filter((s) => lock[s.id]).length;
      options.push({
        value: `${category}/${tech}`,
        label: techLabel(tech),
        description: `${skills.length} skill${skills.length === 1 ? '' : 's'} · ${skills.map((s) => s.id).join(', ')}`,
        tag: installed === skills.length ? '· instalada' : installed > 0 ? '· parcial' : '',
      });
    }
  }
  if (options.length === 0) return [];
  const chosen = await multiselect({
    title,
    message: 'Selecciona las skills que quieres instalar',
    options,
    initial: [],
  });
  return chosen;
}

function summaryLines({ global, agentIds, skills }) {
  const techs = [...new Set(skills.map((s) => techLabel(s.tech)))];
  const lines = [];
  lines.push('');
  lines.push(ui.bold('  Resumen de instalación'));
  lines.push('');
  const pad = (label) => ui.gray(label.padEnd(9));
  lines.push(`  ${pad('Alcance')} ${scopeLabel(global)}`);
  lines.push(`  ${pad('Agentes')} ${agentIds.map((a) => AGENT_LABELS[a] || a).join(', ')}`);
  lines.push(`  ${pad('Skills')} ${techs.join(', ')}`);
  lines.push(`  ${pad('Total')} ${skills.length} skill${skills.length === 1 ? '' : 's'}`);
  lines.push('');
  lines.push(ui.gray(`  Lockfile: ${lockPath(process.cwd(), global)}`));
  lines.push('');
  return lines;
}

function printReport(report, skills) {
  const installedIds = new Set(report.installed.map((r) => r.id));
  const groups = new Map();
  for (const skill of skills) {
    if (!installedIds.has(skill.id)) continue;
    const key = techKey(skill);
    groups.set(key, (groups.get(key) || 0) + 1);
  }
  for (const [key, count] of groups) {
    const label = techLabel(key.split('/')[1]);
    const detail = count > 1 ? ui.gray(` (${count} skills)`) : '';
    console.log(`${ui.green('✔')} ${label} ${ui.gray('instalado')}${detail}`);
  }
  for (const skip of report.skipped) {
    console.log(`${ui.yellow('!')} ${skip.id}: ${skip.reason}`);
  }
  for (const warning of report.warnings || []) {
    console.log(`${ui.yellow('!')} ${warning}`);
  }
  const total = report.installed.length;
  if (total > 0) {
    console.log('');
    console.log(ui.bold(`${total} skill${total === 1 ? '' : 's'} instalada${total === 1 ? '' : 's'} correctamente.`));
    console.log('');
    console.log(ui.gray('Ejecuta: npx skills-cloud status'));
    console.log(ui.gray('Reinicia o recarga el agente para que descubra las skills nuevas.'));
  } else {
    console.log(ui.yellow('No se instaló ninguna skill.'));
  }
}

async function installFlow(ctx) {
  const global = await chooseScope({ root: ctx.root, defaultGlobal: true, title: 'Instalar skills' });
  const agentIds = await pickAgents(ctx.root, `Instalar skills · ${scopeLabel(global)}`);
  const categories = await pickCategories(ctx.catalog, 'Instalar skills · Categorías');
  if (categories.length === 0) {
    console.log(ui.yellow('No seleccionaste ninguna categoría.'));
    return pause();
  }
  const categoryNames = categories.map((c) => CATEGORY_LABELS[c]).join(', ');
  const techKeys = await pickTechs({ catalog: ctx.catalog, categories, root: ctx.root, global, title: `Instalar skills · ${categoryNames}` });
  if (techKeys.length === 0) {
    console.log(ui.yellow('No seleccionaste ninguna skill.'));
    return pause();
  }
  const skills = ctx.catalog.skills.filter((s) => techKeys.includes(techKey(s)));

  console.log(summaryLines({ global, agentIds, skills }).join('\n'));
  const answer = await select({
    message: '¿Confirmar instalación?',
    options: [
      { value: 'yes', label: 'Sí, instalar' },
      { value: 'no', label: 'Cancelar' },
    ],
    initial: 'yes',
  });
  if (answer !== 'yes') {
    console.log(ui.gray('Instalación cancelada.'));
    return;
  }

  const report = installer.install({
    catalog: ctx.catalog,
    skills,
    agentIds,
    root: ctx.root,
    global,
    dryRun: false,
    force: false,
  });
  printReport(report, skills);
  return pause();
}

function printStatusTable(rows) {
  const styles = {
    ok: ['ok', ui.green],
    outdated: ['actualizable', ui.yellow],
    modified: ['modificada', ui.yellow],
    missing: ['faltante', ui.red],
    unknown: ['desconocida', ui.gray],
  };
  for (const row of rows) {
    const [text, color] = styles[row.state] || [row.state, ui.gray];
    const badge = color(text.padEnd(14));
    const version = row.version ? `v${row.version}` : 'sin versión';
    const latest = row.latest && row.latest !== row.version ? ui.gray(` → v${row.latest}`) : '';
    console.log(`  ${badge} ${row.id.padEnd(44)} ${version}${latest} ${ui.gray(row.agents.join(','))}`);
  }
}

async function statusFlow(ctx) {
  const global = await chooseScope({ root: ctx.root, onlyWithSkills: true, message: '¿Qué instalación quieres gestionar?', title: 'Ver skills instaladas' });
  if (global === null) {
    console.log(ui.yellow(emptyText()));
    return pause();
  }
  const rows = installer.status({ catalog: ctx.catalog, root: ctx.root, global });
  console.log(`${ui.bold('Skills instaladas')} ${ui.gray(`(${scopeLabel(global).toLowerCase()})`)}`);
  console.log(ui.gray(lockPath(ctx.root, global)));
  console.log('');
  printStatusTable(rows);
  const pending = rows.filter((r) => r.state === 'outdated').length;
  console.log('');
  console.log(pending > 0 ? ui.yellow(`${pending} con actualizaciones. Usa "Actualizar skills".`) : ui.green('Todo actualizado.'));
  return pause();
}

async function upgradeFlow(ctx) {
  const global = await chooseScope({ root: ctx.root, onlyWithSkills: true, message: '¿Qué instalación quieres gestionar?', title: 'Actualizar skills' });
  if (global === null) {
    console.log(ui.yellow(emptyText()));
    return pause();
  }
  const rows = installer.status({ catalog: ctx.catalog, root: ctx.root, global });
  const pending = rows.filter((r) => r.state === 'outdated' || r.state === 'modified');
  if (pending.length === 0) {
    console.log(ui.green('Todo actualizado.'));
    return pause();
  }
  console.log(`${ui.bold('Cambios disponibles')} ${ui.gray(`(${scopeLabel(global).toLowerCase()})`)}`);
  console.log('');
  for (const row of pending) {
    const from = row.version ? `v${row.version}` : 'sin versión';
    const to = row.latest ? `v${row.latest}` : 'sin versión';
    console.log(`  ${ui.yellow('↑')} ${row.id.padEnd(44)} ${from}${from === to ? '' : ui.gray(' →')} ${from === to ? '' : to}`);
  }
  console.log('');

  const answer = await select({
    message: '¿Actualizar estas skills?',
    options: [
      { value: 'yes', label: 'Sí, actualizar' },
      { value: 'no', label: 'Cancelar' },
    ],
    initial: 'yes',
  });
  if (answer !== 'yes') {
    console.log(ui.gray('Actualización cancelada.'));
    return;
  }

  const report = installer.upgrade({ catalog: ctx.catalog, root: ctx.root, global });
  for (const row of report.updated) {
    const from = row.version ? `v${row.version}` : 'sin versión';
    const to = row.newVersion ? `v${row.newVersion}` : 'sin versión';
    console.log(`${ui.green('✔')} ${row.id} ${ui.gray(from === to ? 'actualizada' : `${from} → ${to}`)}`);
  }
  for (const row of report.skipped) {
    console.log(`${ui.yellow('!')} ${row.id}: ${row.reason}`);
  }
  console.log('');
  console.log(ui.bold(`${report.updated.length} skill${report.updated.length === 1 ? '' : 's'} actualizada${report.updated.length === 1 ? '' : 's'}.`));
  return pause();
}

async function removeFlow(ctx) {
  const global = await chooseScope({ root: ctx.root, onlyWithSkills: true, message: '¿Qué instalación quieres gestionar?', title: 'Eliminar skills' });
  if (global === null) {
    console.log(ui.yellow(emptyText()));
    return pause();
  }
  const lock = installedSkills(ctx.root, global);
  const options = Object.entries(lock).map(([id, entry]) => {
    const skill = ctx.catalog.skills.find((s) => s.id === id);
    return {
      value: id,
      label: skill ? techLabel(skill.tech) : id,
      group: skill ? CATEGORY_LABELS[skill.category] : 'Otros',
      description: `${id} · ${entry.targets.map((t) => AGENT_LABELS[t.agent] || t.agent).join(', ')}`,
    };
  });
  const chosen = await multiselect({
    message: '¿Qué skills quieres eliminar?',
    options,
    initial: [],
  });

  const answer = await select({
    message: `¿Eliminar ${chosen.length} skill${chosen.length === 1 ? '' : 's'}?`,
    options: [
      { value: 'yes', label: 'Sí, eliminar' },
      { value: 'no', label: 'Cancelar' },
    ],
    initial: 'yes',
  });
  if (answer !== 'yes') {
    console.log(ui.gray('Eliminación cancelada.'));
    return;
  }

  const report = installer.remove({ catalog: ctx.catalog, refs: chosen, root: ctx.root, global });
  for (const row of report.removed) {
    console.log(`${ui.red('✕')} ${row.id} ${ui.gray(`(${AGENT_LABELS[row.agent] || row.agent})`)}`);
  }
  console.log('');
  console.log(ui.bold(`${report.removed.length} skill${report.removed.length === 1 ? '' : 's'} eliminada${report.removed.length === 1 ? '' : 's'}.`));
  return pause();
}

function menuTitle(ctx) {
  const project = Object.keys(installedSkills(ctx.root, false)).length;
  const global = Object.keys(installedSkills(ctx.root, true)).length;
  const parts = [];
  if (project) parts.push(`${project} en el proyecto`);
  if (global) parts.push(`${global} globales`);
  return parts.length ? `instaladas: ${parts.join(' · ')}` : 'sin skills instaladas';
}

async function runWizard({ root = process.cwd() } = {}) {
  const ctx = { root, catalog: loadCatalog() };

  while (true) {
    const action = await select({
      title: menuTitle(ctx),
      message: '¿Qué quieres hacer?',
      options: [
        {
          value: 'install',
          label: 'Instalar skills',
          description: 'Recomendado · seleccionar e instalar nuevas skills',
        },
        {
          value: 'upgrade',
          label: 'Actualizar skills',
          description: 'Aplicar los cambios del catálogo a lo instalado',
        },
        {
          value: 'status',
          label: 'Ver skills instaladas',
          description: 'Estado, versión y agentes de cada skill',
        },
        {
          value: 'remove',
          label: 'Eliminar skills',
          description: 'Quitar skills de los agentes',
        },
        {
          value: 'exit',
          label: 'Salir',
          description: 'Cerrar el instalador',
        },
      ],
      initial: 'install',
    });

    switch (action) {
      case 'install':
        await installFlow(ctx);
        break;
      case 'upgrade':
        await upgradeFlow(ctx);
        break;
      case 'status':
        await statusFlow(ctx);
        break;
      case 'remove':
        await removeFlow(ctx);
        break;
      default:
        console.log(ui.gray('Hasta luego.'));
        return;
    }
  }
}

module.exports = { runWizard };
