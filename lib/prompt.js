'use strict';

const readline = require('readline');
const { ui } = require('./ui');

class CancelledError extends Error {
  constructor() {
    super('Operación cancelada');
    this.name = 'CancelledError';
  }
}

function isInteractive() {
  return Boolean(process.stdin.isTTY && process.stdout.isTTY);
}

function terminalSize() {
  return {
    width: Math.max(50, Math.min(process.stdout.columns || 90, 140)),
    height: Math.max(12, process.stdout.rows || 30),
  };
}

/** Recorta texto con códigos ANSI sin romper el estilo. */
function clip(text, max) {
  let out = '';
  let visible = 0;
  let i = 0;
  while (i < text.length && visible < max) {
    if (text[i] === '\x1b') {
      const seq = text.slice(i).match(/^\x1b\[[0-9;?]*[A-Za-z]/);
      if (seq) {
        out += seq[0];
        i += seq[0].length;
        continue;
      }
    }
    out += text[i++];
    visible++;
  }
  if (i < text.length) out += '…';
  return out + '\x1b[0m';
}

function beginScreen() {
  process.stdout.write('\x1b[?1049h\x1b[H\x1b[2J' + ui.hideCursor);
}

function endScreen() {
  process.stdout.write(ui.showCursor + '\x1b[?1049l');
}

function drawFrame(lines) {
  process.stdout.write('\x1b[H\x1b[2J' + lines.join('\n'));
}

function rawSession(handle) {
  readline.emitKeypressEvents(process.stdin);
  if (process.stdin.isTTY) process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.on('keypress', handle);
  return () => {
    process.stdin.removeListener('keypress', handle);
    if (process.stdin.isTTY) process.stdin.setRawMode(false);
    process.stdin.pause();
  };
}

function buildRows(options, filter) {
  const f = filter.trim().toLowerCase();
  const visible = options.filter((o) => {
    if (!f) return true;
    return `${o.value} ${o.label} ${o.group || ''} ${o.description || ''}`.toLowerCase().includes(f);
  });
  const rows = [];
  let lastGroup;
  for (const option of visible) {
    if (option.group && option.group !== lastGroup) {
      rows.push({
        type: 'group',
        group: option.group,
        options: visible.filter((o) => o.group === option.group),
      });
      lastGroup = option.group;
    }
    rows.push({ type: 'option', option });
  }
  return rows;
}

function mark(state) {
  if (state === 'all') return ui.green('◉');
  if (state === 'some') return ui.yellow('◐');
  return ui.gray('◯');
}

function renderRows(rows, cursor, selected, single, width) {
  return rows.map((row, i) => {
    const active = i === cursor;
    const pointer = active ? ui.cyan('❯') : ' ';
    if (row.type === 'group') {
      const all = row.options.every((o) => selected.has(o.value));
      const some = !all && row.options.some((o) => selected.has(o.value));
      return `${pointer} ${mark(all ? 'all' : some ? 'some' : 'none')} ${ui.bold(clip(row.group, width - 6))} ${ui.gray(`(${row.options.length})`)}`;
    }
    const { option } = row;
    const isSelected = selected.has(option.value);
    const label = isSelected ? ui.green(option.label) : active ? ui.bold(option.label) : option.label;
    const badge = option.tag ? ` ${ui.gray(option.tag)}` : '';
    const labelWidth = (option.label || '').length + (option.tag ? option.tag.length + 1 : 0);
    const space = Math.max(2, 26 - labelWidth);
    const descWidth = Math.max(10, width - 9 - labelWidth - space);
    const desc = option.description ? `${' '.repeat(space)}${ui.gray(clip(option.description, descWidth))}` : '';
    return `${pointer} ${isSelected ? ui.green('◉') : ui.gray('◯')} ${label}${badge}${desc}`;
  });
}

function frame({ title, message, filter, hint, note, rows, cursor, selected, single }) {
  const { width, height } = terminalSize();
  const lines = [];
  lines.push(`${ui.bold('skills-cloud')}${title ? ui.gray('  ·  ' + title) : ''}`);
  lines.push('');
  const counter = single ? '' : ` ${ui.gray(`(${selected.size}/${rows.filter((r) => r.type === 'option').length})`)}`;
  lines.push(`${ui.cyan('?')} ${ui.bold(clip(message, width - 4))}${counter}`);
  if (filter !== null) {
    lines.push(`  ${ui.gray('Buscar:')} ${filter ? clip(filter, width - 14) : ui.gray('escribe para filtrar…')}`);
  } else {
    lines.push('');
  }
  lines.push(`  ${ui.gray(clip(hint, width - 4))}`);
  if (note) lines.push(`  ${ui.yellow(clip(note, width - 4))}`);
  lines.push('');

  const header = lines.length;
  const available = Math.max(3, height - header - 1);
  let start = 0;
  if (rows.length > available) {
    const half = Math.floor(available / 2);
    start = Math.max(0, Math.min(cursor - half, rows.length - available));
  }
  const visibleRows = rows.slice(start, start + available);
  const rendered = renderRows(visibleRows, cursor - start, selected, single, width);
  if (start > 0) rendered.unshift(ui.gray(`  ↑ ${start} más`));
  if (start + available < rows.length) rendered.push(ui.gray(`  ↓ ${rows.length - start - available} más`));
  if (rows.length === 0) rendered.push(`  ${ui.yellow('Sin resultados')}`);
  lines.push(...rendered);
  return lines;
}

async function listPrompt({
  title = '',
  message,
  options,
  initial = [],
  single = false,
  filterable = true,
  hint,
}) {
  if (!isInteractive()) {
    throw new Error(`"${message}" necesita una terminal interactiva. Usa flags en su lugar.`);
  }

  const initialList = Array.isArray(initial) ? initial : initial ? [initial] : [];
  const selected = new Set(single ? [] : initialList);
  let filter = filterable ? '' : null;
  let cursor = Math.max(0, options.length > 0 ? 0 : 0);
  let note = '';
  let rows = buildRows(options, filter || '');
  if (initialList.length) {
    const idx = rows.findIndex((r) => r.type === 'option' && r.option.value === initialList[0]);
    if (idx >= 0) cursor = idx;
  }

  const defaultHint = single
    ? '↑/↓ mover · enter seleccionar · esc cancelar'
    : '↑/↓ mover · espacio marcar · ctrl+a todo · ctrl+n nada · enter confirmar · esc cancelar';

  beginScreen();
  drawFrame(frame({ title, message, filter, hint: hint || defaultHint, note, rows, cursor, selected, single }));

  return new Promise((resolve, reject) => {
    const stop = (fn, value) => {
      cleanup();
      endScreen();
      if (value instanceof Error) return fn(value);
      if (value !== undefined) {
        const answer = single
          ? options.find((o) => o.value === value)?.label || value
          : value.map((v) => options.find((o) => o.value === v)?.label || v).join(', ');
        process.stdout.write(`${ui.green('✔')} ${message} ${ui.bold(answer)}\n`);
      }
      fn(value);
    };

    const repaint = () => {
      rows = buildRows(options, filter || '');
      if (rows.length === 0) cursor = 0;
      else if (cursor >= rows.length) cursor = rows.length - 1;
      drawFrame(frame({ title, message, filter, hint: hint || defaultHint, note, rows, cursor, selected, single }));
    };

    const confirm = () => {
      if (single) {
        const row = rows[cursor];
        if (!row || row.type !== 'option') return;
        return stop(resolve, row.option.value);
      }
      if (selected.size === 0) {
        note = 'Selecciona al menos una opción';
        return repaint();
      }
      return stop(resolve, [...selected]);
    };

    const onKey = (str, key = {}) => {
      const name = key.name;
      const before = note;
      note = '';
      if (key.ctrl && name === 'c') return stop(reject, new CancelledError());
      if (name === 'escape') return stop(reject, new CancelledError());
      if (name === 'return' || name === 'enter') return confirm();
      if (name === 'up' || name === 'k') {
        cursor = rows.length ? (cursor - 1 + rows.length) % rows.length : 0;
        return repaint();
      }
      if (name === 'down' || name === 'j') {
        cursor = rows.length ? (cursor + 1) % rows.length : 0;
        return repaint();
      }
      if (name === 'space' && !single) {
        const row = rows[cursor];
        if (!row) return repaint();
        if (row.type === 'group') {
          const all = row.options.every((o) => selected.has(o.value));
          for (const o of row.options) (all ? selected.delete(o.value) : selected.add(o.value));
        } else {
          const v = row.option.value;
          selected.has(v) ? selected.delete(v) : selected.add(v);
        }
        return repaint();
      }
      if (key.ctrl && name === 'a' && !single) {
        for (const row of rows) {
          if (row.type === 'group') row.options.forEach((o) => selected.add(o.value));
          else selected.add(row.option.value);
        }
        return repaint();
      }
      if (key.ctrl && name === 'n' && !single) {
        for (const row of rows) {
          if (row.type === 'group') row.options.forEach((o) => selected.delete(o.value));
          else selected.delete(row.option.value);
        }
        return repaint();
      }
      if (name === 'backspace' && filter !== null) {
        filter = filter.slice(0, -1);
        cursor = 0;
        return repaint();
      }
      if (filter !== null && str && !key.ctrl && !key.meta && str.length === 1 && str >= ' ') {
        filter += str;
        cursor = 0;
        return repaint();
      }
      if (before) repaint();
    };

    const cleanup = rawSession(onKey);
  });
}

async function multiselect(opts) {
  return listPrompt({ ...opts, single: false });
}

async function select(opts) {
  return listPrompt({ ...opts, single: true, filterable: false });
}

function pause(text = 'Enter para volver al menú') {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(ui.gray(text), () => {
      rl.close();
      resolve();
    });
  });
}

module.exports = { multiselect, select, pause, isInteractive, terminalSize, CancelledError };
