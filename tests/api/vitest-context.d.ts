// Values handed from tests/api/global-setup.ts to the test files via provide()/inject().
declare module 'vitest' {
  export interface ProvidedContext {
    baseUrl: string
    databaseUrl: string
  }
}

export {}
