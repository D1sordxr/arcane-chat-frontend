import type { RestParticipant, RestUser } from '@/shared/api'
import type { User, UserParticipant } from './types'

export function fromRestUser(raw: RestUser): User {
  return {
    id: raw.user_id,
    username: raw.username,
    email: raw.email,
    createdAt: raw.created_at,
  }
}

export function fromRestParticipant(raw: RestParticipant): UserParticipant {
  return {
    id: raw.user_id,
    username: raw.username,
    avatarUrl: raw.avatar_url,
  }
}
