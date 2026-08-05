import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { getProfile, saveProfile, clearProfile } from '../services/storage'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // undefined = still reading storage; null = no profile; object = signed in
  const [profile, setProfile] = useState(undefined)

  useEffect(() => {
    setProfile(getProfile())
  }, [])

  const signIn = useCallback(details => setProfile(saveProfile(details)), [])

  const signOut = useCallback(() => {
    clearProfile()
    setProfile(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        profile,
        // Kept as `session` so existing consumers don't have to change.
        session: profile,
        loading: profile === undefined,
        isAuthenticated: !!profile,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuthContext() {
  return useContext(AuthContext)
}
