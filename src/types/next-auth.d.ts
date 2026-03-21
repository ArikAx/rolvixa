import 'next-auth'
import 'next-auth/jwt'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      name?: string | null
      email?: string | null
      image?: string | null
      emailVerified?: Date | null
      mfaEnabled?: boolean
      mfaVerified?: boolean
    }
  }

  interface User {
    id?: string
    emailVerified?: Date | null
    mfaEnabled?: boolean
    mfaVerified?: boolean
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string
    emailVerified?: Date | null
    mfaEnabled?: boolean
    mfaVerified?: boolean
  }
}
