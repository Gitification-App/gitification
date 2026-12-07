'use client'

import type { VariantProps } from 'class-variance-authority'
import type { ComponentProps, CSSProperties } from 'react'
import type { ControlScaleVariant } from '@/lib/control-motion'
import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva } from 'class-variance-authority'
import { motion, useReducedMotion } from 'motion/react'
import { useContext, useState } from 'react'
import { ToolbarGroupContext } from '@/components/ToolbarGroup/ToolbarGroup'
import { cn } from '@/lib/cn'
import { controlScales } from '@/lib/control-motion'

const MotionButton = motion.create(ButtonPrimitive)

export const buttonVariants = cva(
  'app-button lg-glass lg-button css-glass css-glass-button group/button relative inline-flex shrink-0 items-center justify-center rounded-(--control-radius) font-medium whitespace-nowrap outline-none select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      appearance: {
        solid: 'button-solid',
        glass: 'button-glass',
        plain: 'button-plain',
      },
      variant: {
        primary: '[--button-color:var(--primary)] [--button-fill:var(--primary)] [--button-foreground:var(--primary-foreground)]',
        neutral: '[--button-color:var(--foreground)] [--button-fill:var(--secondary)] [--button-foreground:var(--secondary-foreground)]',
        success: '[--button-color:var(--color-emerald-700)] [--button-fill:var(--color-emerald-700)] [--button-foreground:white] dark:[--button-color:var(--color-emerald-400)]',
        pending: '[--button-color:var(--color-amber-800)] [--button-fill:var(--color-amber-400)] [--button-foreground:var(--color-amber-950)] dark:[--button-color:var(--color-amber-400)]',
        destructive: '[--button-color:var(--destructive)] [--button-fill:var(--glass-destructive-fill)] [--button-foreground:white]',
      },
      size: {
        'toolbar': 'toolbar-control h-(--toolbar-height) gap-2 px-4',
        'toolbar-icon': 'toolbar-control size-(--toolbar-height)',
        'bottom': 'h-(--bottom-action-height) gap-2 px-4',
        'bottom-icon': 'size-(--bottom-action-height)',
        'field': 'h-(--field-height) w-full justify-between! text-left text-[14px] gap-1.5 px-(--field-padding)',
        'default': 'h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5',
        'xs': 'h-6 gap-1 px-2.5 text-xs has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*=\'size-\'])]:size-3',
        'sm': 'h-8 gap-1 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        'lg': 'h-10 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3',
        'icon': 'size-9',
        'icon-xs': 'size-6 *:[svg]:size-4!',
        'icon-sm': 'size-8 *:[svg]:size-4.5!',
        'icon-lg': 'size-10',
        'icon-xl': 'size-12',
      },
    },
    defaultVariants: {
      appearance: 'solid',
      variant: 'primary',
      size: 'default',
    },
  },
)

export type ButtonProps = Omit<ComponentProps<typeof ButtonPrimitive>, 'className' | 'style'>
  & VariantProps<typeof buttonVariants> & {
    className?: string
    style?: CSSProperties
    pressFeedback?: boolean
    scaleVariant?: ControlScaleVariant
    layoutId?: string
  }

export function Button(props: ButtonProps) {
  const {
    className,
    appearance: appearanceProp,
    variant: variantProp,
    size: sizeProp,
    type = 'button',
    pressFeedback = true,
    scaleVariant,
    style = {},
    ...attrs
  } = props
  const group = useContext(ToolbarGroupContext)
  const appearance = group ? 'plain' : appearanceProp ?? 'solid'
  const variant = variantProp ?? (group ? 'neutral' : 'primary')
  const size = sizeProp ?? (group ? group.size === 'bottom' ? 'bottom-icon' : 'toolbar-icon' : 'default')
  const reducedMotion = useReducedMotion()
  const [mouseHovered, setMouseHovered] = useState(false)
  const iconOnly = size === 'icon' || size === 'icon-xs' || size === 'icon-sm'
    || size === 'icon-lg' || size === 'icon-xl' || size === 'toolbar-icon' || size === 'bottom-icon'
  const resolvedScaleVariant = scaleVariant ?? (iconOnly ? 'icon' : 'content')
  const activeScale = controlScales[resolvedScaleVariant]
  const feedbackEnabled = pressFeedback && !reducedMotion && !attrs.disabled
    && attrs['aria-disabled'] !== true && attrs['aria-disabled'] !== 'true'

  return (
    <MotionButton
      {...(attrs as ComponentProps<typeof MotionButton>)}
      type={type}
      initial={false}
      animate={{ scale: feedbackEnabled && mouseHovered ? activeScale : 1 }}
      onHoverStart={(event) => setMouseHovered(!('pointerType' in event) || event.pointerType === 'mouse')}
      onHoverEnd={() => setMouseHovered(false)}
      whileTap={feedbackEnabled ? { scale: activeScale } : undefined}
      transition={{ type: 'spring', duration: 0.18, bounce: 0.18 }}
      data-slot="button"
      data-appearance={appearance}
      data-variant={variant}
      data-size={size}
      data-glisse-feedback={pressFeedback ? undefined : 'off'}
      data-mouse-hovered={mouseHovered ? '' : undefined}
      data-scale-variant={resolvedScaleVariant}
      className={cn(buttonVariants({ appearance, variant, size }), className)}
      style={{
        ...style,
        '--glass-blur': '8px',
      } as CSSProperties}
    />
  )
}
