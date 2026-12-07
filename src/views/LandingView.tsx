import { Button } from '@/components/ui/button'
import logo from '../assets/img/icon.png'
import { auth, i18n } from '../gitification'
import { Page } from '../ui/Page'

export function LandingView() {
  return (
    <Page>
      <div className="m-auto flex max-w-full flex-col items-center gap-2 p-3 text-center">
        <img src={logo} alt="" className="mb-2 size-16 rounded-full object-cover" width="64" height="64" />
        <h1 className="text-xl font-semibold text-foreground">Welcome to Gitification</h1>
        <p className="text-sm text-muted-foreground">Let's start by logging in with your GitHub account.</p>
        <Button className="mt-2" size="sm" onClick={auth.openAuthorization}>{i18n.loginViaGithub}</Button>
      </div>
    </Page>
  )
}
