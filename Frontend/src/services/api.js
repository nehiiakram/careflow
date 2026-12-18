const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "")

export async function api(path, { token, method = "GET", body, signal } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers["Content-Type"] = "application/json"

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
    credentials: "include",
  })
  const text = await response.text()
  let data = {}
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      throw new Error("The server returned an unreadable response. Please try again.")
    }
  }
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status}).`)
  }
  return data
}
