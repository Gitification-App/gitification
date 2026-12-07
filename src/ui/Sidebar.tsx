import type { ComponentProps, KeyboardEvent } from 'react'
import type { DropdownMenuActionItem } from '@/components/DropdownMenu/DropdownMenu'
import {
  Bell,
  CircleHelp,
  GitFork,
  House,
  LoaderCircle,
  MoreHorizontal,
  RefreshCw,
  Settings,
  SquareArrowDown,
  UserRound,
  UserRoundPlus,
} from 'lucide-react'
import { useState } from 'react'
import { DropdownMenu } from '@/components/DropdownMenu/DropdownMenu'
import { TabBar } from '@/components/LightGlassTabBar/LightGlassTabBar'
import { ToolbarGroup } from '@/components/ToolbarGroup/ToolbarGroup'
import { Button } from '@/components/ui/button'
import { actions, auth, router, state } from '../gitification'
import { useKey } from '../hooks/useKey'
import { useTauriEvent } from '../hooks/useTauriEvent'

const repository = 'https://github.com/Gitification-App/gitification'
const digitKey = /^\d$/

export function Sidebar() {
  const [menu, setMenu] = useState<'account' | 'more' | null>(null)
  const { currentUser, newRelease, threadLoadStatus } = state
  const loading = threadLoadStatus === 'loading' || threadLoadStatus === 'syncing'
  const accounts = [...state.users].sort(({ user: a }, { user: b }) => a.login.localeCompare(b.login))

  const moreItems = [
    { label: 'About', icon: CircleHelp, onSelect: () => router.navigate('about') },
    { label: 'Report bug', icon: Bell, onSelect: () => actions.openURL(`${repository}/issues/new`) },
    { label: 'See Repository', icon: GitFork, onSelect: () => actions.openURL(repository) },
    ...(newRelease
      ? [{
          label: 'Update Gitification',
          icon: SquareArrowDown,
          onSelect: () => {
            void actions.updateApp()
          },
        }]
      : []),
  ] satisfies DropdownMenuActionItem[]

  function toggleMenu(value: 'account' | 'more') {
    actions.clearThreadSelection()
    setMenu((open) => open === value ? null : value)
  }

  useKey('.', () => toggleMenu('more'), { allowInMenu: true })
  useKey('p', () => toggleMenu('account'), { active: Boolean(currentUser), allowInMenu: true })
  useKey('r', () => {
    void actions.fetchThreads(true)
  }, { allowInMenu: true })
  useTauriEvent('window:hidden', () => setMenu(null))

  function handleMenuKey(event: KeyboardEvent, value: 'account' | 'more') {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
      return
    }

    const index = digitKey.test(event.key) ? Number(event.key) - 1 : -1
    const account = value === 'account' ? accounts[index] : undefined
    const action = value === 'more' ? moreItems[index]?.onSelect : undefined

    if (!account && !action && !(value === 'account' && event.key === 'n')) {
      return
    }

    event.preventDefault()
    event.stopPropagation()

    if (event.repeat) {
      return
    }

    if (account) {
      actions.switchToAccount(account.user.id)
    }
    else if (action) {
      action()
    }
    else {
      auth.openAuthorization()
    }

    setMenu(null)
  }

  function renderMenu(value: 'account' | 'more', props: ComponentProps<typeof DropdownMenu>) {
    return (
      <DropdownMenu
        {...props}
        side="right"
        align={value === 'account' ? 'start' : 'end'}
        open={menu === value}
        onKeyDownCapture={(event) => handleMenuKey(event, value)}
        onOpenChange={(open) => {
          if (open) {
            actions.clearThreadSelection()
          }
          setMenu((current) => open ? value : current === value ? null : current)
        }}
      />
    )
  }

  const navigationItems: ComponentProps<typeof TabBar>['items'] = [
    {
      value: 'home',
      label: 'Home',
      title: 'Home',
      icon: <House className="size-[18px]!" />,
      onClick: () => router.navigate(currentUser ? 'home' : 'landing'),
    },
    {
      value: 'settings',
      label: 'Settings',
      title: 'Settings',
      icon: <Settings className="size-[18px]!" />,
      onClick: () => router.navigate('settings'),
    },
    {
      value: 'account',
      label: 'Profile',
      title: currentUser ? `${currentUser.user.login} [p]` : 'Profile',
      icon: currentUser
        ? <img src={currentUser.user.avatar_url} alt="" className="size-6 rounded-full" draggable={false} />
        : <UserRound />,
      render: (trigger) => renderMenu('account', currentUser
        ? {
            trigger,
            variant: 'select',
            value: String(currentUser.user.id),
            onValueChange: (value) => {
              if (value === 'add') {
                auth.openAuthorization()
              }
              else {
                actions.switchToAccount(Number(value))
              }
            },
            items: [
              ...accounts.map(({ user }) => ({
                value: String(user.id),
                label: user.login,
                icon: <img src={user.avatar_url} alt="" className="size-4 rounded-full" />,
              })),
              { value: 'add', label: 'Add Account', icon: UserRoundPlus },
            ],
          }
        : {
            trigger,
            items: [{ label: 'Add Account', icon: UserRoundPlus, onSelect: auth.openAuthorization }],
          }),
    },
  ]

  const moreButton = (
    <Button
      aria-label="Menu"
      aria-current={router.isCurrent('about') ? 'page' : undefined}
      title={newRelease ? 'Menu [.] · A new version is available' : 'Menu [.]'}
      className="size-[42px]"
    >
      <MoreHorizontal className="size-[18px]!" aria-hidden="true" />
      {newRelease && <span className="absolute right-2.5 top-2.5 size-1.5 rounded-full bg-primary" />}
    </Button>
  )

  const activeRoute = router.route.current

  return (
    <aside className="sidebar pointer-events-none absolute inset-y-3 left-3 z-30 flex flex-col justify-between gap-3">
      <TabBar
        aria-label="Gitification navigation"
        className="sidebar-navigation"
        orientation="vertical"
        hideLabels
        items={navigationItems}
        value={activeRoute === 'landing' ? 'home' : activeRoute}
      />
      <ToolbarGroup
        role="group"
        aria-label="Gitification actions"
        orientation="vertical"
        className="self-center"
      >
        <Button
          aria-label="Reload"
          title="Fetch Notifications [r]"
          className="size-[42px]"
          onClick={() => {
            void actions.fetchThreads(true)
          }}
        >
          {loading
            ? <LoaderCircle aria-hidden="true" className="size-[18px]! animate-spin" />
            : <RefreshCw aria-hidden="true" className="size-[18px]!" />}
        </Button>
        {renderMenu('more', { trigger: moreButton, items: moreItems })}
      </ToolbarGroup>
    </aside>
  )
}
