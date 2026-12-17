import type { InfiniteData } from '@tanstack/react-query'
import type { Message, MessagesPage } from './types'

function parseNumericId(id: string): bigint | null {
  if (!/^\d+$/.test(id)) {
    return null
  }
  try {
    return BigInt(id)
  } catch {
    return null
  }
}

export function compareMessagesChronologically(a: Message, b: Message): number {
  const numA = parseNumericId(a.id)
  const numB = parseNumericId(b.id)

  if (numA !== null && numB !== null) {
    if (numA < numB) {
      return -1
    }
    if (numA > numB) {
      return 1
    }
    return 0
  }

  const timeA = Date.parse(a.createdAt)
  const timeB = Date.parse(b.createdAt)
  if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && timeA !== timeB) {
    return timeA - timeB
  }

  if (numA !== null && numB === null) {
    return -1
  }
  if (numA === null && numB !== null) {
    return 1
  }

  return a.id.localeCompare(b.id)
}

export function mergeChatMessages(
  pages: readonly MessagesPage[] | undefined,
  pendingMessages: readonly Message[] = [],
): Message[] {
  const byId = new Map<string, Message>()

  if (pages) {
    for (const page of pages) {
      for (const message of page.messages) {
        const existing = byId.get(message.id)
        if (!existing || message.isEdited) {
          byId.set(message.id, message)
        }
      }
    }
  }

  const confirmedList = Array.from(byId.values())
  const pendingFiltered = pendingMessages.filter((pending) => {
    if (byId.has(pending.id)) {
      return false
    }
    return true
  })

  return [...confirmedList, ...pendingFiltered].sort(compareMessagesChronologically)
}

export function upsertMessageInInfiniteData(
  data: InfiniteData<MessagesPage, string> | undefined,
  incoming: Message,
): InfiniteData<MessagesPage, string> {
  if (!data || data.pages.length === 0) {
    return {
      pages: [
        {
          messages: [incoming],
          nextCursor: '0',
          hasMore: false,
        },
      ],
      pageParams: ['0'],
    }
  }

  let found = false
  const nextPages = data.pages.map((page) => {
    const index = page.messages.findIndex((item) => item.id === incoming.id)
    if (index === -1) {
      return page
    }
    found = true
    const updated = page.messages.slice()
    updated[index] = incoming
    return {
      ...page,
      messages: updated,
    }
  })

  if (found) {
    return {
      ...data,
      pages: nextPages,
    }
  }

  const firstPage = nextPages[0]
  nextPages[0] = {
    ...firstPage,
    messages: [incoming, ...firstPage.messages],
  }

  return {
    ...data,
    pages: nextPages,
  }
}
