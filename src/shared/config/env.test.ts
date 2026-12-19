import { describe, expect, it } from 'vitest'
import { resolveMediaBaseUrl } from './env'

describe('resolveMediaBaseUrl', () => {
  it('returns empty string when unset', () => {
    expect(resolveMediaBaseUrl(undefined, { protocol: 'https:', hostname: 'worker.example.invalid' })).toBe('')
  })

  it('trims trailing slash on absolute url', () => {
    expect(resolveMediaBaseUrl('https://s3.example.invalid/voices///')).toBe('https://s3.example.invalid/voices')
  })

  it('derives origin from window location when configured with leading port', () => {
    expect(
      resolveMediaBaseUrl(':8443/voices/', { protocol: 'https:', hostname: 'worker.example.invalid' }),
    ).toBe('https://worker.example.invalid:8443/voices')
  })

  it('keeps relative port value when window location is unavailable', () => {
    expect(resolveMediaBaseUrl(':8443/voices', undefined)).toBe(':8443/voices')
  })
})
