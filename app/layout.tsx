import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans, DM_Sans } from 'next/font/google'
import { AppShell } from '@/components/shell'
import './globals.css'

const head = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-head', weight: ['600', '700', '800'] })
const body = DM_Sans({ subsets: ['latin'], variable: '--font-body' })

export const metadata: Metadata = {
  title: 'Remaja Daniel (Remda) — Komunitas Remaja Kristen',
  description:
    'Prototipe aplikasi komunitas Remaja Daniel (Remda): Prayer Wall, absensi ibadah, perpustakaan worship, khotbah, renungan, dan game Alkitab.',
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAF7F2' },
    { media: '(prefers-color-scheme: dark)', color: '#141312' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${head.variable} ${body.variable}`} suppressHydrationWarning>
      <body className="antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
