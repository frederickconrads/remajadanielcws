import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans, DM_Sans } from 'next/font/google'
import { Providers } from '@/components/shell'
import './globals.css'

const head = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-head', weight: ['600', '700', '800'] })
const body = DM_Sans({ subsets: ['latin'], variable: '--font-body' })

export const metadata: Metadata = {
  title: { default: 'Remaja Daniel (Remda) — Komunitas Remaja Kristen', template: '%s · Remda' },
  description:
    'Prototipe aplikasi komunitas Remaja Daniel (Remda): Prayer Wall, absensi ibadah, perpustakaan worship, khotbah, renungan, dan game Alkitab.',
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAF7F2' },
    { media: '(prefers-color-scheme: dark)', color: '#141312' },
  ],
}

// Applies saved theme/language before first paint to avoid a light→dark flash.
// Must stay in sync with STORAGE_KEY in lib/persistence.ts.
const PREFS_SCRIPT = `try{var d=JSON.parse(localStorage.getItem('remda_demo_state_v1')||'{}');if(d.dark===true)document.documentElement.classList.add('dark');if(d.lang==='en')document.documentElement.lang='en'}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${head.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      </head>
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
