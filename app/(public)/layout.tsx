import { PublicChrome } from '@/components/shell'

/** Public pages: /welcome, /login, /register (see PUBLIC_PATHS in lib/routes.ts). */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <PublicChrome>{children}</PublicChrome>
}
