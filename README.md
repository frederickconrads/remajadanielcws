# Remda — Remaja Daniel

Aplikasi komunitas remaja Kristen **Remaja Daniel (Remda)**: Prayer Wall, absensi ibadah via QR/PIN, perpustakaan
chord worship, khotbah & media, Alkitab & renungan, game Alkitab, acara, dan dashboard pengurus. Bilingual ID/EN,
light/dark mode, mobile-first.

## Menjalankan
Butuh **Node.js ≥ 22**, **pnpm**, dan **PostgreSQL** (lokal atau terkelola).

```bash
pnpm install
cp .env.example .env.local   # isi DATABASE_URL & SESSION_SECRET
pnpm db:create               # buat database (lokal) jika belum ada
pnpm db:migrate              # buat tabel
pnpm db:seed                 # isi data demo
pnpm dev                     # http://localhost:3000
```

Reset data demo: `pnpm db:reset` (menghapus SEMUA data lalu seed ulang). Lihat isi data: `pnpm db:studio`.

### Akun demo (password `remda123`)
| Peran | Login |
| --- | --- |
| Pendatang Baru | `erick@remda.local` |
| Tim Pelayanan | `kevin@remda.local` |
| Pengurus (admin) | `kak.yosia@remda.local` |
| Kakak Remda (mentor) | `kak.debora@remda.local` |

Di mode demo (default saat development) ada pengganti peran di header, tombol simulasi scan QR, dan PIN ibadah seed `2026`.

## Skrip
| Perintah | Fungsi |
| --- | --- |
| `pnpm dev` | server development |
| `pnpm typecheck` | cek TypeScript |
| `pnpm build` / `pnpm start` | build & jalankan produksi (butuh `SESSION_SECRET`) |
| `pnpm db:migrate` · `db:seed` · `db:reset` · `db:generate` · `db:studio` | kelola database (lihat `docs/DATABASE.md`) |
| `pnpm test:unit` | unit test (cepat, tanpa database) |
| `pnpm test:api` | build + API test terhadap server sungguhan dan database `remda_test` |

### Tes
- **Unit** (`tests/unit`): logika murni — streak, tanggal/WIB, chord, token & password, redirect aman.
- **API** (`tests/api`): login & rate limit, proteksi halaman, absensi → game, reset/ganti password, prayer wall,
  acara. Memakai database terpisah yang namanya **harus** berakhiran `_test` (otomatis `remda_test` dari
  `DATABASE_URL`, atau set `TEST_DATABASE_URL`) dan di-seed ulang per file. Port 3100 harus kosong.
- CI GitHub Actions menjalankan typecheck + kedua jenis tes di setiap push/PR (Postgres 18 di container).

## Environment
Lihat `.env.example`.

## Dokumentasi
- [`CLAUDE.md`](CLAUDE.md) — konvensi & aturan kerja di repo ini
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`docs/API.md`](docs/API.md) · [`docs/DATABASE.md`](docs/DATABASE.md)
- [`docs/DESIGN.md`](docs/DESIGN.md) · [`docs/ROADMAP.md`](docs/ROADMAP.md)
