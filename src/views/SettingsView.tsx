import type { ReactNode } from 'react'
import { MoreHorizontal, Power, RefreshCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { DropdownMenu } from '@/components/DropdownMenu/DropdownMenu'
import { GlassSegmentedControl } from '@/components/GlassSegmentedControl/GlassSegmentedControl'
import { ToolbarGroup } from '@/components/ToolbarGroup/ToolbarGroup'
import { Button } from '@/components/ui/button'
import { actions, state, storage } from '../gitification'
import { useTauriEvent } from '../hooks/useTauriEvent'
import { Page, PageHeader } from '../ui/Page'

function SettingsGroup({ title, children }: { title: string, children: ReactNode }) {
  return (
    <section className="space-y-1">
      <h2 className="px-3 text-[13px] font-semibold text-foreground">{title}</h2>
      <div className="settings-card divide-y divide-border rounded-2xl border border-(--card-border)">{children}</div>
    </section>
  )
}

function SettingsItem({ title, children }: { title: ReactNode, children: ReactNode }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-2 px-3 py-1.5">
      <span className="min-w-0 text-[13px] text-foreground">{title}</span>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

const toggleOptions = [{ value: 'On', label: 'On' }, { value: 'Off', label: 'Off' }] as const

function Toggle({ label, value, onChange }: { label: string, value: boolean, onChange: (value: boolean) => void }) {
  return (
    <SettingsItem title={label}>
      <GlassSegmentedControl
        aria-label={label}
        value={value ? 'On' : 'Off'}
        options={toggleOptions}
        onValueChange={(value) => onChange(value === 'On')}
      />
    </SettingsItem>
  )
}

export function SettingsView() {
  const { settings, users } = state
  const [menuOpen, setMenuOpen] = useState(false)
  useTauriEvent('window:hidden', () => setMenuOpen(false), menuOpen)

  async function changeAutostart(value: boolean) {
    settings.openAtStartup = value
    try {
      await (value ? actions.AutoStart.enable() : actions.AutoStart.disable())
    }
    catch {
      settings.openAtStartup = !value
    }
  }

  async function changeSystemNotifications(value: boolean) {
    settings.showSystemNotifications = value
    if (value && await actions.requestNotificationPermission() === 'denied') {
      settings.showSystemNotifications = false
    }
  }

  return (
    <Page top={(
      <PageHeader actions={(
        <ToolbarGroup role="group" aria-label="Settings actions">
          <DropdownMenu
            align="end"
            open={menuOpen}
            onOpenChange={setMenuOpen}
            trigger={(
              <Button aria-label="More settings actions" className="aspect-square">
                <MoreHorizontal aria-hidden="true" />
              </Button>
            )}
            items={[
              { label: 'Reset settings', icon: RefreshCw, onSelect: storage.resetSettings },
              { label: 'Quit Application', icon: Power, variant: 'destructive', onSelect: actions.quitApp },
            ]}
          />
        </ToolbarGroup>
      )}
      >
        Settings
      </PageHeader>
    )}
    >
      <div className="space-y-3">
        <SettingsGroup title="Appearance">
          <SettingsItem title="Theme">
            <GlassSegmentedControl
              aria-label="Theme"
              value={settings.colorPreference}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
                { value: 'system', label: 'System' },
              ]}
              onValueChange={(value) => {
                settings.colorPreference = value
              }}
            />
          </SettingsItem>
        </SettingsGroup>
        <SettingsGroup title="System">
          <Toggle label="Open at startup" value={settings.openAtStartup} onChange={changeAutostart} />
          <Toggle
            label="Sounds"
            value={settings.soundsEnabled}
            onChange={(value) => {
              settings.soundsEnabled = value
              if (value) {
                actions.playNotificationSound()
              }
            }}
          />
          <Toggle label="System notifications" value={settings.showSystemNotifications} onChange={changeSystemNotifications} />
        </SettingsGroup>
        <SettingsGroup title="Notifications">
          <Toggle
            label="Show read notifications"
            value={settings.showReadNotifications}
            onChange={(value) => {
              settings.showReadNotifications = value
            }}
          />
          <Toggle
            label="Only participating"
            value={settings.onlyParticipating}
            onChange={(value) => {
              settings.onlyParticipating = value
            }}
          />
          <SettingsItem title={(
            <>
              Poll interval
              {' '}
              <button type="button" title="Gitification fetches notifications from GitHub at a regular interval. You can set the interval here." className="font-mono text-xs text-primary">?</button>
            </>
          )}
          >
            <GlassSegmentedControl
              aria-label="Poll interval"
              value={settings.pollInterval}
              options={([30, 60, 90, 120] as const).map((value) => ({ value, label: value }))}
              onValueChange={(value) => {
                settings.pollInterval = value
              }}
            />
          </SettingsItem>
        </SettingsGroup>
        {users.length > 0 && (
          <SettingsGroup title="Accounts">
            {users.map(({ user }) => (
              <SettingsItem
                key={user.id}
                title={(
                  <span className="flex items-center gap-2">
                    <img src={user.avatar_url} alt="" className="size-6 rounded-full" />
                    <span className="truncate">{user.login}</span>
                  </span>
                )}
              >
                <Button title="Log out" aria-label={`Log out ${user.login}`} appearance="glass" variant="destructive" size="icon-sm" onClick={() => actions.logout(user.id)}>
                  <Trash2 className="size-4" />
                </Button>
              </SettingsItem>
            ))}
          </SettingsGroup>
        )}
      </div>
    </Page>
  )
}
