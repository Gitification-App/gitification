import * as TauriStore from '@tauri-apps/plugin-store'
import { proxy, subscribe } from 'valtio/vanilla'
import * as Gitification from '../index'
import * as StorageTypes from './types'

export function createStorage() {
  const storePromise = TauriStore.load('.storage.dat', { autoSave: false, defaults: {} })
  const value = proxy<StorageTypes.AppStorageContextV2>({
    version: 2,
    activeUserId: null,
    users: [],
    settings: {
      onlyParticipating: false,
      openAtStartup: false,
      pollInterval: 60,
      soundsEnabled: false,
      showReadNotifications: false,
      showSystemNotifications: true,
      markAsReadOnOpen: true,
      colorPreference: 'system',
    },
  })

  async function save() {
    for (const [key, entry] of Object.entries(value)) {
      const store = await storePromise
      await store.set(key, entry)
    }

    void storePromise.then((store) => store.save())
  }

  subscribe(value, () => {
    void save()
  })

  async function syncFromDisk() {
    const values = await storePromise.then((store) => store.entries())
      .catch(() => [])

    const persistedObject = Object.fromEntries(values)
    let ctx: StorageTypes.AppStorageContextV2

    if (values.length === 0) {
      ctx = value
    }
    else if (persistedObject.version !== value.version) {
      // We need to upgrade from old storage format to new one.
      const oldStorage = persistedObject as unknown as StorageTypes.AppStorageContextV1

      ctx = {
        ...value,
        activeUserId: oldStorage.user?.id ?? null,
        users: (oldStorage.user == null || oldStorage.accessToken == null)
          ? []
          : [{
              user: oldStorage.user,
              accessToken: oldStorage.accessToken ?? '',
            }],
        settings: Object.keys(value.settings)
          .reduce((settings, key) => {
            const value = Reflect.get(oldStorage, key)

            if (value != null) {
              Reflect.set(settings, key, value)
            }

            return settings
          }, { ...value.settings } as StorageTypes.StorageSettings),
      }
      void storePromise.then((store) => store.clear())
    }
    else {
      const persistedContext = Object.fromEntries(values) as Partial<StorageTypes.AppStorageContextV2>

      ctx = {
        ...value,
        ...persistedContext,
        settings: {
          ...value.settings,
          ...persistedContext.settings,
        },
      }
    }

    Object.assign(value, ctx)
  }

  return {
    value,
    syncFromDisk,
    resetSettings() {
      Gitification.actions.requestNotificationPermission()

      value.settings = {
        onlyParticipating: false,
        openAtStartup: false,
        pollInterval: 60,
        soundsEnabled: false,
        showReadNotifications: false,
        showSystemNotifications: true,
        markAsReadOnOpen: true,
        colorPreference: 'system',
      }
    },
    logDisk() {
      storePromise.then((store) => store.entries()).then((entries) => {
        console.log('Storage entries on disk:', Object.fromEntries(entries))
      })
    },
  }
}

export type Storage = ReturnType<typeof createStorage>

export {
  StorageTypes as Types,
}
