import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'

// Vite sustituye __APP_VERSION__ en build; en pruebas se define aquí.
;(globalThis as Record<string, unknown>)['__APP_VERSION__'] = '0.1.0'
