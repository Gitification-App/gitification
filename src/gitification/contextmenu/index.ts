import { Menu } from '@tauri-apps/api/menu'

type ContextMenuItem<T> = {
  text: string
  action: (context: T) => void
}

type ContextMenuEvent = Pick<MouseEvent, 'preventDefault'>

export function createContextMenu<T = void>(items: readonly ContextMenuItem<T>[]) {
  let menu: Promise<Menu> | undefined
  let activeRequest: { context: T } | undefined

  return async (event: ContextMenuEvent, context: T) => {
    event.preventDefault()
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
        // Passing no position makes Tauri pop the menu at the current cursor
        // location (screen coordinates). A window-relative position would be
        // wrong inside an NSPopover, where the webview is reparented into the
        // popover panel while the underlying window stays hidden elsewhere.
        await nativeMenu.popup()
      }
    }
    catch (error) {
      console.error('Failed to open native context menu', error)
    }
  }
}
