const SHORT_MONTHS_RU = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
] as const

const FULL_MONTHS_GENITIVE_RU = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
] as const

function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value)
}

export function isSameDay(a: string | Date, b: string | Date): boolean {
  const first = toDate(a)
  const second = toDate(b)
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  )
}

export function formatMessageTime(value: string | Date): string {
  const date = toDate(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

export function formatChatListTime(value: string | Date, now: Date = new Date()): string {
  const date = toDate(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  if (isSameDay(date, now)) {
    return formatMessageTime(date)
  }

  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (isSameDay(date, yesterday)) {
    return 'Вчера'
  }

  if (date.getFullYear() === now.getFullYear()) {
    return `${date.getDate()} ${SHORT_MONTHS_RU[date.getMonth()]}`
  }

  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = String(date.getFullYear()).slice(-2)
  return `${day}.${month}.${year}`
}

export function formatDateDivider(value: string | Date, now: Date = new Date()): string {
  const date = toDate(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  if (isSameDay(date, now)) {
    return 'Сегодня'
  }

  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (isSameDay(date, yesterday)) {
    return 'Вчера'
  }

  const month = FULL_MONTHS_GENITIVE_RU[date.getMonth()]
  if (date.getFullYear() === now.getFullYear()) {
    return `${date.getDate()} ${month}`
  }

  return `${date.getDate()} ${month} ${date.getFullYear()}`
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function formatParticipantsCount(count: number): string {
  const mod100 = count % 100
  const mod10 = count % 10
  if (mod100 >= 11 && mod100 <= 14) {
    return `${count} участников`
  }
  if (mod10 === 1) {
    return `${count} участник`
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return `${count} участника`
  }
  return `${count} участников`
}
