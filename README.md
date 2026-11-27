# Remda — Remaja Daniel

Aplikasi komunitas remaja Kristen **Remaja Daniel (Remda)**: Prayer Wall, absensi ibadah via QR/PIN, perpustakaan
chord worship, khotbah & media, Alkitab & renungan, game Alkitab, acara, dan dashboard pengurus. Bilingual ID/EN,
light/dark mode, mobile-first.

## Menjalankan
Butuh **Node.js ≥ 22.5** (pakai `node:sqlite`) dan **pnpm**.

```bash
pnpm install
cp .env.example .env.local   # opsional untuk dev
pnpm dev                     # http://localhost:3000
```

Database SQLite dibuat & di-seed otomatis di `data/remda.db` saat request pertama.
Reset data: matikan server, hapus `data/remda.db*`, jalankan lagi.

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

## Environment
Lihat `.env.example`.

## Dokumentasi
- [`CLAUDE.md`](CLAUDE.md) — konvensi & aturan kerja di repo ini
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`docs/API.md`](docs/API.md) · [`docs/DATABASE.md`](docs/DATABASE.md)
- [`docs/DESIGN.md`](docs/DESIGN.md) · [`docs/ROADMAP.md`](docs/ROADMAP.md)
