'use client'

import type { LucideIcon } from 'lucide-react'
import type { ComponentProps, ReactElement, ReactNode } from 'react'
import { isValidElement } from 'react'
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/menu'

export type DropdownMenuDivider = { type: 'divider', id?: string }

type DropdownMenuItemContent = {
  id?: string
  label: ReactNode
  icon?: LucideIcon | ReactElement
  disabled?: boolean
}

export type DropdownMenuActionItem = DropdownMenuDivider | (DropdownMenuItemContent & (
  | {
    type?: 'action'
    variant?: 'default' | 'destructive'
    onSelect?: () => void
    href?: string
    target?: ComponentProps<'a'>['target']
    active?: boolean
  }
  | { type: 'submenu', items: readonly DropdownMenuActionItem[] }
))

export type DropdownMenuSelectItem<Value extends string = string> = DropdownMenuDivider
  | { type: 'label', id?: string, label: string } | (
  DropdownMenuItemContent & { value: Value }
)

type ActionItemRenderOptions = {
  item: DropdownMenuActionItem
  index: number
}

type DropdownMenuCommonProps = ComponentProps<typeof MenuContent>
  & Pick<ComponentProps<typeof Menu>, 'open' | 'defaultOpen' | 'onOpenChange' | 'onOpenChangeComplete'> & {
    trigger: ReactElement
    label?: string
  }

export type DropdownMenuProps<Value extends string = string> = DropdownMenuCommonProps & (
  | {
    variant?: 'action'
    items: readonly DropdownMenuActionItem[]
    value?: never
    onValueChange?: never
  }
  | {
    variant: 'select'
    items: readonly DropdownMenuSelectItem<Value>[]
    value: Value
    onValueChange: (value: Value) => void
  }
)

export function DropdownMenu<Value extends string = string>(props: DropdownMenuProps<Value>) {
  const {
    trigger,
    label,
    variant,
    items,
    value,
    onValueChange,
    backdrop = true,
    open,
    defaultOpen,
    onOpenChange,
    onOpenChangeComplete,
    children,
    ...attrs
  } = props
  const content = (() => {
    if (variant === 'select') {
      return (
        <MenuRadioGroup
          value={value}
          onValueChange={(nextValue) => {
            const item = items.find((item) => !('type' in item) && item.value === nextValue)
            if (!item || 'type' in item || item.disabled) {
              return
            }
            onValueChange(item.value)
          }}
        >
          {items.map((item, index) => {
            if ('type' in item && item.type === 'label') {
              return <MenuLabel key={item.id ?? `label-${index}`}>{item.label}</MenuLabel>
            }
            if ('type' in item) {
              return <MenuSeparator key={item.id ?? `divider-${index}`} />
            }
            return (
              <MenuRadioItem
                key={item.value}
                value={item.value}
                disabled={item.disabled}
                closeOnClick
              >
                {renderItemIcon(item.icon)}
                {item.label}
              </MenuRadioItem>
            )
          })}
        </MenuRadioGroup>
      )
    }
    return items.map((item, index) => renderActionItem({ item, index }))
  })()

  return (
    <Menu
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      <MenuTrigger
        render={trigger}
        data-field-trigger={variant === 'select' ? '' : undefined}
      />
      <MenuContent backdrop={backdrop} {...attrs}>
        {children}
        <MenuGroup>
          {label && <MenuLabel>{label}</MenuLabel>}
          {content}
        </MenuGroup>
      </MenuContent>
    </Menu>
  )
}

function renderActionItem(options: ActionItemRenderOptions): ReactNode {
  const { item, index } = options
  const key = item.id ?? `item-${index}`
  if (item.type === 'divider') {
    return <MenuSeparator key={key} />
  }
  if (item.type === 'submenu') {
    return (
      <MenuSub key={key}>
        <MenuSubTrigger disabled={item.disabled}>
          {renderItemIcon(item.icon)}
          {item.label}
        </MenuSubTrigger>
        <MenuSubContent>
          {item.items.map((child, childIndex) => renderActionItem({ item: child, index: childIndex }))}
        </MenuSubContent>
      </MenuSub>
    )
  }

  return (
    <MenuItem
      key={key}
      variant={item.variant}
      disabled={item.disabled}
      aria-current={item.active ? 'page' : undefined}
      onClick={() => {
        if (item.disabled) {
          return
        }
        item.onSelect?.()
      }}
      render={item.href
        ? (
            <a
              href={item.href}
              target={item.target}
              rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
            />
          )
        : undefined}
    >
      {renderItemIcon(item.icon)}
      {item.label}
    </MenuItem>
  )
}

function renderItemIcon(icon: LucideIcon | ReactElement | undefined) {
  if (!icon) {
    return null
  }
  if (isValidElement(icon)) {
    return icon
  }
  const Icon = icon
  return <Icon className="size-4!" aria-hidden="true" />
}
