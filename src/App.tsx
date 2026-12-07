import { useEffect, useLayoutEffect, useRef } from 'react'
import { actions, auth, router } from './gitification'
import { useGitification } from './hooks/useGitification'
import { useTauriEvent } from './hooks/useTauriEvent'
import { Sidebar } from './ui/Sidebar'
import { AboutView } from './views/AboutView'
import { HomeView } from './views/HomeView'
import { LandingView } from './views/LandingView'
import { SettingsView } from './views/SettingsView'

const views = {
  landing: LandingView,
  home: HomeView,
  settings: SettingsView,
  about: AboutView,
}

export default function App() {
  const { currentUser, settings, threads, theme } = useGitification()
  const hasUnread = threads.some((thread) => thread.unread)
  const polling = useRef(false)
  const View = views[router.route.current]

  useEffect(() => {
    const registration = auth.initialize()
    return () => {
      void registration.then((unlisten) => unlisten())
    }
  }, [])

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.classList.toggle('light', theme === 'light')
    document.documentElement.dataset.theme = theme
    void actions.setPopoverAppearance(theme === 'dark')
  }, [theme])

  useEffect(() => {
    void actions.setMenubarIcon(!hasUnread)
  }, [hasUnread])

  useEffect(() => {
    if (currentUser) {
      void actions.fetchThreads()
    }
  }, [currentUser])

  useTauriEvent('poll_tick', () => {
    if (polling.current || Date.now() - actions.getLastFetchThreadsAt() < settings.pollInterval * 1000) {
      return
    }
    polling.current = true
    void actions.fetchThreads().catch(() => {}).finally(() => {
      polling.current = false
    })
  })

  return (
    <div id="app-container" className="app-shell relative flex w-full overflow-clip">
      <Sidebar />
      <View />
    </div>
  )
}
