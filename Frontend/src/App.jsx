import "./App.css"
import AuthScreen from "./components/AuthScreen.jsx"
import Dashboard from "./components/Dashboard.jsx"
import { AuthProvider } from "./context/AuthContext.jsx"
import { useAuth } from "./context/auth.js"

function CareflowApp() {
  const { user, loading } = useAuth()

  if (loading) {
    return <main className="loading-screen"><span className="loader" /><p>Getting your care space ready…</p></main>
  }
  return user ? <Dashboard /> : <AuthScreen />
}

export default function App() {
  return (
    <AuthProvider>
      <CareflowApp />
    </AuthProvider>
  )
}