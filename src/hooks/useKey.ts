import hotkeys from 'hotkeys-js'
import { useEffect, useEffectEvent } from 'react'

type Options = {
  active?: boolean
  prevent?: boolean
  allowInMenu?: boolean
}

export function useKey(keys: string, callback: () => void, { active = true, prevent = false, allowInMenu = false }: Options = {}) {
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (!allowInMenu && (event.defaultPrevented || document.querySelector('[role="menu"][data-open]'))) {
      return
    }
    if (prevent) {
      event.preventDefault()
    }
    if (!event.repeat) {
      callback()
    }
  })

  useEffect(() => {
    if (!active) {
      return
    }

    const listener = (event: KeyboardEvent) => handleKey(event)
    hotkeys(keys, listener)
    return () => {
      hotkeys.unbind(keys, listener)
    }
  }, [active, keys])
}
