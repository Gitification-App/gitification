import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

export type LightGlassProps = ComponentProps<'div'>

export function Glass(props: LightGlassProps) {
  const { className, ...attrs } = props

  return (
    <div
      {...attrs}
      className={cn('lg-glass css-glass', className)}
    />
  )
}
