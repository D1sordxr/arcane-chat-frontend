const AVATAR_GRADIENTS = [
  ['#ff885e', '#ff516a'],
  ['#ffcd6a', '#ffa85c'],
  ['#82b1ff', '#665fff'],
  ['#a0de7e', '#54cb68'],
  ['#53edd6', '#28c9b7'],
  ['#72d5fd', '#2a9ef1'],
  ['#e0a2f3', '#d669ed'],
] as const

const SENDER_NAME_COLORS = [
  '#ff8a65',
  '#ffb74d',
  '#9575cd',
  '#81c784',
  '#4dd0e1',
  '#64b5f6',
  '#f06292',
] as const

function hashSeed(seed: string): number {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return hash
}

export function getAvatarGradient(seed: string): readonly [string, string] {
  const index = hashSeed(seed || 'arcane') % AVATAR_GRADIENTS.length
  return AVATAR_GRADIENTS[index]
}

export function getSenderNameColor(seed: string): string {
  const index = hashSeed(seed || 'arcane') % SENDER_NAME_COLORS.length
  return SENDER_NAME_COLORS[index]
}

export function getInitials(label: string): string {
  const trimmed = label.trim()
  if (!trimmed) {
    return '?'
  }
  const parts = trimmed.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return trimmed.slice(0, 2).toUpperCase()
}
