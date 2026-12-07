'use client'

import type { HTMLMotionProps, Transition } from 'motion/react'
import type { MenuSurfaceProps } from '@/components/MenuSurface/MenuSurface'
import { animate as animateNative } from 'motion/mini'
import { motion, useAnimationControls, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef } from 'react'
import { MenuSurface } from '@/components/MenuSurface/MenuSurface'

const MotionMenuSurface = motion.create(MenuSurface)
const menuOpenSpring = {
  type: 'spring',
  stiffness: 120,
  damping: 16,
  mass: 0.55,
} satisfies Transition
const menuContentOpenTransition = {
  duration: 0.26,
  ease: 'easeInOut',
  delay: 0.15,
} satisfies Transition
const menuCloseTransition = {
  duration: 0.25,
  ease: 'easeInOut',
} satisfies Transition
const menuBorderRadiusTransition = {
  duration: 0.14,
  ease: 'easeInOut',
} satisfies Transition
const menuFadeOutTransition = {
  duration: 0.25,
  delay: menuCloseTransition.duration,
  ease: 'easeInOut',
} satisfies Transition

type AnimatedMenuSurfaceProps = MenuSurfaceProps & {
  open: boolean
  animateBorderRadius?: boolean
  fadeOnClose?: boolean
  preservePlacement?: boolean
  triggerRect?: DOMRect | null
  onCloseComplete?: () => void
}

export function AnimatedMenuSurface(props: AnimatedMenuSurfaceProps) {
  const {
    open,
    animateBorderRadius = false,
    fadeOnClose = false,
    preservePlacement = false,
    triggerRect,
    onCloseComplete,
    ref,
    ...attrs
  } = props
  const surfaceBorderRadius = attrs.style?.borderRadius
  const surfaceOpacity = attrs.style?.opacity
  const controls = useAnimationControls()
  const reducedMotion = useReducedMotion()
  const lockPlacement = preservePlacement || (fadeOnClose && !open)
  const surfaceRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const surface = surfaceRef.current
    const scroll = scrollRef.current
    const placementFrame = frameRef.current
    if (!surface || !scroll) {
      return
    }

    const naturalSize = {
      width: '',
      height: 'auto',
      ...(animateBorderRadius && { borderRadius: surfaceBorderRadius ?? '' }),
    }
    controls.stop()
    if (open || reducedMotion) {
      controls.set(naturalSize)
      if (fadeOnClose) {
        surface.style.opacity = String(surfaceOpacity ?? '')
      }
      placementFrame?.style.removeProperty('width')
      placementFrame?.style.removeProperty('height')
    }

    if (reducedMotion) {
      if (!open) {
        onCloseComplete?.()
      }
      return
    }

    let canceled = false
    let frame: number | undefined
    let exitAnimation: ReturnType<typeof animateNative> | undefined

    function resetScrollLayout() {
      surface?.removeAttribute('data-menu-resizing')
      scroll?.style.removeProperty('height')
      scroll?.style.removeProperty('width')
    }

    function animateSurface() {
      if (!surface || !scroll) {
        return
      }

      const surfaceStyle = getComputedStyle(surface)
      const anchorWidth = triggerRect?.width ?? Number.parseFloat(surfaceStyle.getPropertyValue('--anchor-width'))
      const anchorHeight = triggerRect?.height ?? Number.parseFloat(surfaceStyle.getPropertyValue('--anchor-height'))
      const width = surface.offsetWidth
      const height = surface.offsetHeight
      if (!width || !height || !anchorWidth || !anchorHeight) {
        surface.removeAttribute('data-menu-measuring')
        if (!open) {
          onCloseComplete?.()
        }
        return
      }

      const borderRadius = surfaceStyle.borderRadius
      const anchorBorderRadius = `${Math.min(anchorWidth, anchorHeight) / 2}px`
      const contentWidth = surface.clientWidth
        - Number.parseFloat(surfaceStyle.paddingLeft)
        - Number.parseFloat(surfaceStyle.paddingRight)

      // Keep the scroll viewport at its measured size so the shell can clip it from the center.
      scroll.style.height = `${scroll.offsetHeight}px`
      scroll.style.width = `${contentWidth}px`
      surface.setAttribute('data-menu-resizing', '')

      // Keep collision detection based on the open size while the glass changes size.
      if (lockPlacement && placementFrame && !placementFrame.style.width) {
        const placementStyle = getComputedStyle(placementFrame)
        const { width: placementWidth, height: placementHeight } = placementStyle
        placementFrame.style.width = placementWidth
        placementFrame.style.height = placementHeight
      }

      if (open) {
        controls.set({
          width: anchorWidth,
          height: anchorHeight,
          ...(animateBorderRadius && { borderRadius: anchorBorderRadius }),
        })
        surface.removeAttribute('data-menu-measuring')
        void controls.start({
          width,
          height,
          ...(animateBorderRadius && { borderRadius }),
        }, {
          ...menuOpenSpring,
          borderRadius: menuBorderRadiusTransition,
        }).then(() => {
          if (canceled) {
            return
          }
          resetScrollLayout()
          controls.set(naturalSize)
          placementFrame?.style.removeProperty('width')
          placementFrame?.style.removeProperty('height')
        })
      }
      else {
        // Base UI waits for the native exit animation even when a controlled popover closes via its open prop.
        exitAnimation = animateNative(surface, {
          width: [`${width}px`, `${anchorWidth}px`],
          height: [`${height}px`, `${anchorHeight}px`],
          ...(animateBorderRadius && { borderRadius: [borderRadius, anchorBorderRadius] }),
          ...(fadeOnClose && { opacity: [1, 0] }),
        }, {
          ...menuCloseTransition,
          borderRadius: menuBorderRadiusTransition,
          opacity: menuFadeOutTransition,
        })
        void exitAnimation.then(() => {
          if (!canceled) {
            onCloseComplete?.()
          }
        })
      }
    }

    if (open && !triggerRect && !getComputedStyle(surface).getPropertyValue('--anchor-width')) {
      // The positioner publishes anchor dimensions after its first placement calculation.
      surface.setAttribute('data-menu-measuring', '')
      frame = requestAnimationFrame(animateSurface)
    }
    else {
      animateSurface()
    }

    return () => {
      canceled = true
      if (frame !== undefined) {
        cancelAnimationFrame(frame)
      }
      exitAnimation?.cancel()
      surface.removeAttribute('data-menu-measuring')
      resetScrollLayout()
    }
  }, [
    open,
    animateBorderRadius,
    fadeOnClose,
    lockPlacement,
    triggerRect,
    surfaceBorderRadius,
    surfaceOpacity,
    reducedMotion,
    controls,
    onCloseComplete,
  ])

  const surface = (
    <MotionMenuSurface
      {...(attrs as HTMLMotionProps<'div'>)}
      style={{ minWidth: triggerRect?.width, ...attrs.style }}
      ref={(node) => {
        surfaceRef.current = node
        if (typeof ref === 'function') {
          ref(node)
        }
        else if (ref) {
          ref.current = node
        }
      }}
      scrollRef={scrollRef}
      scrollProps={{
        initial: reducedMotion ? false : { opacity: 0, filter: 'blur(6px)' },
        animate: {
          opacity: open ? 1 : 0,
          filter: open || reducedMotion ? 'blur(0px)' : 'blur(6px)',
        },
        transition: reducedMotion ? { duration: 0 } : open ? menuContentOpenTransition : menuCloseTransition,
      }}
      animate={controls}
    />
  )

  if (!preservePlacement && !fadeOnClose) {
    return surface
  }

  return (
    <div
      ref={frameRef}
      className="menu-placement-frame"
      data-menu-placement-locked={lockPlacement ? '' : undefined}
    >
      {surface}
    </div>
  )
}
