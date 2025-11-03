'use client'

import { ThemeProvider, BaseStyles } from '@primer/react'
import { SessionProvider } from 'next-auth/react'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider>
        <BaseStyles>
          {children}
        </BaseStyles>
      </ThemeProvider>
    </SessionProvider>
  )
}
