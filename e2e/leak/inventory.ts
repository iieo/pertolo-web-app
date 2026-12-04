import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import ts from 'typescript';

/**
 * Inventar aus dem Dateisystem: jede Route (`route.ts`), jede Seite (`page.tsx`) und jede
 * Datei mit `'use server'` samt ihren exportierten Funktionen. Ratchet und Specs lesen beide
 * hieraus, damit sie nie über verschiedene Listen reden.
 */

// `__dirname` statt `import.meta.url`: Playwright lädt die Specs als CommonJS.
export const REPO_ROOT = resolve(__dirname, '../..');
const APP_DIR = join(REPO_ROOT, 'src/app');
const SRC_DIR = join(REPO_ROOT, 'src');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return walk(full);
    return [full];
  });
}

function repoPath(full: string): string {
  return relative(REPO_ROOT, full).split('\\').join('/');
}

/** `src/app/(app)/bet/[betId]/page.tsx` → `/bet/[betId]`. */
export function urlPattern(file: string): string {
  const path = file
    .replace(/^src\/app/, '')
    .replace(/\/(page\.tsx|route\.ts)$/, '')
    .replace(/\/\([^/]+\)/g, '');
  return path === '' ? '/' : path;
}

export function paramNames(pattern: string): string[] {
  return [...pattern.matchAll(/\[(?:\.\.\.)?([A-Za-z]+)\]/g)].map((match) => match[1] ?? '');
}

const HTTP_METHODS = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export type HttpMethod = (typeof HTTP_METHODS)[number];

export interface RouteEntry {
  file: string;
  pattern: string;
  methods: HttpMethod[];
}

export interface PageEntry {
  file: string;
  pattern: string;
}

/** Parameter einer Action: ein Name, oder die Schlüssel eines destrukturierten Objekts. */
export type ActionParam = { kind: 'name'; name: string } | { kind: 'object'; keys: string[] };

export interface ActionExport {
  name: string;
  /** Lokale oder importierte Funktionen, die der Rumpf direkt aufruft. */
  calls: string[];
  params: ActionParam[];
}

export interface ActionFile {
  file: string;
  exports: ActionExport[];
  /** Alle Funktionen der Datei (auch exportierte) und die Namen, die sie aufrufen. */
  locals: Map<string, string[]>;
}

function exportedMethods(source: string): HttpMethod[] {
  return HTTP_METHODS.filter((method) =>
    [
      new RegExp(`export\\s+(?:async\\s+)?(?:function|const)\\s+${method}\\b`),
      new RegExp(`export\\s+(?:const\\s+)?\\{[^}]*\\b${method}\\b[^}]*\\}`),
    ].some((pattern) => pattern.test(source)),
  );
}

export function listRoutes(): RouteEntry[] {
  return walk(APP_DIR)
    .filter((full) => full.endsWith('/route.ts'))
    .map((full) => {
      const file = repoPath(full);
      return {
        file,
        pattern: urlPattern(file),
        methods: exportedMethods(readFileSync(full, 'utf8')),
      };
    })
    .sort((a, b) => a.file.localeCompare(b.file));
}

export function listPages(): PageEntry[] {
  return walk(APP_DIR)
    .filter((full) => full.endsWith('/page.tsx'))
    .map((full) => {
      const file = repoPath(full);
      return { file, pattern: urlPattern(file) };
    })
    .sort((a, b) => a.file.localeCompare(b.file));
}

function isUseServerModule(source: ts.SourceFile): boolean {
  const first = source.statements[0];
  return (
    first !== undefined &&
    ts.isExpressionStatement(first) &&
    ts.isStringLiteral(first.expression) &&
    first.expression.text === 'use server'
  );
}

/** Namen aller direkt aufgerufenen Funktionen (`foo()`, `await foo()`, `obj.foo()` → `foo`). */
function calledNames(node: ts.Node): string[] {
  const names: string[] = [];
  function visit(child: ts.Node): void {
    if (ts.isCallExpression(child)) {
      const callee = child.expression;
      if (ts.isIdentifier(callee)) names.push(callee.text);
      if (ts.isPropertyAccessExpression(callee)) names.push(callee.name.text);
      // Funktionen, die als Argument weitergereicht werden (`asResult(() => …)`, `withX(fn)`).
      for (const argument of child.arguments) {
        if (ts.isIdentifier(argument)) names.push(argument.text);
      }
    }
    ts.forEachChild(child, visit);
  }
  visit(node);
  return names;
}

function hasExportModifier(node: ts.Node): boolean {
  return (
    ts.canHaveModifiers(node) &&
    (ts.getModifiers(node) ?? []).some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)
  );
}

function parametersOf(node: ts.Node): ActionParam[] {
  const fn = ts.isVariableStatement(node)
    ? node.declarationList.declarations[0]?.initializer
    : node;
  if (fn === undefined || !ts.isFunctionLike(fn)) return [];
  return fn.parameters.map((parameter): ActionParam => {
    if (ts.isObjectBindingPattern(parameter.name)) {
      return {
        kind: 'object',
        keys: parameter.name.elements.map(
          (element) => element.propertyName?.getText() ?? element.name.getText(),
        ),
      };
    }
    return { kind: 'name', name: parameter.name.getText() };
  });
}

function functionLike(node: ts.Node): ts.Node | undefined {
  if (ts.isFunctionDeclaration(node)) return node.body;
  if (ts.isVariableStatement(node)) {
    const [declaration] = node.declarationList.declarations;
    return declaration?.initializer;
  }
  return undefined;
}

function declaredName(node: ts.Node): string | undefined {
  if (ts.isFunctionDeclaration(node)) return node.name?.text;
  if (ts.isVariableStatement(node)) {
    const [declaration] = node.declarationList.declarations;
    if (declaration !== undefined && ts.isIdentifier(declaration.name))
      return declaration.name.text;
  }
  return undefined;
}

export function parseActionFile(file: string, sourceText: string): ActionFile | undefined {
  const source = ts.createSourceFile(file, sourceText, ts.ScriptTarget.Latest, true);
  if (!isUseServerModule(source)) return undefined;

  const exports: ActionExport[] = [];
  const locals = new Map<string, string[]>();
  for (const statement of source.statements) {
    const name = declaredName(statement);
    const body = functionLike(statement);
    if (name === undefined || body === undefined) continue;
    const calls = calledNames(body);
    locals.set(name, calls);
    if (hasExportModifier(statement))
      exports.push({ name, calls, params: parametersOf(statement) });
  }
  // `export { a, b }` am Dateiende (z. B. bei Wrappern).
  for (const statement of source.statements) {
    if (!ts.isExportDeclaration(statement) || statement.exportClause === undefined) continue;
    if (!ts.isNamedExports(statement.exportClause)) continue;
    for (const element of statement.exportClause.elements) {
      const local = element.propertyName?.text ?? element.name.text;
      exports.push({ name: element.name.text, calls: locals.get(local) ?? [local], params: [] });
    }
  }
  return { file, exports: exports.sort((a, b) => a.name.localeCompare(b.name)), locals };
}

export function listActionFiles(): ActionFile[] {
  return walk(SRC_DIR)
    .filter((full) => /\.tsx?$/.test(full) && !/\.test\.tsx?$/.test(full))
    .flatMap((full) => {
      const text = readFileSync(full, 'utf8');
      if (!/^['"]use server['"]/m.test(text)) return [];
      const parsed = parseActionFile(repoPath(full), text);
      return parsed === undefined ? [] : [parsed];
    })
    .sort((a, b) => a.file.localeCompare(b.file));
}

/**
 * Ob eine exportierte Action einen der Wächter erreicht: direkt oder über Funktionen
 * derselben Datei (transitiv). Importierte Helfer zählen nur, wenn ihr Name selbst ein
 * Wächter ist.
 */
export function reachesGuard({
  action,
  locals,
  isGuard,
}: {
  action: ActionExport;
  locals: Map<string, string[]>;
  isGuard: (name: string) => boolean;
}): boolean {
  const seen = new Set<string>();
  const queue = [...action.calls];
  while (queue.length > 0) {
    const name = queue.shift() ?? '';
    if (isGuard(name)) return true;
    if (seen.has(name)) continue;
    seen.add(name);
    queue.push(...(locals.get(name) ?? []));
  }
  return false;
}

export interface MiddlewareRules {
  matchers: string[];
  /** Präfixe, die die Middleware ohne Sitzungs-Cookie durchlässt. */
  openPrefixes: string[];
}

/** Liest Matcher und offene Präfixe aus `src/middleware.ts` (bzw. `src/proxy.ts`). */
export function readMiddlewareRules(): MiddlewareRules {
  const candidates = ['src/middleware.ts', 'src/proxy.ts'];
  const source = candidates
    .map((file) => join(REPO_ROOT, file))
    .filter((full) => {
      try {
        return statSync(full).isFile();
      } catch {
        return false;
      }
    })
    .map((full) => readFileSync(full, 'utf8'))
    .join('\n');
  const matcherBlock = /matcher:\s*\[([^\]]*)\]/.exec(source)?.[1] ?? '';
  const matchers = [...matcherBlock.matchAll(/'([^']+)'/g)].map((match) => match[1] ?? '');
  const openPrefixes = [...source.matchAll(/pathname\.startsWith\('([^']+)'\)/g)].map(
    (match) => match[1] ?? '',
  );
  return { matchers, openPrefixes };
}
