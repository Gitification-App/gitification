import type { Event, EventName } from '@tauri-apps/api/event'
import { listen } from '@tauri-apps/api/event'
import { useEffect, useEffectEvent } from 'react'

export function useTauriEvent<T>(key: EventName, callback: (event: Event<T>) => void, active = true) {
  const handleEvent = useEffectEvent(callback)

  useEffect(() => {
    if (!active) {
      return
    }

    let disposed = false
    const registration = listen<T>(key, (event) => {
      if (!disposed) {
        handleEvent(event)
      }
    })

    return () => {
      disposed = true
      void registration.then((unlisten) => unlisten())
    }
  }, [active, key])
}
