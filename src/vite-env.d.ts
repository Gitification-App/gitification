/// <reference types="vite/client" />

type ImportMetaEnv = {
  readonly VITE_CLIENT_SECRET: string
  readonly VITE_CLIENT_ID: string
}

type ImportMeta = {
  readonly env: ImportMetaEnv
}

declare let __APP_VERSION__: string
