'use strict';

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;

const wrap = (code) => (text) => (useColor ? `\x1b[${code}m${text}\x1b[0m` : String(text));

const ui = {
  bold: wrap('1'),
  dim: wrap('2'),
  red: wrap('31'),
  green: wrap('32'),
  yellow: wrap('33'),
  blue: wrap('34'),
  magenta: wrap('35'),
  cyan: wrap('36'),
  gray: wrap('90'),
  inverse: wrap('7'),
  clearLine: '\x1b[2K',
  eraseDown: '\x1b[0J',
  hideCursor: '\x1b[?25l',
  showCursor: '\x1b[?25h',
};

function width() {
  return Math.max(60, Math.min(process.stdout.columns || 100, 140));
}

function truncate(text, max) {
  if (max <= 1) return '';
  const plain = text.replace(/\x1b\[[0-9;]*m/g, '');
  if (plain.length <= max) return text;
  return text.slice(0, Math.max(0, max - 1)) + '…';
}

function line(text = '') {
  process.stdout.write(text + '\n');
}

function symbol(ok) {
  return ok ? ui.green('●') : ui.gray('○');
}

function badge(text, color = ui.gray) {
  return color(`[${text}]`);
}

module.exports = { ui, width, truncate, line, symbol, badge };
