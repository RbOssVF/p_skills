#!/usr/bin/env node
'use strict';

const path = require('path');
const pkg = require('../package.json');
const { ui } = require('../lib/ui');
const { AGENTS, AGENT_IDS, detectAgents, parseAgentList } = require('../lib/agents');
const { loadCatalog, selectSkills, promptOptions } = require('../lib/catalog');
const { readLock, lockPath } = require('../lib/lock');
const installer = require('../lib/installer');
const { multiselect, select, isInteractive, CancelledError } = require('../lib/prompt');
const { runWizard } = require('../lib/wizard');

const HELP = `
${ui.bold('skills-cloud')} ${ui.gray('v' + pkg.version)} — instalador de mi colección de agent skills

${ui.bold('Uso')}
  skills-cloud                     Menú interactivo (instalar, actualizar, ver, eliminar)
  skills-cloud install [refs...]   Instala skills (ids, tecnología o categoría/tecnología)
  skills-cloud list                Lista el catálogo
  skills-cloud status              Estado de las skills instaladas
  skills-cloud upgrade [refs...]   Actualiza lo que cambió en el catálogo
  skills-cloud remove [refs...]    Desinstala skills
  skills-cloud agents              Muestra los agentes y sus rutas

  Alias del binario: pskills

${ui.bold('Opciones')}
  -a, --agents <lista>   pi,opencode,codex,antigravity,claude  (o "agy")
  -s, --skills <lista>   ids o patrones separados por comas
  -g, --global           Instala en el home del usuario en vez del proyecto
  -d, --root <dir>       Raíz del proyecto (por defecto: cwd)
  -y, --yes              No preguntar
      --force            Sobrescribe skills con cambios locales
      --dry-run          Muestra lo que haría sin escribir nada
      --check            (upgrade) Sale con código 1 si hay actualizaciones
      --all              (remove) Elimina todas las skills del lockfile
      --json             Salida en JSON
  -h, --help             Ayuda
  -v, --version          Versión

${ui.bold('Ejemplos')}
  npx skills-cloud
  npx skills-cloud add fastapi python/* -a pi,codex
  npx skills-cloud status
  npx skills-cloud upgrade --check

${ui.bold('Rutas')}
${AGENT_IDS.map((id) => `  ${id.padEnd(12)} ${AGENTS[id].project.padEnd(20)} ${ui.gray('global: ' + AGENTS[id].global)}`).join('\n')}
`;

function parseArgs(argv) {
  const opts = {
    command: null,
    refs: [],
    agents: null,
    skills: null,
    global: false,
    root: process.cwd(),
    yes: false,
    force: false,
    dryRun: false,
    check: false,
    all: false,
    json: false,
    help: false,
    version: false,
  };
  const commands = new Set(['install', 'add', 'list', 'ls', 'status', 'upgrade', 'update', 'remove', 'rm', 'uninstall', 'agents', 'help']);
  const positional = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('-')) {
      const [flag, inline] = arg.split('=');
      const value = () => (inline !== undefined ? inline : argv[++i]);
      switch (flag) {
        case '-h':
        case '--help':
          opts.help = true;
          break;
        case '-v':
        case '--version':
          opts.version = true;
          break;
        case '-a':
        case '--agents':
          opts.agents = value();
          break;
        case '-s':
        case '--skills':
          opts.skills = value();
          break;
        case '-g':
        case '--global':
          opts.global = true;
          break;
        case '-d':
        case '--root':
        case '--dir':
          opts.root = path.resolve(value());
          break;
        case '-y':
        case '--yes':
          opts.yes = true;
          break;
        case '--force':
          opts.force = true;
          break;
        case '--dry-run':
          opts.dryRun = true;
          break;
        case '--check':
          opts.check = true;
          break;
        case '--all':
          opts.all = true;
          break;
        case '--json':
          opts.json = true;
          break;
        default:
          throw new Error(`Opción desconocida: ${arg}`);
      }
    } else {
      positional.push(arg);
    }
  }

  if (positional.length > 0 && commands.has(positional[0])) {
    opts.command = positional.shift();
    if (opts.command === 'add') opts.command = 'install';
    if (opts.command === 'ls') opts.command = 'list';
    if (opts.command === 'update') opts.command = 'upgrade';
    if (opts.command === 'rm' || opts.command === 'uninstall') opts.command = 'remove';
    if (opts.command === 'help') opts.help = true;
  }

  opts.refs = [...positional, ...(opts.skills ? opts.skills.split(',').map((s) => s.trim()).filter(Boolean) : [])];
  return opts;
}

function isInstalled(root, global) {
  const lock = readLock(root, global);
  return new Set(Object.keys(lock.skills));
}

function printVersionChange(row) {
  const from = row.version || 'sin versión';
  const to = row.newVersion || row.latest || 'sin versión';
  return from === to ? '' : ` ${ui.gray(from + ' →')} ${ui.bold(to)}`;
}

async function chooseScope(opts) {
  if (opts.global || opts.yes || opts.agents) return opts.global;
  if (!isInteractive()) return opts.global;
  const scope = await select({
    message: '¿Dónde instalar las skills?',
    options: [
      { value: 'project', label: 'En este proyecto', description: 'rutas como .pi/skills o .agents/skills' },
      { value: 'global', label: 'Global (home del usuario)', description: 'disponibles en todos los proyectos' },
    ],
    initial: 'project',
  });
  return scope === 'global';
}

async function chooseAgents(opts) {
  if (opts.agents) return parseAgentList(opts.agents);
  if (opts.yes) throw new Error('Falta --agents cuando se usa --yes (ej: --agents pi,codex)');
  if (!isInteractive()) throw new Error('Falta --agents (pi,opencode,codex,antigravity,claude)');
  const detected = detectAgents({ root: opts.root });
  const chosen = await multiselect({
    message: '¿Qué agentes usarán las skills?',
    options: AGENT_IDS.map((id) => ({
      value: id,
      label: id,
      description: `${AGENTS[id].project}  ·  global: ${AGENTS[id].global}`,
      tag: detected.includes(id) ? ' · detectado' : '',
    })),
    initial: detected.length > 0 ? detected : ['pi'],
  });
  return chosen;
}

async function chooseSkills(opts, catalog) {
  if (opts.refs.length > 0) {
    const { skills, unknown } = selectSkills(catalog, opts.refs);
    if (unknown.length > 0) {
      throw new Error(`No encontré estas skills: ${unknown.join(', ')}\nUsa "skills-cloud list" para ver el catálogo.`);
    }
    if (skills.length === 0) throw new Error('Ninguna skill coincide con la selección.');
    return skills;
  }
  if (opts.yes) throw new Error('Falta --skills cuando se usa --yes (ej: --skills fastapi,vitest)');
  if (!isInteractive()) throw new Error('Falta --skills (ids, tecnología o categoría/tecnología)');
  const installed = isInstalled(opts.root, opts.global);
  const chosen = await multiselect({
    message: '¿Qué skills quieres instalar?',
    options: promptOptions(catalog, installed),
    initial: [],
  });
  const { skills } = selectSkills(catalog, chosen);
  return skills;
}

function printInstallReport(report, opts) {
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  for (const id of report.installed) {
    const version = id.version ? ui.gray(`v${id.version}`) : ui.gray('sin versión');
    console.log(`${ui.green('✓')} ${ui.bold(id.id)} ${version} → ${id.paths.join(', ')}`);
  }
  for (const skip of report.skipped) {
    console.log(`${ui.yellow('!')} ${skip.id} (${skip.agent}): ${skip.reason}`);
  }
  if (opts.dryRun) console.log(ui.yellow('dry-run: no se escribió nada'));
  else if (report.lockFile) console.log(ui.gray(`lockfile: ${report.lockFile}`));
}

async function cmdInstall(opts) {
  const catalog = loadCatalog();
  const global = await chooseScope(opts);
  opts.global = global;
  const agentIds = await chooseAgents(opts);
  const skills = await chooseSkills({ ...opts, global }, catalog);
  const report = installer.install({
    catalog,
    skills,
    agentIds,
    root: opts.root,
    global,
    dryRun: opts.dryRun,
    force: opts.force,
  });
  printInstallReport(report, opts);
  if (!opts.dryRun && report.installed.length > 0) {
    console.log(ui.gray('Reinicia o recarga el agente para que descubra las skills nuevas.'));
  }
}

function cmdList(opts) {
  const catalog = loadCatalog();
  if (opts.json) {
    console.log(JSON.stringify(catalog.skills, null, 2));
    return;
  }
  const installed = isInstalled(opts.root, opts.global);
  let lastGroup = '';
  for (const skill of catalog.skills) {
    const group = `${skill.category}/${skill.tech}`;
    if (group !== lastGroup) {
      console.log(`\n${ui.bold(group)}`);
      lastGroup = group;
    }
    const mark = installed.has(skill.id) ? ui.green('●') : ui.gray('○');
    const version = skill.version ? ui.gray(`v${skill.version}`) : '';
    console.log(`  ${mark} ${skill.id.padEnd(48)} ${version}`);
  }
  console.log(`\n${catalog.skills.length} skills · ${ui.gray('● instalada · ○ disponible')}`);
}

function stateBadge(state) {
  const label = {
    ok: ['ok', ui.green],
    outdated: ['actualizable', ui.yellow],
    modified: ['modificada', ui.yellow],
    missing: ['faltante', ui.red],
    unknown: ['desconocida', ui.gray],
  }[state] || ['desconocida', ui.gray];
  return label[1](label[0].padEnd(14));
}

function cmdStatus(opts) {
  const catalog = loadCatalog();
  const rows = installer.status({ catalog, root: opts.root, global: opts.global });
  if (opts.json) {
    console.log(JSON.stringify(rows, null, 2));
    return;
  }
  if (rows.length === 0) {
    console.log(ui.gray(`No hay skills instaladas (lockfile: ${lockPath(opts.root, opts.global)})`));
    return;
  }
  console.log(ui.bold('Skills instaladas'));
  console.log(ui.gray(lockPath(opts.root, opts.global)));
  console.log('');
  for (const row of rows) {
    const version = row.version ? `v${row.version}` : 'sin versión';
    const latest = row.latest && row.latest !== row.version ? ui.gray(` → v${row.latest}`) : '';
    console.log(`${stateBadge(row.state)} ${row.id.padEnd(44)} ${version}${latest} ${ui.gray(row.agents.join(','))}`);
  }
  const pending = rows.filter((r) => r.state === 'outdated').length;
  console.log('');
  console.log(pending > 0 ? ui.yellow(`${pending} skill(s) con actualizaciones. Ejecuta: skills-cloud upgrade`) : ui.green('Todo actualizado.'));
}

function pendingUpdates(report) {
  return [...(report.updated || []), ...(report.skipped || [])].some((row) => row.updated);
}

function cmdUpgrade(opts) {
  const catalog = loadCatalog();
  const dryRun = opts.dryRun || opts.check;
  const report = installer.upgrade({
    catalog,
    refs: opts.refs,
    root: opts.root,
    global: opts.global,
    dryRun,
    force: opts.force,
  });
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
    if (opts.check && pendingUpdates(report)) process.exitCode = 1;
    return;
  }
  for (const row of report.updated) {
    const tag = row.restored ? ui.gray('(restaurada)') : '';
    console.log(`${ui.green('↑')} ${ui.bold(row.id)}${printVersionChange(row)} ${tag} ${ui.gray(`(${row.agents.join(',')})`)}`);
  }
  for (const row of report.skipped) {
    console.log(`${ui.yellow('!')} ${row.id}: ${row.reason}`);
  }
  for (const row of report.unknown) {
    console.log(`${ui.gray('?')} ${row.id}: ya no está en el catálogo`);
  }
  if (report.updated.length === 0) {
    if (report.skipped.length > 0) {
      console.log(ui.yellow(`${report.skipped.length} skill(s) omitida(s) por cambios locales.`));
    } else {
      console.log(ui.green('Todo actualizado.'));
    }
  } else {
    console.log(ui.gray(`${report.updated.length} skill(s) ${dryRun ? 'se actualizarían' : 'actualizada(s)'}.`));
  }
  if (opts.check && pendingUpdates(report)) process.exitCode = 1;
}

function cmdRemove(opts) {
  const catalog = loadCatalog();
  if (!opts.all && opts.refs.length === 0) {
    throw new Error('Indica qué skills eliminar (ids o patrones) o usa --all. Las skills instaladas están en "skills-cloud status".');
  }
  const agentIds = opts.agents ? parseAgentList(opts.agents) : null;
  const report = installer.remove({
    catalog,
    refs: opts.all ? ['*'] : opts.refs,
    agentIds,
    root: opts.root,
    global: opts.global,
    dryRun: opts.dryRun,
  });
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  if (report.removed.length === 0) {
    console.log(ui.yellow('No se eliminó nada (¿la skill estaba instalada?).'));
    return;
  }
  for (const row of report.removed) {
    console.log(`${ui.red('✕')} ${ui.bold(row.id)} ${ui.gray(`(${row.agent})`)} ${row.path}`);
  }
  if (opts.dryRun) console.log(ui.yellow('dry-run: no se escribió nada'));
}

function cmdAgents(opts) {
  if (opts.json) {
    console.log(JSON.stringify(AGENTS, null, 2));
    return;
  }
  for (const id of AGENT_IDS) {
    const def = AGENTS[id];
    console.log(`${ui.bold(id.padEnd(12))} proyecto: ${def.project.padEnd(20)} global: ${def.global}`);
  }
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(ui.red(err.message));
    console.error(ui.gray('Usa "skills-cloud --help" para ver las opciones.'));
    process.exitCode = 1;
    return;
  }

  if (opts.version) {
    console.log(pkg.version);
    return;
  }
  if (opts.help) {
    console.log(HELP);
    return;
  }

  try {
    switch (opts.command) {
      case null:
        if (!isInteractive() && !opts.yes && !opts.agents && !opts.skills && opts.refs.length === 0) {
          console.log(HELP);
          break;
        }
        if (isInteractive() && !opts.yes && !opts.agents && !opts.skills && opts.refs.length === 0) {
          await runWizard({ root: opts.root });
        } else {
          await cmdInstall(opts);
        }
        break;
      case 'install':
        await cmdInstall(opts);
        break;
      case 'list':
        cmdList(opts);
        break;
      case 'status':
        cmdStatus(opts);
        break;
      case 'upgrade':
        cmdUpgrade(opts);
        break;
      case 'remove':
        cmdRemove(opts);
        break;
      case 'agents':
        cmdAgents(opts);
        break;
      default:
        console.log(HELP);
    }
  } catch (err) {
    if (err instanceof CancelledError) {
      console.log(ui.gray('Cancelado.'));
      return;
    }
    console.error(ui.red('Error: ') + err.message);
    process.exitCode = 1;
  }
}

main();
