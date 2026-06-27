import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/router'

export default function Login() {
  const [username, setUsername] = useState('')
  const [token, setToken] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  // 🔥 Cek session di localStorage
  useEffect(() => {
    const user = localStorage.getItem('user')
    if (user) {
      const parsed = JSON.parse(user)
      if (parsed.username === 'admin') {
        router.replace('/admin')
      } else {
        router.replace('/user')
      }
    }
  }, [router])

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // 🔥 Cari user di database
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('username', username)
        .maybeSingle()

      if (userError || !userData) {
        setError('Username tidak ditemukan!')
        setLoading(false)
        return
      }

      if (userData.token !== token) {
        setError('Token salah!')
        setLoading(false)
        return
      }

      // 🔥 SIMPAN SESSION KE LOCALSTORAGE
      localStorage.setItem('user', JSON.stringify({
        id: userData.id,
        username: userData.username
      }))

      // 🔥 Redirect berdasarkan role
      if (username === 'admin') {
        router.replace('/admin')
      } else {
        router.replace('/user')
      }

    } catch (err) {
      setError('Terjadi kesalahan: ' + err.message)
    }
    setLoading(false)
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <img src="/logo_ipm.png" alt="Logo IPM" style={styles.logo} />
          <h1 style={styles.title}>PEMILIHAN FORMATUR</h1>
          <p style={styles.subtitle}>PC IPM PIYUNGAN</p>
          <p style={styles.period}>Periode 2026–2028</p>
        </div>

        <form onSubmit={handleLogin} style={styles.form}>
          <div>
            <label style={styles.label}>Username</label>
            <input
              type="text"
              placeholder="Masukkan username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              style={styles.input}
            />
          </div>

          <div>
            <label style={styles.label}>Token</label>
            <div style={styles.tokenWrapper}>
              <input
                type={showToken ? 'text' : 'password'}
                placeholder="Masukkan token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
                style={{ ...styles.input, flex: 1 }}
              />
              <button
                type="button"
                onClick={() => setShowToken(!showToken)}
                style={{
                  ...styles.toggleButton,
                  background: showToken ? '#1CB15B' : '#6b7280'
                }}
              >
                {showToken ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                    <line x1="1" y1="1" x2="23" y2="23"/>
                  </svg>
                )}
              </button>
            </div>
          </div>

          {error && <div style={styles.error}>❌ {error}</div>}

          <button
            type="submit"
            disabled={loading}
            style={{
              ...styles.loginButton,
              background: loading ? '#56E28D' : '#1CB15B',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Memproses...' : 'Login'}
          </button>
        </form>

        <div style={styles.footer}>
          <p>Gunakan username dan token yang diberikan.</p>
        </div>
      </div>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
    background: '#f0fdf4',
  },
  card: {
    width: '100%',
    maxWidth: '420px',
    background: '#fff',
    borderRadius: '16px',
    boxShadow: '0 4px 24px rgba(18,130,67,0.10)',
    padding: '2rem',
  },
  header: {
    textAlign: 'center',
    marginBottom: '1.5rem',
  },
  logo: {
    width: '120px',
    height: '120px',
    objectFit: 'contain',
    margin: '0 auto 0.75rem',
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: 600,
    color: '#094E27',
    margin: 0,
  },
  subtitle: {
    fontSize: '1rem',
    fontWeight: 600,
    color: '#128243',
    margin: '2px 0 0',
  },
  period: {
    fontSize: '0.8rem',
    color: '#888',
    margin: '2px 0 0',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  label: {
    display: 'block',
    fontSize: '0.82rem',
    fontWeight: 600,
    color: '#094E27',
    marginBottom: '4px',
  },
  input: {
    width: '100%',
    padding: '0.55rem 0.75rem',
    border: '1.5px solid #D6FCE2',
    borderRadius: '7px',
    fontSize: '0.95rem',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'Poppins, sans-serif',
  },
  tokenWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  toggleButton: {
    padding: '0.55rem 0.75rem',
    color: '#fff',
    border: 'none',
    borderRadius: '7px',
    cursor: 'pointer',
    fontSize: '0.9rem',
    whiteSpace: 'nowrap',
    minWidth: '60px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    background: '#fee2e2',
    color: '#dc2626',
    padding: '0.75rem',
    borderRadius: '8px',
    fontSize: '0.9rem',
  },
  loginButton: {
    marginTop: '0.25rem',
    padding: '0.65rem',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 600,
    fontSize: '1rem',
    transition: 'background 0.2s',
    fontFamily: 'Poppins, sans-serif',
  },
  footer: {
    textAlign: 'center',
    marginTop: '1.5rem',
    fontSize: '0.8rem',
    color: '#888',
  },
}