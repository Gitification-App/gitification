'use client'

import type { HTMLMotionProps } from 'motion/react'
import type { ComponentProps, Ref } from 'react'
import { motion } from 'motion/react'
import { Glass } from '@/components/LightGlass/LightGlass'
import { cn } from '@/lib/cn'

export type MenuSurfaceProps = ComponentProps<'div'> & {
  scrollRef?: Ref<HTMLDivElement>
  scrollProps?: HTMLMotionProps<'div'>
}

export function MenuSurface(props: MenuSurfaceProps) {
  const { className, style, children, scrollRef, scrollProps, ...attrs } = props

  return (
    <Glass
      {...attrs}
      style={{ ...style, flexDirection: 'column', overflow: 'hidden' }}
      className={cn(
        'menu-surface group/menu-surface flex items-stretch justify-start p-1.5 data-menu-resizing:items-center data-menu-resizing:justify-center',
        className,
      )}
    >
      <motion.div
        {...scrollProps}
        ref={scrollRef}
        data-slot="menu-surface-scroll"
        className="min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain group-data-menu-resizing/menu-surface:shrink-0"
        style={{ maxHeight: 'inherit' }}
      >
        {children}
      </motion.div>
    </Glass>
  )
}

export function renderMenuSurface(props: ComponentProps<'div'>) {
  return <MenuSurface {...props} />
}
