import { LogicalPosition } from '@tauri-apps/api/dpi'
import { Menu } from '@tauri-apps/api/menu'

type ContextMenuItem<T> = {
  text: string
  action: (context: T) => void
}

type ContextMenuEvent = Pick<MouseEvent, 'preventDefault' | 'clientX' | 'clientY'>

export function createContextMenu<T = void>(items: readonly ContextMenuItem<T>[]) {
  let menu: Promise<Menu> | undefined
  let activeRequest: { context: T } | undefined

  return async (event: ContextMenuEvent, context: T) => {
    event.preventDefault()
    const position = new LogicalPosition(event.clientX, event.clientY)
    const request = { context }
    activeRequest = request

    try {
      // Keep the native menu alive after popup() returns so it can dispatch item actions.
      menu ??= Menu.new({
        items: items.map(({ text, action }, index) => ({
          text,
          accelerator: String(index + 1),
          action: () => {
            if (activeRequest) {
              action(activeRequest.context)
            }
          },
        })),
      }).catch((error: unknown) => {
        menu = undefined
        throw error
      })

      const nativeMenu = await menu
      if (activeRequest === request) {
        await nativeMenu.popup(position)
      }
    }
    catch (error) {
      console.error('Failed to open native context menu', error)
    }
  }
}
