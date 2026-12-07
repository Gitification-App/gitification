import type { MouseEvent as ReactMouseEvent } from 'react'
import type { MinimalRepository, Thread } from '../gitification/api/types'
import {
  CircleAlert,
  CircleCheck,
  GitCommitHorizontal,
  GitPullRequest,
  LoaderCircle,
  Mail,
  MessageCircle,
  RefreshCw,
  Tag,
  Users,
  X,
} from 'lucide-react'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import * as Gitification from '../gitification'
import { createContextMenu } from '../gitification/contextmenu'
import { useKey } from '../hooks/useKey'
import { useTauriEvent } from '../hooks/useTauriEvent'
import { Page } from '../ui/Page'

function getGroupedThreads() {
  return Object.entries(Gitification.utils.object.groupBy(
    Gitification.state.threads,
    (thread) => `::${thread.repository.id}`,
  ))
}

function handleRepoClick(event: ReactMouseEvent | null, repo: Gitification.api.Types.MinimalRepository, threads: Gitification.api.Types.Thread[]) {
  if (event?.ctrlKey || event?.metaKey) {
    for (const thread of threads) {
      Gitification.actions.selectThread(thread)
    }

    return
  }

  Gitification.actions.openURL(`https://github.com/${repo.full_name}`)
}

function handleThreadShiftClick(thread: Gitification.api.Types.Thread) {
  const flatThreads = getGroupedThreads().flatMap(([, threads]) => threads)
  const index = flatThreads.findIndex((t) => t.id === thread.id)

  if (index === -1) {
    return
  }

  const lastCheckedThreadId = Gitification.state.checkedThreads.at(-1)?.id

  if (lastCheckedThreadId == null) {
    Gitification.actions.selectThread(thread)
    return
  }

  const lastCheckedThreadIndex = flatThreads.findIndex((t) => t.id === lastCheckedThreadId)

  if (lastCheckedThreadIndex === -1) {
    Gitification.actions.selectThread(thread)
    return
  }

  const [start, end] = index < lastCheckedThreadIndex
    ? [index, lastCheckedThreadIndex]
    : [lastCheckedThreadIndex, index]

  for (let i = start; i <= end; i++) {
    Gitification.actions.selectThread(flatThreads[i])
  }
}

async function handleThreadClick(event: ReactMouseEvent | null, thread: Gitification.api.Types.Thread) {
  if (event?.shiftKey) {
    handleThreadShiftClick(thread)
    return
  }

  if (event?.ctrlKey || event?.metaKey) {
    Gitification.actions.toggleThreadSelection(thread)
    return
  }

  if (Gitification.state.currentUser == null) {
    return
  }

  if (event) {
    Gitification.actions.clearThreadSelection()
  }

  const data = await Gitification.utils.github.createThreadHtmlURL({
    thread,
    user: Gitification.state.currentUser,
  })

  if (data == null) {
    return
  }

  Gitification.actions.openURL(data)
  Gitification.actions.markThreadAsRead(thread)
}

const showThreadContextMenu = createContextMenu([
  {
    text: 'Open',
    action: () => {
      for (const thread of Gitification.state.checkedThreads) {
        void handleThreadClick(null, thread)
      }
    },
  },
  {
    text: 'Mark as Read',
    action: () => {
      for (const thread of Gitification.state.checkedThreads) {
        void Gitification.actions.markThreadAsRead(thread)
      }
    },
  },
  {
    text: 'Unsubscribe',
    action: () => {},
  },
])

const showRepoContextMenu = createContextMenu<MinimalRepository>([
  {
    text: 'Select all notifications',
    action: (repo) => {
      for (const thread of Gitification.state.threads) {
        if (thread.repository.id === repo.id) {
          Gitification.actions.selectThread(thread)
        }
      }
    },
  },
  {
    text: 'Open repository',
    action: (repo) => {
      Gitification.actions.openURL(`https://github.com/${repo.full_name}`)
    },
  },
])

const threadIcons: Record<string, typeof X> = {
  Issue: CircleAlert,
  PullRequest: GitPullRequest,
  CheckSuite: RefreshCw,
  Commit: GitCommitHorizontal,
  Discussion: MessageCircle,
  Release: Tag,
  RepositoryVulnerabilityAlert: CircleAlert,
  RepositoryInvitation: Mail,
  TeamDiscussion: Users,
}

export function HomeView() {
  const { actions, state } = Gitification
  const { threads, threadLoadStatus } = state

  useKey('cmd+a,ctrl+a', () => {
    for (const thread of state.threads) {
      actions.selectThread(thread)
    }
  }, { prevent: true })
  useKey('esc', actions.clearThreadSelection)
  useTauriEvent('window:hidden', actions.clearThreadSelection)

  useEffect(() => {
    const app = document.getElementById('app')
    function clearOnEmptySpace(event: MouseEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
        return
      }
      if (event.target instanceof Element && !event.target.closest('button')) {
        actions.clearThreadSelection()
      }
    }
    app?.addEventListener('mousedown', clearOnEmptySpace)
    return () => {
      app?.removeEventListener('mousedown', clearOnEmptySpace)
      actions.clearThreadSelection()
    }
  }, [actions])

  if (threadLoadStatus === 'loading' || threadLoadStatus === 'failed' || threads.length === 0) {
    const loading = threadLoadStatus === 'loading'
    const failed = threadLoadStatus === 'failed'
    return (
      <Page>
        <div className="m-auto flex max-w-full flex-col items-center gap-2 p-3 text-center">
          {loading ? <LoaderCircle className="size-4 animate-spin text-primary" /> : failed ? <CircleAlert className="size-4 text-primary" /> : <CircleCheck className="size-4 text-primary" />}
          {(loading || failed) && (
            <h1 className="text-xl font-semibold text-foreground">
              {loading ? 'Loading...' : 'Network Error'}
            </h1>
          )}
          <p className="text-sm text-muted-foreground">
            {loading ? 'Fetching threads from github.' : failed ? 'Couldn\'t fetch threads from github.' : 'No threads to show.'}
          </p>
          {!loading && (
            <Button
              className="mt-2"
              appearance="glass"
              variant="neutral"
              size="lg"
              onClick={failed
                ? undefined
                : () => {
                    void actions.fetchThreads(true)
                  }}
            >
              {failed ? 'Retry' : 'Refetch'}
            </Button>
          )}
        </div>
      </Page>
    )
  }

  return <NotificationList />
}

function NotificationList() {
  const { checkedThreadIds } = Gitification.state

  return (
    <Page scrollClassName="notification-scroll">
      <div className="grid gap-4">
        {getGroupedThreads().map(([repositoryId, repoThreads]) => {
          const repo = repoThreads[0].repository
          return (
            <section key={repositoryId} className="flex min-w-0 flex-col gap-1.5">
              <button
                type="button"
                className="repository-heading sticky top-2 z-20 flex min-h-9 w-full min-w-0 items-center gap-2 rounded-lg px-2 text-left text-foreground"
                onClick={(event) => handleRepoClick(event, repo, repoThreads)}
                onContextMenu={(event) => {
                  Gitification.actions.clearThreadSelection()
                  void showRepoContextMenu(event, repo)
                }}
              >
                <img draggable={false} className="size-5 shrink-0 rounded-full" src={repo.owner.avatar_url} alt="" />
                <span className="min-w-0 truncate text-sm font-medium">{repo.full_name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  (
                  {repoThreads.length}
                  )
                </span>
              </button>
              {repoThreads.map((thread) => (
                <ThreadRow key={thread.id} thread={thread} checked={checkedThreadIds.has(thread.id)} />
              ))}
            </section>
          )
        })}
      </div>
    </Page>
  )
}

function ThreadRow({ thread, checked, ...props }: React.ComponentProps<'button'> & { thread: Thread, checked: boolean }) {
  const Icon = threadIcons[thread.subject.type] ?? X
  const reason = Gitification.i18n.reason[thread.reason]

  return (
    <button
      {...props}
      type="button"
      aria-pressed={checked}
      className="notification-row relative flex min-w-0 items-center gap-3 rounded-2xl border px-3 py-2.5 text-left"
      onClick={(event) => {
        void handleThreadClick(event, thread)
      }}
      onContextMenu={(event) => {
        if (!Gitification.state.checkedThreadIds.has(thread.id)) {
          Gitification.actions.clearThreadSelection()
          Gitification.actions.selectThread(thread)
        }
        void showThreadContextMenu(event)
      }}
    >
      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={`truncate text-[14px] font-medium ${thread.unread ? 'text-foreground' : 'text-muted-foreground'}`}>
          {thread.subject.title}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {reason}
          {' '}
          -
          {Gitification.utils.date.fromNow(thread.updated_at)}
        </span>
      </span>
    </button>
  )
}
