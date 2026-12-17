import type { SupportedVoiceContentType } from '@/shared/lib'

export type RestMessageType =
  | 'MESSAGE_TYPE_TEXT'
  | 'MESSAGE_TYPE_VOICE'
  | 'MESSAGE_TYPE_VIDEO'
  | 'MESSAGE_TYPE_FILE'
  | 'MESSAGE_TYPE_UNSPECIFIED'

export interface RestUser {
  user_id: string
  username: string
  email: string
  created_at: string
}

export interface RestParticipant {
  user_id: string
  username: string
  avatar_url: string
}

export interface RestVoice {
  object_key: string
  duration_seconds: number
  waveform: string
}

export interface RestMessage {
  message_id: string
  chat_id: string
  sender_id: string
  type: RestMessageType
  content: string
  voice: RestVoice | null
  is_edited: boolean
  created_at: string
}

export interface RestChatPreview {
  chat_id: string
  name: string
  last_message: RestMessage | null
  unread_count: number
  avatar_url: string
  participants: RestParticipant[]
}

export interface RestPageResponse {
  count: number
  next_cursor: string
  has_more: boolean
}

export interface RegisterRequest {
  username: string
  email: string
  password: string
}

export interface RegisterResponse {
  user_id: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  user_id: string
  username: string
  token: string
}

export interface GetCurrentUserResponse {
  user: RestUser
}

export interface ListUsersResponse {
  users: RestUser[]
  page: RestPageResponse
}

export interface ListChatPreviewsResponse {
  chats: RestChatPreview[]
  page: RestPageResponse
}

export interface CreateChatRequest {
  name: string
  member_ids: string[]
}

export interface CreateChatResponse {
  chat: RestChatPreview
}

export interface AddMemberRequest {
  user_id: string
}

export interface ListMessagesParams {
  limit?: number
  cursor?: string
}

export interface ListMessagesResponse {
  messages: RestMessage[]
  page: RestPageResponse
}

export interface SendMessageRequest {
  content: string
  idempotency_key: string
}

export interface SendMessageResponse {
  message: RestMessage
}

export interface CreateVoiceUploadRequest {
  content_type: SupportedVoiceContentType
  size_bytes: number
}

export interface CreateVoiceUploadResponse {
  object_key: string
  upload_url: string
  expires_at: string
}

export interface SendVoiceMessageRequest {
  object_key: string
  duration_seconds: number
  idempotency_key: string
}

export interface SendVoiceMessageResponse {
  message: RestMessage
}

export interface FieldViolation {
  field: string
  reason: string
  description: string
}

export interface ApiErrorDetail {
  '@type'?: string
  field_violations?: FieldViolation[]
  fieldViolations?: FieldViolation[]
}

export interface ApiErrorResponse {
  code?: number
  message?: string
  details?: ApiErrorDetail[]
}
