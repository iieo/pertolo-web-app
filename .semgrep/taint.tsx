// Testfälle für .semgrep/taint.yml: `semgrep test --config .semgrep/taint.yml .semgrep/taint.tsx`.
// Wird nie ausgeführt. Eine Zeile mit ruleid-Markierung muss gefunden werden, eine mit
// ok-Markierung darf es nicht.
/* eslint-disable @typescript-eslint/no-unused-vars */

'use server';

import { execSync, spawn } from 'node:child_process';
import * as cp from 'child_process';
import Link from 'next/link';

export async function GET(request: NextRequest) {
  const target = request.nextUrl.searchParams.get('url');
  // ruleid: pertolo-ssrf-user-controlled-url
  await fetch(target);
  // ok: pertolo-ssrf-user-controlled-url
  await fetch(`https://api.example.de/words?q=${encodeURIComponent(target)}`);
  // ok: pertolo-ssrf-user-controlled-url
  await fetch(`https://api.example.de/words/${target}`);

  const parsed = new URL(target);
  if (ALLOWED_HOSTS.has(parsed.hostname)) {
    // ok: pertolo-ssrf-user-controlled-url
    await fetch(parsed);
  }

  const next = request.nextUrl.searchParams.get('next');
  // ruleid: pertolo-open-redirect
  return NextResponse.redirect(new URL(next, request.url));
}

export async function POST(request: Request) {
  const body = await request.json();
  // ruleid: pertolo-sql-injection-raw, pertolo-sql-injection-user-input
  await db.execute(sql.raw(body.orderBy));
  // ok: pertolo-sql-injection-user-input
  await db.execute(sql`select * from words where id = ${body.id}`);
  // ruleid: pertolo-sql-injection-raw, pertolo-sql-injection-user-input
  await client.unsafe(`select * from words where id = ${body.id}`);
  // ok: pertolo-open-redirect
  redirect(safeRedirectPath(body.callbackUrl));
  // ruleid: pertolo-unsafe-html
  return new Response(`<p>${body.name}</p>`, { headers: { 'Content-Type': 'text/html' } });
}

export async function PUT(request: Request) {
  const { searchParams } = new URL(request.url);
  const host = searchParams.get('host');
  // ruleid: pertolo-ssrf-user-controlled-url
  await fetch(`https://${host}/status`);
  // ok: pertolo-ssrf-user-controlled-url
  await fetch('https://api.example.de/status');
}

export async function saveWebhook(gameId: string, url: string) {
  // ruleid: pertolo-ssrf-user-controlled-url
  await fetch(url, { method: 'POST' });
  // ok: pertolo-open-redirect
  redirect(`/murderi/game/${gameId}`);
  // ruleid: pertolo-open-redirect
  redirect(`/${url}`);
}

export const renameGame = async (gameId: string, name: string) => {
  // ruleid: pertolo-sql-injection-raw, pertolo-sql-injection-user-input
  await db.execute(sql.identifier(name));
};

export async function updateScore(input: unknown) {
  const { column } = scoreSchema.parse(input);
  // ok: pertolo-sql-injection-user-input
  await db.execute(sql`update scores set ${column} = 1`);
}

export default async function Page({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params;
  // ok: pertolo-open-redirect
  redirect(gamePath(gameId));
  // ruleid: pertolo-open-redirect
  permanentRedirect(gameId);
}

export async function TodoPage({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const { to } = await searchParams;
  // ruleid: pertolo-open-redirect
  redirect(to);
}

export async function ResumePage(props: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await props.params;
  // ruleid: pertolo-open-redirect
  redirect(gameId);
  // ok: pertolo-open-redirect
  redirect(gamePath(gameId));
  const query = await props.searchParams;
  // ruleid: pertolo-ssrf-user-controlled-url
  await fetch(query.source);
}

export async function resumeRoute(request: Request, context: { params: Promise<{ to: string }> }) {
  const { to } = await context.params;
  // ruleid: pertolo-open-redirect
  return new Response(null, { status: 302, headers: { Location: to } });
}

export async function resumeRouteNext(
  request: Request,
  context: { params: Promise<{ to: string }> },
) {
  const { to } = await context.params;
  // ok: pertolo-open-redirect
  new NextResponse(null, { status: 302, headers: { location: safeRedirectPath(to) } });
  // ok: pertolo-open-redirect
  new NextResponse(null, { headers: { 'X-Next': to } });
  // ruleid: pertolo-open-redirect
  return new NextResponse(null, { status: 307, headers: { location: to } });
}

export async function moveTo({ to }: { to: string }) {
  // ruleid: pertolo-open-redirect
  redirect(to);
  // ok: pertolo-open-redirect
  redirect(safeRedirectPath(to));
}

export const pingHook = async ({ hook: target }: { hook: string }) => {
  // ruleid: pertolo-ssrf-user-controlled-url
  await fetch(target);
};

async function submitGuess(word: string) {
  // ruleid: pertolo-open-redirect
  redirect(word);
}

async function formatWord(word: string) {
  // ok: pertolo-open-redirect
  redirect(word);
}

const loadWords = async ({ source }: { source: string }) => {
  // ruleid: pertolo-ssrf-user-controlled-url
  await fetch(source);
};

function ShareLink({ next }: { next: string }) {
  const target = useSearchParams().get('next');
  // ruleid: pertolo-open-redirect
  const a = <Link href={target}>Weiter</Link>;
  // ruleid: pertolo-open-redirect
  const b = <a className="underline" href={target} />;
  // ok: pertolo-open-redirect
  const c = <Link href={`/murderi/game/${target}`}>Weiter</Link>;
  // ok: pertolo-open-redirect
  const d = <a href={safeRedirectPath(target)}>Weiter</a>;
  // ok: pertolo-open-redirect
  return <Link href={next}>Weiter</Link>;
}

async function readCookie() {
  const store = await cookies();
  const back = store.get('back')?.value;
  // ruleid: pertolo-open-redirect
  redirect(back);
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') ?? '/bet';
  // ruleid: pertolo-open-redirect
  router.push(callbackUrl);
  // ok: pertolo-open-redirect
  router.push(safeRedirectPath(callbackUrl));
  // ok: pertolo-open-redirect
  router.push('/bet');
  // ruleid: pertolo-open-redirect
  authClient.signIn.email({ email, password, callbackURL: callbackUrl });
}

function Preview() {
  const note = useSearchParams().get('note');
  // ruleid: pertolo-unsafe-html, pertolo-dangerous-html-dynamic
  return <div dangerouslySetInnerHTML={{ __html: note }} />;
}

function Notation({ paper }: { paper: HTMLElement }) {
  const abc = window.location.hash;
  // ruleid: pertolo-unsafe-html
  abcjs.renderAbc(paper, abc, { add_classes: true });
  // ok: pertolo-unsafe-html
  abcjs.renderAbc(paper, toAbc(FIXED_RHYTHM), { add_classes: true });
}

function Styled({ css }: { css: string }) {
  // ruleid: pertolo-dangerous-html-dynamic
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}

function Fixed() {
  // ok: pertolo-dangerous-html-dynamic
  return <style dangerouslySetInnerHTML={{ __html: 'body { margin: 0 }' }} />;
}

function setLabel(node: HTMLElement, label: string) {
  // ruleid: pertolo-dangerous-html-dynamic
  node.innerHTML = label;
  // ok: pertolo-dangerous-html-dynamic
  node.textContent = label;
}

function orderClause(column: string) {
  // ruleid: pertolo-sql-injection-raw
  return sql.raw(column);
}

function fixedClause() {
  // ok: pertolo-sql-injection-raw
  return sql.raw('created_at desc');
}

function run(code: string) {
  // ruleid: pertolo-code-execution
  return eval(code);
}

function compile(code: string) {
  // ruleid: pertolo-code-execution
  return new Function(code);
}

function shell(command: string) {
  // ruleid: pertolo-code-execution
  execSync(command);
  // ruleid: pertolo-code-execution
  cp.exec(command);
  // ruleid: pertolo-code-execution
  spawn('sh', ['-c', command], { shell: true });
  // ok: pertolo-code-execution
  spawn('ffmpeg', ['-i', command], { shell: false });
  // ok: pertolo-code-execution
  cp.execFile('ffmpeg', ['-i', command]);
}

export { submitGuess, loadWords as loadWordList };
