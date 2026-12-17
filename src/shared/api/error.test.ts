import { describe, expect, it } from 'vitest'
import {
  ApiError,
  extractFieldViolations,
  localizeApiErrorMessage,
  parseApiErrorResponse,
} from './error'

describe('shared/api/error', () => {
  it('parses grpc-gateway BadRequest field_violations into fieldErrors', () => {
    const payload = {
      code: 3,
      message: 'validation failed: email(string.email); password(string.min_len)',
      details: [
        {
          '@type': 'type.googleapis.com/google.rpc.BadRequest',
          field_violations: [
            {
              field: 'email',
              reason: 'string.email',
              description: 'value must be a valid email address',
            },
            {
              field: 'password',
              reason: 'string.min_len',
              description: 'value length must be at least 8 characters',
            },
          ],
        },
      ],
    }

    const error = parseApiErrorResponse(400, payload, 'req-123')

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
    expect(error.code).toBe(3)
    expect(error.requestId).toBe('req-123')
    expect(error.violations).toHaveLength(2)
    expect(error.fieldErrors).toEqual({
      email: 'value must be a valid email address',
      password: 'value length must be at least 8 characters',
    })
  })

  it('supports camelCase fieldViolations fallback', () => {
    const violations = extractFieldViolations({
      details: [
        {
          '@type': 'type.googleapis.com/google.rpc.BadRequest',
          fieldViolations: [
            {
              field: 'username',
              reason: 'string.pattern',
              description: 'invalid username format',
            },
          ],
        },
      ],
    })

    expect(violations).toEqual([
      {
        field: 'username',
        reason: 'string.pattern',
        description: 'invalid username format',
      },
    ])
  })

  it('falls back to status-based message when payload is non-object', () => {
    const error = parseApiErrorResponse(500, null)
    expect(error.status).toBe(500)
    expect(error.violations).toEqual([])
    expect(error.fieldErrors).toEqual({})
    expect(error.message).toBe('Внутренняя ошибка сервера')
  })

  it('localizes known backend error messages', () => {
    expect(
      localizeApiErrorMessage(new ApiError({ status: 401, message: 'invalid credentials' })),
    ).toBe('Неверный email или пароль')

    expect(
      localizeApiErrorMessage(new ApiError({ status: 409, message: 'user already exists' })),
    ).toBe('Пользователь с таким email уже существует')

    expect(
      localizeApiErrorMessage(
        new ApiError({ status: 409, message: 'user is already a chat member' }),
      ),
    ).toBe('Пользователь уже является участником чата')
  })
})
