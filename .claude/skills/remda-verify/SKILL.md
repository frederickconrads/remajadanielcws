---
name: remda-verify
description: Verify a change in the Remda app before calling it done — typecheck, i18n key parity, unit tests and the API test suite (real server + remda_test database). Use after any code change in this repo.
---

# Verifying a Remda change

## 1. Static checks
```bash
pnpm typecheck
```
i18n parity + every `t('key')` defined (run from repo root):
```bash
node --experimental-strip-types -e "
import('./lib/i18n.ts').then(({D})=>{const fs=require('fs'),p=require('path');const f=[];(function w(d){for(const x of fs.readdirSync(d)){const q=p.join(d,x);fs.statSync(q).isDirectory()?w(q):/\.tsx?$/.test(x)&&f.push(q)}})('components');f.push('lib/store.tsx');
const u=new Set();for(const x of f)for(const m of fs.readFileSync(x,'utf8').matchAll(/\bt\('([a-z_]+)'\)/g))u.add(m[1]);
console.log('only id',Object.keys(D.id).filter(k=>!(k in D.en)),'only en',Object.keys(D.en).filter(k=>!(k in D.id)),'missing',[...u].filter(k=>!(k in D.id)))})"
```
All three lists must be empty.

## 2. Automated tests
```bash
pnpm test:unit   # pure logic, ~2 s
pnpm test:api    # next build + tests/api against `next start` on :3100 and the remda_test database
```
`test:api` refuses a database whose name doesn't end in `_test`, re-seeds before every test file, starts and
stops its own server, and fails fast if port 3100 is already taken (never test a stale server). Add or extend
tests for what you changed: unit tests in `tests/unit`, endpoint behaviour in `tests/api` using the `Session`
helper in `tests/api/client.ts` (keeps cookies, doesn't follow redirects, own X-Forwarded-For per session).

If a test passes suspiciously easily, break the code on purpose once and confirm the test fails.

## 3. Ad-hoc checks
For anything not covered by tests (e.g. a page's look), the dev server on :3000 is usually the user's — use it
read-only, or start your own `next start` on another port against `remda_test`; stop it by PID afterwards.

## 4. UI
If UI changed, check light + dark, 360 px mobile (dock) and desktop (top nav), guest vs logged-in vs staff.
Report what was and wasn't checked visually.
