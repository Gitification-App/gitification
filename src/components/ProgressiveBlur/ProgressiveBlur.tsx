import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

export type ProgressiveBlurProps = ComponentProps<'div'> & {
  edge?: 'top' | 'bottom'
}

export function ProgressiveBlur(props: ProgressiveBlurProps) {
  const { edge = 'top', children, className, ...attrs } = props

  return (
    <div
      {...attrs}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-x-0 h-24',
        edge === 'top' ? 'top-0' : 'bottom-0 rotate-180',
        className,
      )}
    >
      <div className="absolute inset-0 backdrop-blur-[3px] [mask-image:linear-gradient(to_bottom,black_55%,transparent)]" />
      <div className="absolute inset-0 backdrop-blur-[6px] [mask-image:linear-gradient(to_bottom,black_25%,transparent_80%)]" />
      <div className="absolute inset-0 backdrop-blur-[12px] [mask-image:linear-gradient(to_bottom,black,transparent_55%)]" />
      {children}
    </div>
  )
}
