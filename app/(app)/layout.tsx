import { AppChrome } from '@/components/shell'

/** Members-only area. proxy.ts redirects signed-out visitors before this renders. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppChrome>{children}</AppChrome>
}
