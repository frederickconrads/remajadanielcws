---
name: remda-verify
description: Verify a change in the Remda app before calling it done — typecheck, i18n key parity, production build, and an API/page smoke test against a throwaway SQLite DB. Use after any code change in this repo.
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

## 2. Build
```bash
pnpm build
```

## 3. Smoke test on a throwaway DB
Only one `next dev` may run per project; the user often has one on :3000 with their own data — don't kill it and
don't test writes against `data/remda.db`. Use the production server on another port instead (after `pnpm build`):
```bash
REMDA_DB_PATH=<scratch>/test.db SESSION_SECRET=<32+ chars> ENABLE_DEMO_MODE=true npx next start -p 3100   # background
```
Then with curl and a cookie jar in the scratch dir:
- `GET /api/bootstrap` (guest), `POST /api/auth/login {"identifier":"erick@remda.local","password":"remda123"}`
- exercise the changed endpoint(s): happy path + one invalid input + one unauthorized role
- `GET` each page route touched → 200
Stop the server afterwards.

## 4. UI
If UI changed, check light + dark, 360 px mobile (dock) and desktop (top nav), guest vs logged-in vs staff.
Report what was and wasn't checked visually.
