'use client'

import type { ComponentProps, CSSProperties, ElementType, ReactElement, ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/cn'

type TabBarItem = {
  value: string
  label: ReactNode
  href?: string
  onClick?: () => void
  render?: (trigger: ReactElement) => ReactNode
  icon?: ReactNode
  title?: string
}

export type LightGlassTabBarProps = ComponentProps<'div'> & {
  items: TabBarItem[]
  value: string | null
  link?: ElementType
  orientation?: 'horizontal' | 'vertical'
  hideLabels?: boolean
}

export function TabBar(props: LightGlassTabBarProps) {
  const { items, value, link: Link = 'a', orientation = 'horizontal', hideLabels = false, className, style, ...attrs } = props
  const selected = items.findIndex((item) => item.value === value)
  const reducedMotion = useReducedMotion()
  const axis = orientation === 'vertical' ? 'y' : 'x'

  return (
    <motion.div
      {...(attrs as ComponentProps<typeof motion.div>)}
      initial={false}
      animate={{ scale: 1 }}
      whileTap={reducedMotion ? undefined : { scale: 1.05 }}
      transition={{ type: 'spring', duration: 0.4, bounce: 0.15 }}
      role="navigation"
      data-icons=""
      data-orientation={orientation}
      data-icon-only={hideLabels ? '' : undefined}
      data-unselected={selected < 0 ? '' : undefined}
      className={cn('outline-none! lg-tab-bar css-glass-tabs', className)}
      style={{
        ...style,
        '--lg-tabs': items.length,
        '--lg-index': Math.max(0, selected),
        '--glass-blur': '8px',
      } as CSSProperties}
    >
      <span className="lg-glass lg-tab-bar-glass css-glass" aria-hidden="true" />
      <motion.span
        initial={false}
        animate={{ [axis]: `${Math.max(0, selected) * 100}%`, opacity: selected < 0 ? 0 : 1 }}
        transition={{
          [axis]: reducedMotion ? { duration: 0 } : { type: 'spring' as const, duration: 0.4, bounce: 0.15 },
          opacity: { duration: reducedMotion ? 0 : 0.14 },
        }}
        className="css-tab-indicator"
        aria-hidden="true"
      />
      <span className="lg-tab-labels" role="none">
        {items.map((item, index) => {
          const Trigger = item.href ? Link : 'button'
          const trigger = (
            <Trigger
              href={item.href}
              type={item.href ? undefined : 'button'}
              onClick={item.onClick}
              title={item.title}
              className="lg-tab"
              data-selected={index === selected ? '' : undefined}
              aria-current={index === selected ? 'page' : undefined}
              draggable={false}
            >
              <span className="css-tab-face">
                <span className="lg-tab-icon" aria-hidden="true">{item.icon}</span>
                <span className={hideLabels ? 'sr-only' : 'lg-tab-label'}>{item.label}</span>
              </span>
            </Trigger>
          )
          return (
            <span key={item.value} className="tab-bar-entry">
              {item.render ? item.render(trigger) : trigger}
            </span>
          )
        })}
      </span>
    </motion.div>
  )
}
