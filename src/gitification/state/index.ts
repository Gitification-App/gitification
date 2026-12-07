import type { OsType } from '@tauri-apps/plugin-os'
import type { Update } from '@tauri-apps/plugin-updater'
import type { Option } from '../../types'
import { proxySet } from 'valtio/utils'
import { proxy, ref } from 'valtio/vanilla'
import * as Gitification from '../index'

export type GitificationState = ReturnType<typeof createState>

export function createState() {
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
  const runtime = proxy({
    threads: [] as Gitification.api.Types.Thread[],
    threadLoadStatus: 'idle' as 'idle' | 'syncing' | 'loading' | 'failed',
    checkedThreadIds: proxySet<string>(),
    osType: 'Darwin' as OsType,
    prefersDark: systemTheme.matches,
    update: null as Option<Update>,
  })

  systemTheme.addEventListener('change', (event) => {
    runtime.prefersDark = event.matches
  })

  const state = {
    get threads() {
      return runtime.threads
    },
    set threads(value) {
      runtime.threads = value
    },
    get threadLoadStatus() {
      return runtime.threadLoadStatus
    },
    set threadLoadStatus(value) {
      runtime.threadLoadStatus = value
    },
    get checkedThreadIds() {
      return runtime.checkedThreadIds
    },
    get osType() {
      return runtime.osType
    },
    set osType(value) {
      runtime.osType = value
    },
    get newRelease() {
      return runtime.update
    },
    set newRelease(value) {
      runtime.update = value == null ? null : ref(value)
    },

    get threadLookup() {
      return Object.fromEntries(runtime.threads.map((thread) => [thread.id, thread]))
    },
    get checkedThreads() {
      return runtime.threads.filter((thread) => runtime.checkedThreadIds.has(thread.id))
    },
    get users() {
      return Gitification.storage.value.users
    },
    set users(value) {
      Gitification.storage.value.users = value
    },
    get settings() {
      return Gitification.storage.value.settings
    },
    set settings(value) {
      Gitification.storage.value.settings = value
    },
    get currentUser() {
      return state.users.find(({ user }) => user.id === Gitification.storage.value.activeUserId) ?? null
    },
    set currentUser(user) {
      Gitification.storage.value.activeUserId = user?.user.id ?? null
    },
    get theme(): 'light' | 'dark' {
      const preference = state.settings.colorPreference
      return preference === 'system' ? (runtime.prefersDark ? 'dark' : 'light') : preference
    },
    set theme(value: 'light' | 'dark') {
      state.settings.colorPreference = value
    },
  }

  return Object.assign(state, { runtime })
}
