import { useSyncExternalStore } from 'react'
import { subscribe } from 'valtio/vanilla'
import { router, state, storage } from '../gitification'

let revision = 0
const listeners = new Set<() => void>()

function publish() {
  revision += 1
  listeners.forEach((listener) => listener())
}

subscribe(router.route, publish)
subscribe(state.runtime, publish)
subscribe(storage.value, publish)

function subscribeToGitification(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useGitification() {
  useSyncExternalStore(subscribeToGitification, () => revision)
  return state
}
