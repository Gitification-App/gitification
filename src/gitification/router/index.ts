import type { Option } from '../../types'
import { proxy } from 'valtio/vanilla'

export const routes = ['home', 'landing', 'settings', 'about'] as const
export type RouteName = typeof routes[number]

export function createRouter(defaultPage: RouteName) {
  const route = proxy({
    previous: null as Option<RouteName>,
    current: defaultPage,
  })

  function navigate(page: RouteName) {
    if (!routes.includes(page)) {
      throw new Error(`Invalid route: ${page}`)
    }

    route.previous = route.current
    route.current = page
  }

  function isCurrent(page: RouteName) {
    return route.current === page
  }

  return { route, navigate, isCurrent }
}

export type Router = ReturnType<typeof createRouter>
