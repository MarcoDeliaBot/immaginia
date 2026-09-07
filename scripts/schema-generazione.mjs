import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { generateDrizzleJson, generateMigration } from 'drizzle-kit/api';
import { leggi } from './schema-sorgenti.mjs';
import { analizza } from './schema-statica.mjs';

export async function generazione(root, latestTag) {
  // This is exactly the snapshot-to-schema diff used by generate, with no config,
  // dotenv, connection URL, pushSchema, or database introspection.
  const file = 'src/db/schema.ts';
  const source = leggi(root, file);
  const schema = await import(pathToFileURL(path.join(root, file)).href);
  const current = generateDrizzleJson(schema);
  const previous = JSON.parse(leggi(root, `drizzle/meta/${latestTag.slice(0, 4)}_snapshot.json`));
  const sql = await generateMigration(previous, current);
  const empty = generateDrizzleJson({});
  const create = await generateMigration(empty, current);
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const locations = new Map();
  const walk = (node, table = '') => {
    if (ts.isCallExpression(node) && node.expression.getText(ast) === 'pgTable' && ts.isStringLiteral(node.arguments[0])) {
      table = node.arguments[0].text;
      locations.set(table, ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1);
    }
    if (table && ts.isPropertyAssignment(node)) {
      const findLiteral = (n) => {
        if (ts.isCallExpression(n) && n.arguments[0] && ts.isStringLiteral(n.arguments[0])) {
          locations.set(`${table}.${n.arguments[0].text}`, ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1);
        }
        ts.forEachChild(n, findLiteral);
      };
      findLiteral(node.initializer);
    }
    ts.forEachChild(node, (child) => walk(child, table));
  };
  walk(ast);
  const declarations = create.flatMap((sql) => analizza({ parent: 'A-schema', file, line: 1, sql }).flatMap((a) => a.columns ?? [])).map((c) => ({ ...c, line: locations.get(`${c.table}.${c.name}`) ?? locations.get(c.table), owner: 'schema.ts' }));
  return { current, previous, sql, declarations };
}
