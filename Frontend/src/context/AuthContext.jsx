import { useEffect, useMemo, useState } from "react"
import { AuthContext } from "./auth.js"
import { api } from "../services/api.js"

const TOKEN_KEY = "careflow_token"

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)))
  const [sessionIssue, setSessionIssue] = useState("")

  useEffect(() => {
    if (!token) return
    let active = true
    api("/auth/me", { token })
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser)
      })
      .catch((error) => {
        if (!active) return
        localStorage.removeItem(TOKEN_KEY)
        setToken(null)
        setSessionIssue(error.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token])

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      sessionIssue,
      async signIn(credentials) {
        const result = await api("/auth/login", { method: "POST", body: credentials })
        localStorage.setItem(TOKEN_KEY, result.token)
        setToken(result.token)
        setUser(result.user)
        setSessionIssue("")
      },
      async register(details) {
        const result = await api("/auth/register", { method: "POST", body: details })
        localStorage.setItem(TOKEN_KEY, result.token)
        setToken(result.token)
        setUser(result.user)
        setSessionIssue("")
      },
      signOut() {
        localStorage.removeItem(TOKEN_KEY)
        setToken(null)
        setUser(null)
        setSessionIssue("")
      },
      clearSessionIssue() {
        setSessionIssue("")
      },
    }),
    [token, user, loading, sessionIssue],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
