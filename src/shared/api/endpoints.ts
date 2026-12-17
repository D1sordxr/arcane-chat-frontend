import { apiRequest } from './client'
import type {
  AddMemberRequest,
  CreateChatRequest,
  CreateChatResponse,
  CreateVoiceUploadRequest,
  CreateVoiceUploadResponse,
  GetCurrentUserResponse,
  ListChatPreviewsResponse,
  ListMessagesParams,
  ListMessagesResponse,
  ListUsersResponse,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  SendMessageRequest,
  SendMessageResponse,
  SendVoiceMessageRequest,
  SendVoiceMessageResponse,
} from './types'

export const authApi = {
  register: (body: RegisterRequest) =>
    apiRequest<RegisterResponse>('/v1/auth/register', {
      method: 'POST',
      body,
      skipAuthHandler: true,
    }),

  login: (body: LoginRequest) =>
    apiRequest<LoginResponse>('/v1/auth/login', {
      method: 'POST',
      body,
      skipAuthHandler: true,
    }),

  logout: () =>
    apiRequest<Record<string, never>>('/v1/auth/logout', {
      method: 'POST',
      body: {},
      skipAuthHandler: true,
    }),

  getCurrentUser: (options?: { skipAuthHandler?: boolean; signal?: AbortSignal }) =>
    apiRequest<GetCurrentUserResponse>('/v1/auth/me', {
      method: 'GET',
      skipAuthHandler: options?.skipAuthHandler ?? true,
      signal: options?.signal,
    }),
}

export const usersApi = {
  listUsers: (signal?: AbortSignal) =>
    apiRequest<ListUsersResponse>('/v1/users', {
      method: 'GET',
      signal,
    }),
}

export const chatsApi = {
  listChatPreviews: (signal?: AbortSignal) =>
    apiRequest<ListChatPreviewsResponse>('/v1/chats', {
      method: 'GET',
      signal,
    }),

  createChat: (body: CreateChatRequest) =>
    apiRequest<CreateChatResponse>('/v1/chats', {
      method: 'POST',
      body,
    }),

  addMember: (chatId: string, body: AddMemberRequest) =>
    apiRequest<Record<string, never>>(`/v1/chats/${encodeURIComponent(chatId)}/members`, {
      method: 'POST',
      body,
    }),
}

export const messagesApi = {
  listMessages: (chatId: string, params: ListMessagesParams = {}, signal?: AbortSignal) => {
    const query = new URLSearchParams()
    query.set('page.limit', String(params.limit ?? 50))
    query.set('page.cursor', params.cursor ?? '0')
    return apiRequest<ListMessagesResponse>(
      `/v1/chats/${encodeURIComponent(chatId)}/messages?${query.toString()}`,
      {
        method: 'GET',
        signal,
      },
    )
  },

  sendMessage: (chatId: string, body: SendMessageRequest) =>
    apiRequest<SendMessageResponse>(`/v1/chats/${encodeURIComponent(chatId)}/messages`, {
      method: 'POST',
      body,
    }),

  createVoiceUpload: (chatId: string, body: CreateVoiceUploadRequest) =>
    apiRequest<CreateVoiceUploadResponse>(
      `/v1/chats/${encodeURIComponent(chatId)}/voice-uploads`,
      {
        method: 'POST',
        body,
      },
    ),

  sendVoiceMessage: (chatId: string, body: SendVoiceMessageRequest) =>
    apiRequest<SendVoiceMessageResponse>(
      `/v1/chats/${encodeURIComponent(chatId)}/voice-messages`,
      {
        method: 'POST',
        body,
      },
    ),
}
