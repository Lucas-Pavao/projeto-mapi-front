import { describe, expect, it } from 'vitest';

/**
 * Prompt de 01/12/2026, seção 3.4: nada de repetição (`map`) direto dentro de <tbody> sem um <tr> estável. No canvas isso
 * quebrava as linhas; no React está certo hoje, e este teste segura quando as tabelas (Dados, Relatório) mudarem de visual.
 * Lê o código-fonte: o `.map(` mais externo de cada <tbody> precisa devolver `<tr key=` (direto ou depois de um `return (`).
 */
const fontes = import.meta.glob('/src/**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const problemas = (nome: string, src: string): string[] => {
  const out: string[] = [];
  for (const m of src.matchAll(/<tbody[^>]*>([\s\S]*?)<\/tbody>/g)) {
    const corpo = m[1];
    // só o map mais externo (o que gera as linhas); maps de células dentro de um <tr> são legítimos
    const mm = corpo.match(/\.map\(\s*\(?[^)]*\)?\s*=>\s*(\{[\s\S]{0,400}?return\s*\(?\s*)?([\s\S]{0,80})/);
    if (!mm) continue;
    const devolve = mm[2].trimStart();
    if (!/^(\(\s*)?<tr\s[^>]*key=/.test(devolve) && !/^\w+\s*&&\s*\(\s*<tr\s[^>]*key=/.test(devolve)) {
      out.push(`${nome}: ${devolve.slice(0, 60).replace(/\s+/g, ' ')}`);
    }
  }
  return out;
};

describe('tabelas: map dentro de <tbody> sempre com <tr key>', () => {
  it('nenhuma ocorrência fora do padrão', () => {
    const todas = Object.entries(fontes).filter(([n]) => !n.includes('.test.')).flatMap(([n, s]) => problemas(n, s));
    expect(todas).toEqual([]);
  });
  it('o verificador pega o caso errado', () => {
    expect(problemas('x.tsx', '<tbody>{rows.map((r) => <td>{r}</td>)}</tbody>')).toHaveLength(1);
    expect(problemas('x.tsx', '<tbody>{rows.map((r) => <tr key={r.id}><td /></tr>)}</tbody>')).toHaveLength(0);
  });
});
