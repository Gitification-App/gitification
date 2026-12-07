'use client'

import type { ComponentProps, CSSProperties } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { createContext, useContext, useRef } from 'react'
import { cn } from '@/lib/cn'

export type ToolbarSlot
  = | 'left-most'
    | 'left-second'
    | 'right-second'
    | 'right-most'
    | 'bottom-right-second'
    | 'bottom-right-most'

export const ToolbarContext = createContext<'toolbar' | 'bottom'>('toolbar')
export const ToolbarGroupContext = createContext<{
  size: 'toolbar' | 'bottom'
} | null>(null)

export type ToolbarGroupProps = ComponentProps<'div'> & {
  slot?: ToolbarSlot
  size?: 'toolbar' | 'bottom'
  orientation?: 'horizontal' | 'vertical'
}

export function ToolbarGroup(props: ToolbarGroupProps) {
  const { slot, size, orientation = 'horizontal', children, className, style = {}, ...attrs } = props
  const toolbarSize = useContext(ToolbarContext)
  const resolvedSize = size ?? toolbarSize
  const reducedMotion = useReducedMotion()
  const contentRef = useRef<HTMLDivElement>(null)
  const content = <ToolbarGroupContext value={{ size: resolvedSize }}>{children}</ToolbarGroupContext>

  function handleLayoutAnimationStart() {
    if (reducedMotion) {
      return
    }
    contentRef.current?.querySelectorAll('& > *').forEach((element) => {
      element.animate({ filter: ['blur(8px)', 'blur(0px)'] }, { duration: 300 })
    })
    contentRef.current?.parentElement?.animate(
      { scale: [1, 1.15, 1] },
      { duration: 300 },
    )
  }

  return (
    <motion.div
      {...(attrs as ComponentProps<typeof motion.div>)}
      layout
      layoutId={slot}
      layoutCrossfade={false}
      initial={reducedMotion ? false : { scale: 1.25, filter: 'blur(6px)', opacity: 0 }}
      animate={{ scale: 1, filter: 'none', opacity: 1 }}
      onLayoutAnimationStart={handleLayoutAnimationStart}
      transition={{
        type: 'spring',
        duration: reducedMotion ? 0 : 1.5,
        bounce: 0.3,
        layout: reducedMotion ? { duration: 0 } : { type: 'spring', duration: 0.45, bounce: 0.3 },
      }}
      data-slot="toolbar-group"
      data-control-size={resolvedSize}
      data-toolbar-group=""
      className={cn(
        'glisse-toolbar lg-glass css-glass pointer-events-auto relative inline-flex shrink-0 items-center overflow-visible rounded-full text-sm text-foreground',
        orientation === 'vertical'
          ? 'p-1'
          : resolvedSize === 'bottom' ? 'h-(--bottom-action-height)' : 'h-(--toolbar-height)',
        className,
      )}
      style={{
        ...style,
        '--glass-blur': '8px',
      } as CSSProperties}
    >
      <div
        ref={contentRef}
        className={cn('flex min-w-0 flex-1 items-center', orientation === 'vertical' && 'flex-col')}
      >
        {content}
      </div>
    </motion.div>
  )
}
