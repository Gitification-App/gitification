'use client'

import type { HTMLMotionProps, Transition } from 'motion/react'
import { Menu as MenuPrimitive } from '@base-ui/react/menu'
import { cn } from 'cn'
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import * as React from 'react'
import { createPortal } from 'react-dom'
import { AnimatedMenuSurface } from '@/components/AnimatedMenuSurface/AnimatedMenuSurface'

const menuSpring = {
  type: 'spring',
  stiffness: 150,
  damping: 24,
  mass: 0.85,
  x: {
    duration: 0.3,
    type: 'spring',
  },
  y: {
    duration: 0.3,
    type: 'spring',
  },
} satisfies Transition

type MenuPage = { id: string, trigger: HTMLElement }
type MenuNavigationState = {
  pages: MenuPage[]
  direction: number
  outlet: HTMLDivElement | null
  navigate: (page: MenuPage) => void
  goBack: () => void
}
const MenuNavigationContext = React.createContext<MenuNavigationState | null>(null)
const MenuOpenContext = React.createContext(false)
const MenuActionsContext = React.createContext<React.RefObject<MenuPrimitive.Root.Actions | null> | null>(null)
type MenuTriggerSnapshot = { rect: DOMRect | null, element: HTMLElement | null }
const MenuTriggerRectContext = React.createContext<React.RefObject<MenuTriggerSnapshot> | null>(null)
const MenuPageContext = React.createContext<string | null>(null)

export type MenuNavigationProps = React.ComponentProps<'div'>

function MenuNavigation(props: MenuNavigationProps) {
  const { children, className, ...attrs } = props
  const [pages, setPages] = React.useState<MenuPage[]>([])
  const [direction, setDirection] = React.useState(1)
  const [outlet, setOutlet] = React.useState<HTMLDivElement | null>(null)
  const reducedMotion = useReducedMotion()
  const contentRef = React.useRef<HTMLDivElement>(null)
  const [height, setHeight] = React.useState<number | null>(null)

  React.useLayoutEffect(() => {
    const content = contentRef.current
    if (!content) {
      return
    }

    const observer = new ResizeObserver(([entry]) => {
      setHeight(entry.contentRect.height)
    })
    observer.observe(content)
    return () => observer.disconnect()
  }, [])

  function navigate(page: MenuPage) {
    setDirection(1)
    setPages((current) => [...current, page])
  }

  function goBack() {
    const page = pages.at(-1)
    setDirection(-1)
    setPages((current) => current.slice(0, -1))
    requestAnimationFrame(() => page?.trigger.focus())
  }

  return (
    <MenuNavigationContext value={{ pages, direction, outlet, navigate, goBack }}>
      <motion.div
        {...(attrs as HTMLMotionProps<'div'>)}
        className={cn('min-w-0 w-full overflow-hidden', className)}
        initial={false}
        animate={height === null ? {} : { height }}
        transition={reducedMotion
          ? { duration: 0 }
          : {
              height: { ...menuSpring, stiffness: 400, damping: 25 },
            }}
        onKeyDownCapture={(event) => {
          attrs.onKeyDownCapture?.(event)
          if (!event.defaultPrevented && pages.length > 0 && (event.key === 'Escape' || event.key === 'ArrowLeft')) {
            event.preventDefault()
            event.stopPropagation()
            goBack()
          }
        }}
      >
        <div
          ref={contentRef}
          className="w-full min-w-44 max-w-full [&_[data-slot=menu-item]]:w-full [&_[data-slot=menu-sub-trigger]]:w-full"
        >
          <motion.div
            hidden={pages.length > 0}
            initial={false}
            animate={{ x: pages.length === 0 || reducedMotion ? 0 : -24, opacity: pages.length === 0 ? 1 : 0 }}
            transition={reducedMotion ? { duration: 0 } : menuSpring}
          >
            {children}
          </motion.div>
          <div ref={setOutlet} />
        </div>
      </motion.div>
    </MenuNavigationContext>
  )
}

function Menu(props: MenuPrimitive.Root.Props) {
  const { open: controlledOpen, defaultOpen = false, onOpenChange, actionsRef, ...attrs } = props
  const internalActionsRef = React.useRef<MenuPrimitive.Root.Actions | null>(null)
  const menuActionsRef = actionsRef ?? internalActionsRef
  const triggerRect = React.useRef<MenuTriggerSnapshot>({ rect: null, element: null })
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen)
  const open = controlledOpen ?? internalOpen

  return (
    <MenuOpenContext value={open}>
      <MenuActionsContext value={menuActionsRef}>
        <MenuTriggerRectContext value={triggerRect}>
          <MenuPrimitive.Root
            {...attrs}
            data-slot="menu"
            open={open}
            actionsRef={menuActionsRef}
            onOpenChange={(nextOpen, details) => {
              onOpenChange?.(nextOpen, details)
              if (details.isCanceled) {
                return
              }
              if (!nextOpen) {
                details.preventUnmountOnClose()
              }
              setInternalOpen(nextOpen)
            }}
          />
        </MenuTriggerRectContext>
      </MenuActionsContext>
    </MenuOpenContext>
  )
}

function MenuPortal({ ...props }: MenuPrimitive.Portal.Props) {
  return <MenuPrimitive.Portal data-slot="menu-portal" {...props} />
}

function MenuTrigger(props: MenuPrimitive.Trigger.Props) {
  const { onPointerDownCapture, onClickCapture, onKeyDownCapture, ...attrs } = props
  const triggerRectRef = React.useContext(MenuTriggerRectContext)
  const open = React.useContext(MenuOpenContext)

  function captureRect(event: React.SyntheticEvent<HTMLElement>) {
    if (!triggerRectRef || open) {
      return
    }
    const element = event.currentTarget
    triggerRectRef.current = { rect: getMenuTriggerRect(element), element }
  }

  // Base UI adds focus guards on open; contain them so sibling spacing stays stable.
  return (
    <span
      data-slot="menu-trigger-container"
      className="inline-flex min-w-0 max-w-full align-middle"
    >
      <MenuPrimitive.Trigger
        data-slot="menu-trigger"
        {...attrs}
        onPointerDownCapture={(event) => {
          captureRect(event)
          onPointerDownCapture?.(event)
        }}
        onClickCapture={(event) => {
          captureRect(event)
          onClickCapture?.(event)
        }}
        onKeyDownCapture={(event) => {
          captureRect(event)
          onKeyDownCapture?.(event)
        }}
      />
    </span>
  )
}

type MenuContentProps = MenuPrimitive.Popup.Props & { backdrop?: boolean } & Pick<
  MenuPrimitive.Positioner.Props,
  'align' | 'alignOffset' | 'side' | 'sideOffset'
>

function MenuContent(props: MenuContentProps) {
  const {
    backdrop = false,
    align = 'end',
    alignOffset = 0,
    side = 'bottom',
    sideOffset = getMenuSideOffset,
    className,
    children,
    ...attrs
  } = props
  const triggerRect = React.useContext(MenuTriggerRectContext)
  const actionsRef = React.useContext(MenuActionsContext)
  const open = React.useContext(MenuOpenContext)
  const handleCloseComplete = React.useCallback(() => {
    actionsRef?.current?.unmount()
  }, [actionsRef])
  const triggerElement = triggerRect?.current.element
  const anchor = React.useMemo(() => triggerElement
    ? {
        contextElement: triggerElement,
        getBoundingClientRect: () => getMenuTriggerRect(triggerElement),
      }
    : undefined, [triggerElement])

  return (
    <MenuPrimitive.Portal>
      {backdrop && (
        <MenuPrimitive.Backdrop
          data-slot="menu-backdrop"
          className="app-menu-backdrop fixed inset-0 z-50 bg-black/10 opacity-100 backdrop-blur-lg transition-opacity duration-200 motion-reduce:transition-none data-starting-style:opacity-0 data-ending-style:opacity-0"
        />
      )}
      <MenuPrimitive.Positioner
        anchor={anchor}
        disableAnchorTracking={!open}
        className="isolate z-50 outline-none"
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
      >
        <MenuPrimitive.Popup
          render={(popupProps, state) => (
            <AnimatedMenuSurface
              {...popupProps}
              open={state.open}
              animateBorderRadius
              fadeOnClose
              triggerRect={triggerRect?.current.rect}
              onCloseComplete={handleCloseComplete}
            />
          )}
          data-slot="menu-content"
          className={cn('z-50 max-h-(--available-height) min-w-(--anchor-width) w-max max-w-(--available-width) origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-3xl text-popover-foreground shadow-lg outline-none data-closed:overflow-hidden relative **:data-[slot$=-item]:focus:bg-foreground/10 **:data-[slot$=-item]:data-highlighted:bg-foreground/10 **:data-[slot$=-separator]:bg-foreground/5 **:data-[slot$=-trigger]:focus:bg-foreground/10 **:data-[slot$=-trigger]:aria-expanded:bg-foreground/10! **:data-[variant=destructive]:focus:bg-foreground/10! **:data-[variant=destructive]:text-destructive! **:data-[variant=destructive]:**:text-destructive!', className)}
          {...attrs}
        >
          <MenuNavigation>{children}</MenuNavigation>
        </MenuPrimitive.Popup>
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  )
}

function MenuGroup({ ...props }: MenuPrimitive.Group.Props) {
  return <MenuPrimitive.Group data-slot="menu-group" {...props} />
}

function MenuLabel({
  className,
  inset,
  ...props
}: MenuPrimitive.GroupLabel.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.GroupLabel
      data-slot="menu-label"
      data-inset={inset}
      className={cn(
        'px-3 py-2.5 text-[11px] leading-4 text-muted-foreground data-inset:pl-9.5',
        className,
      )}
      {...props}
    />
  )
}

function MenuItem({
  className,
  inset,
  variant = 'default',
  ...props
}: MenuPrimitive.Item.Props & {
  inset?: boolean
  variant?: 'default' | 'destructive'
}) {
  return (
    <MenuPrimitive.Item
      data-slot="menu-item"
      data-inset={inset}
      data-variant={variant}
      onMouseUp={(event) => event.preventBaseUIHandler()}
      className={cn(
        'group/menu-item relative flex cursor-default items-center gap-2.5 rounded-full px-3 py-2 text-[13px] leading-5 font-medium outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-9.5 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=\'size-\'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive',
        className,
      )}
      {...props}
    />
  )
}

type MenuSubProps = {
  children?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

function MenuSub(props: MenuSubProps) {
  const { children, onOpenChange } = props
  const id = React.useId()
  const { pages } = useMenuNavigation()
  const open = pages.some((page) => page.id === id)

  React.useEffect(() => {
    onOpenChange?.(open)
  }, [open, onOpenChange])

  return <MenuPageContext value={id}>{children}</MenuPageContext>
}

type MenuSubTriggerProps = MenuPrimitive.Item.Props & { inset?: boolean }

function MenuSubTrigger(props: MenuSubTriggerProps) {
  const { className, inset, children, onClick, onKeyDown, ...attrs } = props
  const id = React.useContext(MenuPageContext)
  const { navigate } = useMenuNavigation()

  return (
    <MenuPrimitive.Item
      {...attrs}
      data-slot="menu-sub-trigger"
      data-inset={inset}
      closeOnClick={false}
      aria-haspopup={undefined}
      className={cn(
        'flex cursor-default items-center gap-2 rounded-full px-3 py-2 text-[13px] leading-5 font-medium outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-inset:pl-9.5 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=\'size-\'])]:size-4',
        className,
      )}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented && id) {
          navigate({ id, trigger: event.currentTarget })
        }
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (!event.defaultPrevented && event.key === 'ArrowRight' && id) {
          event.preventDefault()
          navigate({ id, trigger: event.currentTarget })
        }
      }}
    >
      {children}
      <ChevronRightIcon className="ml-auto" />
    </MenuPrimitive.Item>
  )
}

function MenuSubContent(props: React.ComponentProps<'div'>) {
  const { className, children, ...attrs } = props
  const id = React.useContext(MenuPageContext)
  const { pages, direction, outlet, goBack } = useMenuNavigation()
  const reducedMotion = useReducedMotion()
  const active = pages.at(-1)?.id === id
  const contentRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (active) {
      contentRef.current?.querySelector<HTMLElement>('[role=\'menuitem\']:not([aria-disabled=\'true\'])')?.focus()
    }
  }, [active])

  if (!pages.some((page) => page.id === id) || !outlet) {
    return null
  }

  return createPortal(
    <motion.div
      hidden={!active}
      initial={{ x: reducedMotion ? 0 : direction * 24, opacity: reducedMotion ? 1 : 0 }}
      animate={{ x: active || reducedMotion ? 0 : -24, opacity: active ? 1 : 0 }}
      transition={reducedMotion ? { duration: 0 } : menuSpring}
    >
      <div
        {...attrs}
        ref={contentRef}
        data-slot="menu-page"
        className={cn('min-w-0', className)}
      >
        <MenuItem
          closeOnClick={false}
          onClick={goBack}
        >
          <ChevronLeftIcon aria-hidden="true" />
          Geri
        </MenuItem>
        <MenuSeparator />
        {children}
      </div>
    </motion.div>,
    outlet,
  )
}

function MenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  ...props
}: MenuPrimitive.CheckboxItem.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="menu-checkbox-item"
      data-inset={inset}
      className={cn(
        'relative flex cursor-default items-center gap-2.5 rounded-full py-2 pr-8 pl-3 text-[13px] leading-5 font-medium outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-9.5 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=\'size-\'])]:size-4',
        className,
      )}
      checked={checked}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="menu-checkbox-item-indicator"
      >
        <MenuPrimitive.CheckboxItemIndicator>
          <CheckIcon />
        </MenuPrimitive.CheckboxItemIndicator>
      </span>
      {children}
    </MenuPrimitive.CheckboxItem>
  )
}

function MenuRadioGroup({ ...props }: MenuPrimitive.RadioGroup.Props) {
  return (
    <MenuPrimitive.RadioGroup
      data-slot="menu-radio-group"
      {...props}
    />
  )
}

function MenuRadioItem({
  className,
  children,
  inset,
  ...props
}: MenuPrimitive.RadioItem.Props & {
  inset?: boolean
}) {
  return (
    <MenuPrimitive.RadioItem
      data-slot="menu-radio-item"
      data-inset={inset}
      className={cn(
        'relative flex cursor-default items-center gap-2.5 rounded-full py-2 pr-8 pl-3 text-[13px] leading-5 font-medium outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-9.5 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=\'size-\'])]:size-4',
        className,
      )}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="menu-radio-item-indicator"
      >
        <MenuPrimitive.RadioItemIndicator>
          <CheckIcon />
        </MenuPrimitive.RadioItemIndicator>
      </span>
      {children}
    </MenuPrimitive.RadioItem>
  )
}

function MenuSeparator({
  className,
  ...props
}: MenuPrimitive.Separator.Props) {
  return (
    <MenuPrimitive.Separator
      data-slot="menu-separator"
      className={cn('-mx-1.5 my-1.5 h-px bg-border/50', className)}
      {...props}
    />
  )
}

function MenuShortcut({
  className,
  ...props
}: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="menu-shortcut"
      className={cn(
        'ml-auto text-[11px] leading-4 tracking-widest text-muted-foreground group-focus/menu-item:text-accent-foreground',
        className,
      )}
      {...props}
    />
  )
}

type MenuSideOffsetOptions = {
  anchor: { width: number, height: number }
  side: NonNullable<MenuPrimitive.Positioner.Props['side']>
}

function getMenuSideOffset(options: MenuSideOffsetOptions) {
  const { anchor, side } = options
  return side === 'top' || side === 'bottom' ? -anchor.height : -anchor.width
}

function useMenuNavigation() {
  const navigation = React.useContext(MenuNavigationContext)
  if (!navigation) {
    throw new Error('Menu navigation requires MenuContent')
  }
  return navigation
}

export {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuPortal,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
}

function getMenuTriggerRect(element: HTMLElement) {
  const rect = element.getBoundingClientRect()
  const width = element.offsetWidth || rect.width
  const height = element.offsetHeight || rect.height
  // Button feedback scales around its center; anchoring uses the unscaled layout box.
  return new DOMRect(rect.left + (rect.width - width) / 2, rect.top + (rect.height - height) / 2, width, height)
}
