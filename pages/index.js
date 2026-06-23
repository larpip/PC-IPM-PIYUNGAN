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

  // Cek session
  useEffect(() => {
    const user = localStorage.getItem('user')
    if (user) {
      const parsed = JSON.parse(user)
      if (parsed.username === 'admin') {
        router.push('/admin')
      } else {
        router.push('/user')
      }
    }
  }, [])

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    // 🔍 DEBUG: Cek environment variables
    console.log('🔍 ENVIRONMENT CHECK:')
    console.log('URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? '✅ ADA' : '❌ TIDAK ADA')
    console.log('ANON_KEY:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '✅ ADA' : '❌ TIDAK ADA')
    console.log('Username input:', username)
    console.log('Token input:', token)

    try {
      // 1. Cari user di database
      console.log('🔍 Mencari user dengan username:', username)
      
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('username', username)
        .maybeSingle() // Ganti .single() dengan .maybeSingle() biar ga error kalau data kosong

      console.log('📦 Data user dari database:', userData)
      console.log('❌ Error dari database:', userError)

      if (userError) {
        console.error('❌ Error detail:', userError)
        setError('Gagal koneksi ke database: ' + userError.message)
        setLoading(false)
        return
      }

      if (!userData) {
        setError('Username tidak ditemukan!')
        setLoading(false)
        return
      }

      // 2. Cek token
      console.log('🔍 Token di database:', userData.token)
      console.log('🔍 Token dari input:', token)
      
      if (userData.token !== token) {
        setError('Token salah!')
        setLoading(false)
        return
      }

      // 3. Simpan session di localStorage
      localStorage.setItem('user', JSON.stringify({
        id: userData.id,
        username: userData.username
      }))

      // 4. Redirect
      if (username === 'admin') {
        router.push('/admin')
      } else {
        router.push('/user')
      }

    } catch (err) {
      console.error('❌ ERROR GLOBAL:', err)
      setError('Terjadi kesalahan: ' + err.message)
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ width: '100%', maxWidth: '420px', background: '#fff', borderRadius: '16px', boxShadow: '0 4px 24px rgba(18,130,67,0.10)', padding: '2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <img src="/logo-ipm.png" alt="Logo IPM" style={{ width: '72px', height: '72px', objectFit: 'contain', margin: '0 auto 0.75rem' }} />
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#094E27', margin: 0 }}>PEMILIHAN FORMATUR</h1>
          <p style={{ fontSize: '1rem', fontWeight: 600, color: '#128243', margin: '2px 0 0' }}>PC IPM PIYUNGAN</p>
          <p style={{ fontSize: '0.8rem', color: '#888', margin: '2px 0 0' }}>Periode 2026–2028</p>
        </div>

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div>
            <label style={labelStyle}>Username</label>
            <input
              type="text"
              placeholder="Masukkan username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Token</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type={showToken ? 'text' : 'password'}
                placeholder="Masukkan token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
                style={{ ...inputStyle, flex: 1 }}
              />
              <button
                type="button"
                onClick={() => setShowToken(!showToken)}
                style={{
                  padding: '0.55rem 0.75rem',
                  background: showToken ? '#1CB15B' : '#6b7280',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '7px',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  whiteSpace: 'nowrap',
                  minWidth: '60px'
                }}
              >
                {showToken ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          {error && (
            <div style={{ background: '#fee2e2', color: '#dc2626', padding: '0.75rem', borderRadius: '8px', fontSize: '0.9rem' }}>
              ❌ {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: '0.25rem',
              padding: '0.65rem',
              background: loading ? '#56E28D' : '#1CB15B',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 700,
              fontSize: '1rem',
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Memproses...' : 'Login'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.8rem', color: '#888' }}>
          <p>Gunakan username dan token yang diberikan.</p>
        </div>
      </div>
    </div>
  )
}

const labelStyle = {
  display: 'block',
  fontSize: '0.82rem',
  fontWeight: 600,
  color: '#094E27',
  marginBottom: '4px'
}

const inputStyle = {
  width: '100%',
  padding: '0.55rem 0.75rem',
  border: '1.5px solid #D6FCE2',
  borderRadius: '7px',
  fontSize: '0.95rem',
  outline: 'none',
  boxSizing: 'border-box',
}