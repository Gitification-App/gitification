'use client'

import type { ComponentProps, ReactNode } from 'react'
import { Tabs as TabsPrimitive } from '@base-ui/react/tabs'
import { LayoutGroup, motion } from 'motion/react'
import { useId, useRef } from 'react'
import { Glass } from '@/components/LightGlass/LightGlass'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/cn'

const MotionGlass = motion.create(Glass)

export type GlassSegmentedControlProps<Value extends string | number> = ComponentProps<'div'> & {
  value: Value
  options: readonly { value: Value, label: ReactNode, disabled?: boolean }[]
} & (
  | { mode?: 'buttons', onValueChange: (value: Value) => void }
  | { mode: 'tabs', onValueChange?: never }
)

export function GlassSegmentedControl<Value extends string | number>(props: GlassSegmentedControlProps<Value>) {
  const { value, options, mode = 'buttons', onValueChange, className, ...attrs } = props

  const groupId = useId()

  const glassRef = useRef<HTMLDivElement>(null)
  const handleLayoutAnimation = () => {
    glassRef.current?.animate(
      {
        scale: [1, 1.2, 1],
        filter: ['blur(0px)', 'blur(2px)', 'blur(0px)'],
      },
      {
        duration: 300,
      },
    )
  }

  const controls = options.map((option) => {
    const selected = value === option.value
    const content = (
      <>
        {selected && (
          <MotionGlass
            layoutId="selection"
            ref={glassRef}
            onLayoutAnimationStart={handleLayoutAnimation}
            aria-hidden="true"
            transition={{ type: 'spring', stiffness: 450, damping: 27 }}
            style={{ position: 'absolute', borderRadius: 9999 }}
            className="pointer-events-none w-[calc(100%+12px)] left-1/2 top-0 bottom-0 h-full -translate-x-1/2"
          />
        )}
        <span className="relative z-10">{option.label}</span>
      </>
    )
    const button = (
      <Button
        type="button"
        disabled={option.disabled}
        aria-pressed={mode === 'buttons' ? selected : undefined}
        variant={selected ? 'primary' : 'neutral'}
        appearance="plain"
        pressFeedback={false}
        className={cn('px-2 isolate [--lg-selection:transparent]', selected ? 'z-0' : 'z-10')}
        onClick={mode === 'buttons' ? () => void onValueChange?.(option.value) : undefined}
      >
        {content}
      </Button>
    )

    if (mode === 'tabs') {
      return (
        <TabsPrimitive.Tab
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          render={button}
        >
          {content}
        </TabsPrimitive.Tab>
      )
    }

    return <span key={option.value}>{button}</span>
  })
  const rootClassName = cn('py-1 px-2 text-[14px] flex w-fit max-w-full gap-1 rounded-full border border-border bg-card', className)

  return (
    <LayoutGroup id={groupId}>
      {mode === 'tabs'
        ? (
            <TabsPrimitive.List
              {...attrs}
              className={rootClassName}
            >
              {controls}
            </TabsPrimitive.List>
          )
        : (
            <div
              {...attrs}
              role="group"
              className={rootClassName}
            >
              {controls}
            </div>
          )}
    </LayoutGroup>
  )
}
