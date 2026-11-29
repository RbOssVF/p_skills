'use strict';

const readline = require('readline');
const { ui, width, truncate } = require('./ui');

class CancelledError extends Error {
  constructor() {
    super('Operación cancelada');
    this.name = 'CancelledError';
  }
}

function isInteractive() {
  return Boolean(process.stdin.isTTY && process.stdout.isTTY);
}

class Screen {
  constructor() {
    this.lines = 0;
  }
  draw(text) {
    let out = '';
    if (this.lines > 0) out += `\x1b[${this.lines}A`;
    out += '\r' + ui.eraseDown + text;
    process.stdout.write(out);
    this.lines = text.split('\n').length - 1;
  }
  clear() {
    if (this.lines > 0) process.stdout.write(`\x1b[${this.lines}A\r${ui.eraseDown}`);
    this.lines = 0;
  }
}

function rawSession(handle) {
  readline.emitKeypressEvents(process.stdin);
  if (process.stdin.isTTY) process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdout.write(ui.hideCursor);
  process.stdin.on('keypress', handle);
  return () => {
    process.stdin.removeListener('keypress', handle);
    process.stdout.write(ui.showCursor);
    if (process.stdin.isTTY) process.stdin.setRawMode(false);
    process.stdin.pause();
  };
}

function buildRows(options, filter, selected) {
  const f = filter.trim().toLowerCase();
  const visible = options.filter((o) => {
    if (!f) return true;
    return `${o.value} ${o.label} ${o.group || ''} ${o.description || ''}`.toLowerCase().includes(f);
  });
  const rows = [];
  let lastGroup;
  for (const option of visible) {
    if (option.group && option.group !== lastGroup) {
      rows.push({ type: 'group', group: option.group, options: visible.filter((o) => o.group === option.group) });
      lastGroup = option.group;
    }
    rows.push({ type: 'option', option });
  }
  return rows;
}

function renderMultiselect({ message, rows, cursor, selected, filter, total, extra }) {
  const w = width();
  const out = [];
  const count = selected.size;
  out.push(`${ui.cyan('?')} ${ui.bold(message)} ${ui.gray(`(${count}/${total})`)}`);
  if (filter !== null) {
    out.push(`  ${ui.gray('filtrar:')} ${filter || ui.gray('escribe para filtrar…')}`);
  }
  out.push(
    `  ${ui.gray('↑/↓ mover · espacio marcar · ctrl+a todo · ctrl+n nada · enter confirmar · esc cancelar')}`,
  );
  if (rows.length === 0) {
    out.push(`  ${ui.yellow('Sin resultados')}`);
  }
  rows.forEach((row, i) => {
    const active = i === cursor;
    const pointer = active ? ui.cyan('❯') : ' ';
    if (row.type === 'group') {
      const all = row.options.every((o) => selected.has(o.value));
      const some = !all && row.options.some((o) => selected.has(o.value));
      const mark = all ? ui.green('◉') : some ? ui.yellow('◐') : ui.gray('○');
      const label = active ? ui.bold(row.group) : ui.bold(row.group);
      out.push(`${pointer} ${mark} ${label} ${ui.gray(`(${row.options.length})`)}`);
      return;
    }
    const { option } = row;
    const isSelected = selected.has(option.value);
    const label = isSelected ? ui.green(option.label) : active ? ui.bold(option.label) : option.label;
    const desc = option.description ? `  ${ui.gray(truncate(option.description, Math.max(10, w - 22 - option.label.length)))}` : '';
    const tag = option.tag ? ` ${option.tag}` : '';
    out.push(`  ${pointer} ${isSelected ? ui.green('●') : ui.gray('○')} ${label}${desc}${tag}`);
  });
  if (extra) out.push(...extra);
  return out.join('\n') + '\n';
}

async function multiselect({ message, options, initial = [], filterable = true, single = false }) {
  if (!isInteractive()) {
    throw new Error(`La selección interactiva necesita una terminal. Usa flags para "${message}".`);
  }
  const selected = new Set(initial);
  let filter = filterable ? '' : null;
  let cursor = 0;
  let rows = buildRows(options, filter || '', selected);
  const screen = new Screen();

  return new Promise((resolve, reject) => {
    const firstOptionIndex = () => rows.findIndex((r) => r.type === 'option');
    cursor = Math.max(0, firstOptionIndex());
    if (initial.length) {
      const idx = rows.findIndex((r) => r.type === 'option' && r.option.value === initial[0]);
      if (idx >= 0) cursor = idx;
    }

    const paint = () => {
      rows = buildRows(options, filter || '', selected);
      if (cursor >= rows.length) cursor = Math.max(0, rows.length - 1);
      const text = renderMultiselect({
        message,
        rows,
        cursor,
        selected,
        filter,
        total: options.length,
      });
      screen.draw(text);
    };

    const stop = (fn, value) => {
      cleanup();
      screen.clear();
      if (value !== undefined) {
        const labels = Array.isArray(value)
          ? value.map((v) => options.find((o) => o.value === v)?.label || v).join(', ')
          : value;
        process.stdout.write(`${ui.green('✔')} ${message} ${ui.bold(labels)}\n`);
      }
      fn(value);
    };

    const onKey = (str, key = {}) => {
      const name = key.name;
      if (key.ctrl && name === 'c') return stop(reject, new CancelledError());
      if (name === 'escape') return stop(reject, new CancelledError());
      if (name === 'return' || name === 'enter') {
        if (single) {
          const row = rows[cursor];
          if (!row || row.type !== 'option') return;
          return stop(resolve, [row.option.value]);
        }
        if (selected.size === 0) return;
        return stop(resolve, [...selected]);
      }
      if (name === 'up' || name === 'k') {
        cursor = (cursor - 1 + rows.length) % Math.max(1, rows.length);
        return paint();
      }
      if (name === 'down' || name === 'j') {
        cursor = (cursor + 1) % Math.max(1, rows.length);
        return paint();
      }
      if (name === 'space') {
        const row = rows[cursor];
        if (!row) return;
        if (row.type === 'group') {
          const all = row.options.every((o) => selected.has(o.value));
          for (const o of row.options) all ? selected.delete(o.value) : selected.add(o.value);
        } else {
          const v = row.option.value;
          selected.has(v) ? selected.delete(v) : selected.add(v);
        }
        return paint();
      }
      if (key.ctrl && name === 'a') {
        for (const row of rows) {
          if (row.type === 'group') row.options.forEach((o) => selected.add(o.value));
          else selected.add(row.option.value);
        }
        return paint();
      }
      if (key.ctrl && name === 'n') {
        for (const row of rows) {
          if (row.type === 'group') row.options.forEach((o) => selected.delete(o.value));
          else selected.delete(row.option.value);
        }
        return paint();
      }
      if (name === 'backspace' && filter !== null) {
        filter = filter.slice(0, -1);
        cursor = 0;
        return paint();
      }
      if (filter !== null && str && !key.ctrl && !key.meta && str.length === 1 && str >= ' ') {
        filter += str;
        cursor = 0;
        return paint();
      }
    };

    const cleanup = rawSession(onKey);
    paint();
  });
}

async function select({ message, options, initial }) {
  const values = await multiselect({ message, options, initial: initial ? [initial] : [], filterable: false, single: true });
  return values[0];
}

module.exports = { multiselect, select, isInteractive, CancelledError };
