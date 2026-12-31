import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'

// El Request de Node rechaza el AbortSignal de jsdom que le pasa React Router al navegar.
const NodeRequest = globalThis.Request
vi.stubGlobal(
  'Request',
  class extends NodeRequest {
    constructor(input: RequestInfo | URL, init: RequestInit = {}) {
      const { signal, ...rest } = init
      void signal
      super(input, rest)
    }
  },
)

afterEach(() => localStorage.clear())
