// Contraste dos pares de tokens nos dois temas (DESIGN.md: "Todos os pares passam AA nos dois temas").
// Uso: node tools/contrast.mjs   → sai com código 1 se algum par falhar.
// Texto: 4,5:1 (WCAG AA). Borda e elemento gráfico: 3:1 (WCAG 1.4.11).
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/theme.css', import.meta.url), 'utf8');

function bloco(seletorInicial) {
  const i = css.indexOf(seletorInicial);
  if (i < 0) throw new Error(`bloco não achado: ${seletorInicial}`);
  const corpo = css.slice(css.indexOf('{', i) + 1, css.indexOf('}', i));
  const vars = {};
  for (const m of corpo.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) vars[m[1]] = m[2];
  return vars;
}

const claro = bloco(':root,\n:root[data-theme="light"]');
const escuro = { ...claro, ...bloco(':root[data-theme="dark"]') };

const lum = (hex) => {
  const c = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const razao = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const TEXTO = 4.5;
const GRAFICO = 3;
const pares = [
  ['foreground', 'background', TEXTO], ['foreground', 'card', TEXTO], ['foreground', 'muted', TEXTO],
  ['muted-foreground', 'background', TEXTO], ['muted-foreground', 'card', TEXTO], ['muted-foreground', 'muted', TEXTO],
  ['primary', 'card', TEXTO], ['primary-foreground', 'primary', TEXTO], ['on-shell-active', 'shell-active', TEXTO],
  ['muted-foreground', 'shell', TEXTO], ['on-sand', 'sand', TEXTO],
  ['destructive', 'card', TEXTO], ['success', 'card', TEXTO], ['warning', 'card', TEXTO], ['info', 'card', TEXTO], ['info', 'muted', TEXTO],
  ['risk-low-text', 'muted', TEXTO], ['risk-moderate-text', 'background', TEXTO], ['risk-high-text', 'background', TEXTO],
  ['risk-low-text', 'card', TEXTO], ['risk-moderate-text', 'card', TEXTO], ['risk-high-text', 'card', TEXTO], ['risk-unknown-text', 'card', TEXTO],
  ['risk-low-text', 'muted', TEXTO], ['risk-moderate-text', 'muted', TEXTO], ['risk-high-text', 'muted', TEXTO], ['risk-unknown-text', 'muted', TEXTO],
  ['on-risk-low', 'risk-low', TEXTO], ['on-risk-moderate', 'risk-moderate', TEXTO], ['on-risk-high', 'risk-high', TEXTO], ['on-risk-unknown', 'risk-unknown', TEXTO],
  ['risk-low-edge', 'card', GRAFICO], ['risk-moderate-edge', 'card', GRAFICO], ['risk-high-edge', 'card', GRAFICO], ['risk-unknown-edge', 'card', GRAFICO],
  ['input', 'card', GRAFICO], ['ring', 'card', GRAFICO], ['ring', 'background', GRAFICO],
  ['grad-a', 'card', GRAFICO], ['grad-b', 'card', GRAFICO], ['teal', 'card', GRAFICO], ['water', 'card', GRAFICO],
];

let falhas = 0;
for (const [nome, vars] of [['claro', claro], ['escuro', escuro]]) {
  for (const [fg, bg, min] of pares) {
    if (!vars[fg] || !vars[bg]) { console.log(`?  ${nome}: ${fg} / ${bg} sem valor hex`); falhas++; continue; }
    const r = razao(vars[fg], vars[bg]);
    if (r < min) { falhas++; console.log(`✗  ${nome}: ${fg} ${vars[fg]} sobre ${bg} ${vars[bg]} = ${r.toFixed(2)} (mínimo ${min})`); }
  }
}
console.log(falhas ? `${falhas} par(es) abaixo do mínimo` : `ok: ${pares.length} pares nos dois temas`);
process.exit(falhas ? 1 : 0);
