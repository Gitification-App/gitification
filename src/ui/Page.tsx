import type { PropsWithChildren, ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { ProgressiveBlur } from '@/components/ProgressiveBlur/ProgressiveBlur'
import { Button } from '@/components/ui/button'
import { router } from '../gitification'
import { useKey } from '../hooks/useKey'

type PageProps = PropsWithChildren<{
  top?: ReactNode
  scrollClassName?: string
}>

export function Page({ children, top, scrollClassName }: PageProps) {
  const [showTopBlur, setShowTopBlur] = useState(false)

  return (
    <main className="page relative flex min-w-0 flex-1 flex-col" data-with-top={top ? '' : undefined}>
      <div
        className={`page-scroll min-h-0 flex-1 overflow-y-auto ${scrollClassName ?? ''}`}
        onScroll={({ currentTarget }) => setShowTopBlur(currentTarget.scrollTop > 1)}
      >
        <div className="page-insets page-content flex min-h-full min-w-0 flex-col">
          {children}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10">
        {showTopBlur && <ProgressiveBlur data-page-scroll-blur="" />}
        {top && <div className="page-insets relative pt-3">{top}</div>}
      </div>
    </main>
  )
}

export function PageHeader({ children, actions, showBack = false }: PropsWithChildren<{ actions?: ReactNode, showBack?: boolean }>) {
  function back() {
    router.navigate('home')
  }

  useKey('esc', back)

  return (
    <header className="flex min-h-10 items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        {showBack && (
          <Button aria-label="Back" title="Back [esc]" appearance="glass" variant="neutral" size="icon-sm" className="pointer-events-auto" onClick={back}>
            <ArrowLeft />
          </Button>
        )}
        <h1 className="text-[15px] font-semibold text-foreground">{children}</h1>
      </div>
      {actions}
    </header>
  )
}
