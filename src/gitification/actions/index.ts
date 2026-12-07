import type { StorageUser } from '../storage/types'
import { invoke } from '@tauri-apps/api/core'
import * as AutoStart from '@tauri-apps/plugin-autostart'

import { isPermissionGranted, requestPermission, sendNotification } from '@tauri-apps/plugin-notification'
import { exit, relaunch } from '@tauri-apps/plugin-process'
import { open } from '@tauri-apps/plugin-shell'
import { InvokeCommand } from '../../constants'
import { queryClient } from '../../lib/queryClient'
import * as Gitification from '../index'

let lastFetchThreadsAt = 0
let latestThreadRequest = 0
let nextThreadAccountKey = 0
// Scope requests to the account instance without putting access tokens in query keys.
const threadAccountKeys = new WeakMap<StorageUser, number>()

export function requestNotificationPermission() {
  return requestPermission()
}

export function getLastFetchThreadsAt() {
  return lastFetchThreadsAt
}

export function openURL(url: string) {
  open(url)
}

export async function showWindow() {
  await invoke(InvokeCommand.ShowWindow)
}

export async function markThreadAsRead(thread: Gitification.api.Types.Thread) {
  if (Gitification.state.currentUser == null) {
    return
  }

  Gitification.state.checkedThreadIds.delete(thread.id)

  if (Gitification.state.settings.showReadNotifications) {
    thread.unread = false
    return
  }
  else {
    Gitification.state.threads = Gitification.state.threads
      .filter((t) => t.id !== thread.id)
  }

  Gitification.api.markThreadAsRead(thread.id, Gitification.state.currentUser.accessToken)
}

export function selectThread(thread: Gitification.api.Types.Thread) {
  Gitification.state.checkedThreadIds.add(thread.id)
}

export function deselectThread(thread: Gitification.api.Types.Thread) {
  Gitification.state.checkedThreadIds.delete(thread.id)
}

export { AutoStart }

export function clearThreadSelection() {
  Gitification.state.checkedThreadIds.clear()
}

export function toggleThreadSelection(thread: Gitification.api.Types.Thread) {
  const set = Gitification.state.checkedThreadIds
  if (set.has(thread.id)) {
    set.delete(thread.id)
  }
  else {
    set.add(thread.id)
  }
}

export function unsubscribeThread(thread: Gitification.api.Types.Thread) {
  if (Gitification.state.currentUser == null) {
    return
  }

  Gitification.state.checkedThreadIds.delete(thread.id)
  Gitification.state.threads = Gitification.state.threads
    .filter((t) => t.id !== thread.id)

  Gitification.api.markThreadAsRead(thread.id, Gitification.state.currentUser.accessToken)
  Gitification.api.unsubscribeThread(thread.id, Gitification.state.currentUser.accessToken)
}

export function resetThreadsState() {
  Gitification.state.checkedThreadIds.clear()
  Gitification.state.threads = []
  Gitification.state.threadLoadStatus = 'idle'
}

export function logout(id: StorageUser['user']['id']) {
  const user = Gitification.state.users
    .find(({ user }) => user.id === id) ?? null

  if (user == null) {
    return
  }

  Gitification.state.users = Gitification.state.users
    .filter((item) => item.user.id !== user.user.id)

  const nextUser = Gitification.state.users.at(0)

  if (nextUser) {
    switchToAccount(nextUser.user.id)
    return
  }

  resetThreadsState()
  Gitification.state.currentUser = null
  Gitification.router.navigate('landing')
}

export function switchToAccount(userId: Gitification.api.Types.SimpleUser['id']) {
  if (Gitification.state.currentUser?.user.id === userId) {
    return
  }

  resetThreadsState()
  Gitification.state.currentUser = Gitification.state.users
    .find(({ user }) => user.id === userId) ?? null
  fetchThreads(true)
  Gitification.router.navigate('home')
}

export function quitApp() {
  exit(0)
}

export function playNotificationSound() {
  if (Gitification.state.settings.soundsEnabled) {
    invoke(InvokeCommand.PlayNotificationSound)
  }
}

export async function pushThreadNotification(thread: Gitification.api.Types.Thread) {
  if (import.meta.env.DEV) {
    // It crashes the app on dev mode.
    return
  }

  if (Gitification.state.settings.showSystemNotifications) {
    if (await isPermissionGranted()) {
      sendNotification({
        title: thread.repository.full_name,
        body: thread.subject.title,
      })
    }
  }
}

export async function fetchThreads(withLoader = false) {
  const { currentUser, settings } = Gitification.state
  if (currentUser == null) {
    return
  }

  let accountKey = threadAccountKeys.get(currentUser)
  if (accountKey == null) {
    accountKey = ++nextThreadAccountKey
    threadAccountKeys.set(currentUser, accountKey)
  }

  const request = ++latestThreadRequest
  const { showReadNotifications: all, onlyParticipating } = settings

  lastFetchThreadsAt = Date.now()

  if (withLoader) {
    clearThreadSelection()
  }

  Gitification.state.threadLoadStatus = withLoader ? 'loading' : 'syncing'

  const threads = await queryClient.fetchQuery({
    queryKey: ['github-notifications', accountKey, all, onlyParticipating],
    queryFn: async () => {
      const [threads] = await Gitification.api.getThreads({
        all,
        accessToken: currentUser.accessToken,
        onlyParticipating,
      })
      return threads
    },
  }).catch(() => null)

  if (request !== latestThreadRequest || Gitification.state.currentUser !== currentUser) {
    return
  }

  if (threads == null) {
    Gitification.state.threadLoadStatus = 'failed'
    return
  }

  const newThreads = Gitification.utils.array.filterNewItems(
    Gitification.state.threads,
    threads,
    (thread) => thread.id,
  )

  const newUnread = newThreads.find((thread) => thread.unread)

  if (newUnread) {
    playNotificationSound()
    pushThreadNotification(newUnread)
  }

  Gitification.state.threads = threads
  Gitification.state.threadLoadStatus = 'idle'
}

export async function setMenubarIcon(isTemplate: boolean) {
  await invoke(InvokeCommand.SetIconTemplate, { isTemplate })
}

export function setPopoverAppearance(isDark: boolean) {
  return invoke(InvokeCommand.SetPopoverAppearance, { isDark })
}

let installing = false
export async function updateApp() {
  if (installing || Gitification.state.newRelease == null) {
    return
  }

  installing = true

  try {
    await Gitification.state.newRelease.downloadAndInstall()
    await relaunch()
  }
  catch {
    installing = false
  }
}
