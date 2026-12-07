import { QueryClientProvider } from '@tanstack/react-query'
import { isPermissionGranted } from '@tauri-apps/plugin-notification'

import { type as osType } from '@tauri-apps/plugin-os'
import { check } from '@tauri-apps/plugin-updater'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import hotkeys from 'hotkeys-js'
import { createRoot } from 'react-dom/client'

import App from './App'
import * as Gitification from './gitification/index'
import { queryClient } from './lib/queryClient'
import './lib.css'
import 'dayjs/locale/en'

async function main() {
  if (import.meta.env.MODE !== 'production') {
    hotkeys('command+r', (event) => {
      event.preventDefault()
      location.reload()
    })
    ;(globalThis as any).Gitification = Gitification
  }

  dayjs.extend(relativeTime)
  window.addEventListener('contextmenu', (e) => e.preventDefault())

  await Gitification.storage.syncFromDisk()

  if (Gitification.state.currentUser) {
    Gitification.router.navigate('home')
  }

  check()
    .then((update) => {
      if (update != null) {
        Gitification.state.newRelease = update
      }
    })

  Gitification.state.osType = osType()
  document.documentElement.dataset.os = Gitification.state.osType
  Gitification.state.settings.openAtStartup = await Gitification.actions.AutoStart.isEnabled()
    .catch(() => false)

  if (Gitification.state.settings.showSystemNotifications) {
    Gitification.state.settings.showSystemNotifications = await isPermissionGranted()
      .catch(() => false)
  }

  createRoot(document.getElementById('app')!).render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  )
}

main()
