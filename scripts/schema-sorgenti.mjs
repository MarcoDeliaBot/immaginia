import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import ts from 'typescript';

export const sorgenti = [
  ['B', 'src/lib/server/admin-migrations.ts'],
  ['C', 'src/db/ensure-product-tables.ts'],
  ['altro', 'src/lib/rate-limit-store-pg.ts'],
  ['altro', 'src/lib/server/admin-feedback.ts'],
];
export const leggi = (root, file) => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
export const ddl = (s) => /\b(?:CREATE|ALTER|DROP)\s+(?:OR\s+REPLACE\s+)?(?:UNIQUE\s+)?(?:TABLE|INDEX|SCHEMA|FUNCTION|TRIGGER|SEQUENCE)\b/i.test(s);
export const compatta = (s) => s.replace(/\s+/g, ' ').trim();

export function migrazioni(root) {
  const journal = JSON.parse(leggi(root, 'drizzle/meta/_journal.json'));
  if (journal.dialect !== 'postgresql' || !Array.isArray(journal.entries)) throw new Error('Journal PostgreSQL non valido');
  const tags = new Set();
  let previousWhen = -1;
  for (const [i, e] of journal.entries.entries()) {
    if (e.idx !== i || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(e.tag) || tags.has(e.tag)
      || !Number.isSafeInteger(e.when) || e.when <= previousWhen) throw new Error('Journal non ordinato, duplicato o percorso non valido');
    tags.add(e.tag);
    previousWhen = e.when;
  }
  return journal.entries.map((entry) => {
    const file = `drizzle/${entry.tag}.sql`;
    // Drizzle hashes the physical file bytes, including CRLF. Do not normalize the hash.
    const bytes = fs.readFileSync(path.join(root, file));
    const source = bytes.toString('utf8');
    let offset = 0;
    const statements = source.split('--> statement-breakpoint').flatMap((sql) => {
      const line = source.slice(0, offset + sql.search(/\S|$/)).split('\n').length;
      offset += sql.length + '--> statement-breakpoint'.length;
      return sql.trim() ? [{ parent: 'A', file, line, sql: sql.trim(), owner: entry.tag }] : [];
    });
    return { ...entry, hash: createHash('sha256').update(bytes).digest('hex'), statements };
  });
}

// AST traversal excludes comments and expands literal for-of lists (the seven user fields).
// Dynamic data statements are outside the static DDL map; any dynamic DDL fails closed.
export function estraiTs(source, file, parent) {
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const found = [];
  const literal = (n, env) => {
    if (ts.isStringLiteralLike(n)) return n.text;
    if (ts.isIdentifier(n) && n.text in env) return env[n.text];
    if (ts.isTemplateExpression(n)) {
      let value = n.head.text;
      for (const s of n.templateSpans) {
        const part = literal(s.expression, env);
        if (part === undefined) return undefined;
        value += part + s.literal.text;
      }
      return value;
    }
  };
  const visit = (n, env = {}, owner = '') => {
    if (ts.isVariableDeclaration(n) && n.initializer && ts.isArrowFunction(n.initializer)) owner = n.name.getText(ast);
    if (ts.isFunctionDeclaration(n)) owner = n.name?.text ?? owner;
    if (ts.isForOfStatement(n) && ts.isArrayLiteralExpression(n.expression)) {
      const name = n.initializer.declarations?.[0]?.name.getText(ast);
      if (name) {
        for (const element of n.expression.elements) {
          const value = literal(element, env);
          if (value === undefined) throw new Error(`Nonliteral loop: ${file}`);
          visit(n.statement, { ...env, [name]: value }, owner);
        }
        return;
      }
    }
    let template;
    if (ts.isTaggedTemplateExpression(n) && n.tag.getText(ast) === 'sql') template = n.template;
    if (ts.isCallExpression(n) && n.expression.getText(ast) === 'sql.raw') template = n.arguments[0];
    if (template) {
      const sql = literal(template, env);
      if (sql !== undefined && ddl(sql)) found.push({ parent, file, line: ast.getLineAndCharacterOfPosition(template.getStart(ast)).line + 1, sql, owner });
      if (sql === undefined && ddl(template.getText(ast))) throw new Error(`Dynamic DDL not resolved: ${file}:${template.pos}`);
      return;
    }
    ts.forEachChild(n, (child) => visit(child, env, owner));
  };
  visit(ast);
  return found;
}

export function inventario(root) {
  const migrations = migrazioni(root);
  const statements = migrations.flatMap((m) => m.statements);
  for (const [parent, file] of sorgenti) statements.push(...estraiTs(leggi(root, file), file, parent));
  // Refuse new DDL creators instead of silently returning an incomplete map.
  const scan = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => {
    const name = `${dir}/${e.name}`;
    return e.isDirectory() ? scan(name) : /\.tsx?$/.test(name) && ddl(leggi(root, name)) ? [name] : [];
  });
  const unlisted = scan('src').filter((f) => !sorgenti.some(([, known]) => known === f) && estraiTs(leggi(root, f), f, 'altro').length);
  if (unlisted.length) throw new Error(`Creatori DDL non censiti: ${unlisted.join(', ')}`);
  return { migrations, statements };
}
