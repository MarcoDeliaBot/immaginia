import { chiave, firmaColonna } from './schema-catalogo.mjs';

// Small, explicit parser for the DDL dialect present in this repository.
// It keeps quoted identifier case, strings, nested expressions and source offsets.
const lex = (sql) => [...sql.matchAll(/--[^\n]*|\/\*[\s\S]*?\*\/|"(?:""|[^"])*"|'(?:''|[^'])*'|[A-Za-z_][\w$]*|\d+(?:\.\d+)?|::|[^\s]/g)]
  .filter((m) => !m[0].startsWith('--') && !m[0].startsWith('/*')).map((m) => ({ text: m[0], at: m.index }));
const word = (t) => t?.text.toUpperCase();
const ident = (t) => t.text.startsWith('"') ? t.text.slice(1, -1).replace(/""/g, '"') : t.text.toLowerCase();
const cut = new Set(['NOT', 'NULL', 'DEFAULT', 'PRIMARY', 'UNIQUE', 'REFERENCES', 'CHECK', 'CONSTRAINT', 'GENERATED']);
const typeName = (s) => ({ int: 'integer', int4: 'integer', int8: 'bigint', bool: 'boolean', serial: 'integer', bigserial: 'bigint', timestamp: 'timestamp without time zone', timestamptz: 'timestamp with time zone', varchar: 'character varying' }[s] ?? s);

function definition(tokens, table, statement) {
  const name = ident(tokens[0]);
  let end = 1;
  while (end < tokens.length && !cut.has(word(tokens[end]))) end++;
  const declaredType = tokens.slice(1, end).map((t) => t.text.toLowerCase()).join(' ');
  const text = tokens.map((t) => t.text).join(' ');
  const primary = /\bPRIMARY KEY\b/i.test(text);
  let def = null;
  const d = tokens.findIndex((t) => word(t) === 'DEFAULT');
  if (d >= 0) {
    let stop = d + 1;
    let depth = 0;
    while (stop < tokens.length) {
      if (depth === 0 && stop > d + 1 && cut.has(word(tokens[stop]))) break;
      if (tokens[stop].text === '(') depth++;
      if (tokens[stop].text === ')') depth--;
      stop++;
    }
    def = statement.sql.slice(tokens[d + 1].at, tokens[stop - 1].at + tokens[stop - 1].text.length).trim();
  }
  if (/^(big)?serial$/.test(declaredType)) def = `nextval('${table}_${name}_seq'::regclass)`;
  return { schema: 'public', table, name, type: typeName(declaredType), declaredType,
    nullable: !primary && !/\bNOT NULL\b/i.test(text) && !/serial$/.test(declaredType), default: def,
    constraints: text.slice(tokens[0].text.length).trim(), primary,
    parent: statement.parent, file: statement.file,
    line: statement.line + statement.sql.slice(0, tokens[0].at).split('\n').length - 1, owner: statement.owner };
}

export function analizza(statement) {
  const tokens = lex(statement.sql);
  const actions = [];
  for (let i = 0; i < tokens.length; i++) {
    if (word(tokens[i]) === 'CREATE' && word(tokens[i + 1]) === 'TABLE') {
      let p = i + 2;
      const guarded = word(tokens[p]) === 'IF';
      if (guarded) p += 3;
      const table = ident(tokens[p++]);
      if (tokens[p]?.text !== '(') throw new Error(`CREATE TABLE non gestito: ${statement.file}:${statement.line}`);
      p++;
      const pieces = [];
      let start = p, depth = 0;
      for (; p < tokens.length; p++) {
        if ((tokens[p].text === ',' || tokens[p].text === ')') && depth === 0) {
          pieces.push(tokens.slice(start, p)); start = p + 1;
          if (tokens[p].text === ')') break;
        }
        if (tokens[p].text === '(') depth++;
        if (tokens[p].text === ')') depth--;
      }
      const columns = pieces.filter((part) => part.length && !['CONSTRAINT', 'PRIMARY', 'UNIQUE', 'FOREIGN', 'CHECK'].includes(word(part[0]))).map((part) => definition(part, table, statement));
      for (const part of pieces.filter((part) => part.some((t) => word(t) === 'PRIMARY'))) {
        const startKey = part.findIndex((t) => t.text === '(');
        if (startKey >= 0) for (const token of part.slice(startKey + 1).filter((t) => t.text !== ',' && t.text !== ')')) {
          const column = columns.find((c) => c.name === ident(token));
          if (column) { column.nullable = false; column.primary = true; }
        }
      }
      actions.push({ kind: 'create', table, guarded, columns }); i = p;
    } else if (word(tokens[i]) === 'ALTER' && word(tokens[i + 1]) === 'TABLE') {
      let p = i + 2;
      const table = ident(tokens[p++]);
      if (word(tokens[p]) === 'ADD' && word(tokens[p + 1]) === 'COLUMN') {
        p += 2;
        const guarded = word(tokens[p]) === 'IF' || /^\s*DO\b/i.test(statement.sql);
        if (word(tokens[p]) === 'IF') p += 3;
        let stop = p;
        while (stop < tokens.length && tokens[stop].text !== ';') stop++;
        actions.push({ kind: 'add', table, guarded, columns: [definition(tokens.slice(p, stop), table, statement)] });
        i = stop;
      } else if (word(tokens[p]) === 'ALTER' && word(tokens[p + 1]) === 'COLUMN' && word(tokens[p + 3]) === 'SET' && word(tokens[p + 4]) === 'NOT') {
        actions.push({ kind: 'notNull', table, column: ident(tokens[p + 2]) });
      }
    }
  }
  return actions;
}

export function mappaStatica(statements) {
  const tables = new Map();
  const columns = new Map();
  const declarations = [];
  const dependencies = [];
  const failures = [];
  for (const s of statements) for (const a of analizza(s)) {
    declarations.push(...(a.columns ?? []));
    if (a.kind === 'create') {
      if (tables.has(a.table)) {
        if (!a.guarded) failures.push({ file: s.file, line: s.line, error: `table ${a.table} already exists` });
      } else {
        tables.set(a.table, { schema: 'public', name: a.table, parent: s.parent });
        for (const c of a.columns) columns.set(chiave(c), { ...c });
      }
    } else {
      const creator = tables.get(a.table);
      if (!creator) { failures.push({ file: s.file, line: s.line, error: `relation ${a.table} does not exist` }); continue; }
      dependencies.push({ parent: s.parent, requires: creator.parent, table: a.table, file: s.file, line: s.line });
      if (a.kind === 'notNull') { const c = columns.get(`public.${a.table}.${a.column}`); if (c) c.nullable = false; }
      for (const c of a.columns ?? []) {
        if (!columns.has(chiave(c))) columns.set(chiave(c), { ...c });
        else if (!a.guarded) failures.push({ file: s.file, line: s.line, error: `column ${chiave(c)} already exists` });
      }
    }
  }
  const groups = new Map();
  for (const c of declarations) { const key = chiave(c); groups.set(key, [...(groups.get(key) ?? []), c]); }
  const ownership = [...groups].map(([column, parents]) => ({ column, parents, multiple: new Set(parents.map((p) => p.parent)).size > 1, conflict: new Set(parents.map(firmaColonna)).size > 1 })).sort((a, b) => a.column.localeCompare(b.column));
  return { tables: [...tables.values()], columns: [...columns.values()].sort((a, b) => chiave(a).localeCompare(chiave(b))), declarations, ownership, dependencies, failures };
}
