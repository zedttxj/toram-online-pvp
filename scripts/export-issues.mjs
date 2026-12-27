#!/usr/bin/env node
/**
 * Saves GitHub issues into the repository, so their history survives a move to
 * another repository or tracker.
 *
 *   node scripts/export-issues.mjs 23 19 21
 *
 * For each number, and every sub-issue under it, it writes docs/issues/<n>.md (to read)
 * and docs/issues/<n>.json (to re-import), plus docs/issues/README.md as an index.
 * It only reads from GitHub. No dependencies; Node 18 or newer.
 *
 * REPO=owner/name     another repository (default below)
 * GITHUB_TOKEN=...    needed for private repositories and higher rate limits
 * NODE_USE_ENV_PROXY=1  if your network needs HTTPS_PROXY
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const REPO = process.env.REPO ?? 'zedttxj/toram-online-pvp';
const OUT = new URL('../docs/issues/', import.meta.url);

async function api(path) {
  const all = [];
  let url = `https://api.github.com/repos/${REPO}/${path}`;
  while (url) {
    const res = await fetch(url, {
      headers: {
        accept: 'application/vnd.github+json',
        ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
      },
    });
    if (!res.ok) throw new Error(`GitHub answered ${res.status} for ${url}`);
    const data = await res.json();
    if (!Array.isArray(data)) return data;
    all.push(...data);
    url = /<([^>]+)>;\s*rel="next"/.exec(res.headers.get('link') ?? '')?.[1];
  }
  return all;
}

/** A copy pasted into a new issue must not notify anyone. Code spans and URLs are left alone. */
const quiet = (text) => (text ?? '').replace(/\r\n/g, '\n')
  .split(/(```[\s\S]*?```|`[^`\n]*`|https?:\/\/\S+)/)
  .map((part, i) => (i % 2 ? part : part.replace(/(^|[^\w`/])@([A-Za-z][\w-]*(?:\/[\w.-]+)?)/g, '$1`@$2`')))
  .join('');

let allPulls;
const pulls = () => (allPulls ??= api('pulls?state=all&per_page=100'));

const day = (iso) => (iso ? iso.slice(0, 10) : '');

async function load(number) {
  const issue = await api(`issues/${number}`);
  const comments = await api(`issues/${number}/comments?per_page=100`);
  const children = await api(`issues/${number}/sub_issues?per_page=100`);
  // Pull requests that name the issue in their title or description.
  const mention = new RegExp(`#${number}(?!\\d)`);
  const linked = (await pulls()).filter((p) => mention.test(`${p.title} ${p.body ?? ''}`)).map((p) => ({
    number: p.number, title: p.title, state: p.merged_at ? 'merged' : p.state,
    closes: new RegExp(`\\b(close[sd]?|fix(e[sd])?|resolve[sd]?):?\\s+#${number}(?!\\d)`, 'i').test(p.body ?? ''),
  }));
  return {
    number, repository: REPO, url: issue.html_url, title: issue.title, state: issue.state,
    stateReason: issue.state_reason ?? null, author: issue.user?.login ?? null,
    labels: issue.labels.map((l) => l.name), createdAt: issue.created_at, updatedAt: issue.updated_at,
    closedAt: issue.closed_at, body: issue.body ?? '',
    comments: comments.map((c) => ({ author: c.user?.login ?? null, createdAt: c.created_at, body: c.body ?? '' })),
    subIssues: children.map((c) => c.number),
    pullRequests: linked.sort((a, b) => a.number - b.number),
  };
}

function markdown(issue) {
  const attached = [...JSON.stringify([issue.body, issue.comments]).matchAll(/https:\/\/(?:github\.com\/user-attachments|user-images\.githubusercontent\.com)\/[^\s)"'\\]+/g)];
  const out = [
    `# ${quiet(issue.title)}`,
    '',
    `Copy of [${issue.repository}#${issue.number}](${issue.url}), made by \`scripts/export-issues.mjs\`.`,
    'Don\'t edit by hand. `@names` are in backticks so that pasting this elsewhere notifies no one.',
    '',
    '| | |',
    '|---|---|',
    `| State | ${issue.state}${issue.stateReason ? ` (${issue.stateReason})` : ''} |`,
    `| Author | ${issue.author} |`,
    `| Labels | ${issue.labels.join(', ') || 'none'} |`,
    `| Created / updated / closed | ${day(issue.createdAt)} / ${day(issue.updatedAt)} / ${day(issue.closedAt) || 'open'} |`,
    `| Sub-issues | ${issue.subIssues.map((n) => `[#${n}](${n}.md)`).join(', ') || 'none'} |`,
    '',
    '## Pull requests that name this issue',
    '',
    ...(issue.pullRequests.length
      ? issue.pullRequests.map((p) => `- #${p.number} (${p.state}${p.closes ? ', says it closes this' : ''}): ${quiet(p.title)}`)
      : ['None.']),
    '',
    '## Description',
    '',
    quiet(issue.body) || '_Empty._',
    '',
    `## Comments (${issue.comments.length})`,
    '',
    ...issue.comments.flatMap((c) => [`### ${c.author}, ${day(c.createdAt)}`, '', quiet(c.body), '']),
  ];
  if (attached.length) {
    out.push('## Attachments to move by hand', '', 'These are hosted by GitHub and are not copied here.', '',
      ...[...new Set(attached.map((m) => m[0]))].map((u) => `- ${u}`), '');
  }
  return `${out.join('\n').trimEnd()}\n`;
}

const wanted = process.argv.slice(2).map(Number);
if (!wanted.length || wanted.some((n) => !Number.isInteger(n) || n < 1)) {
  console.error('Usage: node scripts/export-issues.mjs <issue number> [more numbers]');
  process.exit(2);
}
mkdirSync(OUT, { recursive: true });
const done = new Set();
while (wanted.length) {
  const number = wanted.shift();
  if (done.has(number)) continue;
  done.add(number);
  const issue = await load(number);
  wanted.push(...issue.subIssues);
  writeFileSync(new URL(`${number}.md`, OUT), markdown(issue));
  writeFileSync(new URL(`${number}.json`, OUT), `${JSON.stringify(issue, null, 2)}\n`);
  console.log(`#${number} ${issue.title}`);
}

// The index covers everything exported so far, not only this run.
const saved = readdirSync(OUT).filter((f) => /^\d+\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(new URL(f, OUT), 'utf8')))
  .sort((a, b) => a.number - b.number);
writeFileSync(new URL('README.md', OUT), [
  '# Saved issues',
  '',
  'Copies made with `node scripts/export-issues.mjs <numbers>`. The `.json` files hold the same data for re-import.',
  'They are snapshots: the tracker is the live version while it exists.',
  '',
  '| Issue | State | Title | Sub-issues |',
  '|---|---|---|---|',
  ...saved.map((i) => `| [#${i.number}](${i.number}.md) | ${i.state} | ${quiet(i.title).replace(/\|/g, '\\|')} | ${i.subIssues.map((n) => `#${n}`).join(', ')} |`),
  '',
].join('\n'));
