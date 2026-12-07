import { useQuery } from '@tanstack/react-query'
import markdownit from 'markdown-it'
import { Page, PageHeader } from '../ui/Page'

const markdown = markdownit()

export function AboutView() {
  const { data: changelog = '', isError } = useQuery({
    queryKey: ['changelog'],
    queryFn: async ({ signal }) => {
      const response = await fetch('https://raw.githubusercontent.com/Gitification-App/gitification/refs/heads/main/CHANGELOG.md', { signal })
      return markdown.render(response.ok ? await response.text() : 'Failed to load changelog')
    },
  })

  return (
    <Page top={<PageHeader>About</PageHeader>}>
      <div className="space-y-5">
        <h2 className="text-xl font-medium text-foreground">
          Gitification
          {' '}
          <span className="font-mono text-xs text-primary">{__APP_VERSION__}</span>
        </h2>
        <section className="space-y-3 border-t border-border pt-4">
          <h3 className="text-lg font-semibold text-foreground">Changelog</h3>
          <div className="prose" dangerouslySetInnerHTML={{ __html: isError ? 'Failed to load changelog' : changelog }} />
        </section>
      </div>
    </Page>
  )
}
