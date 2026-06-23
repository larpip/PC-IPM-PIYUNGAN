import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/router'
import Link from 'next/link'

export default function Login() {
  // 🔍 DEBUG: Cek environment variables (HANYA UNTUK DEBUG)
  console.log('🔍 ENVIRONMENT CHECK:')
  console.log('NEXT_PUBLIC_SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? '✅ ADA' : '❌ TIDAK ADA')
  console.log('NEXT_PUBLIC_SUPABASE_ANON_KEY:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '✅ ADA' : '❌ TIDAK ADA')
  
  // 🔍 DEBUG: Cek apakah supabase client berhasil di-import
  console.log('🔍 Supabase client:', supabase ? '✅ BERHASIL' : '❌ GAGAL')

  const [isRegister, setIsRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    if (isRegister) {
      if (password !== confirmPassword) {
        alert('Password dan konfirmasi password tidak sama.')
        setLoading(false)
        return
      }
      if (password.length < 6) {
        alert('Password minimal 6 karakter.')
        setLoading(false)
        return
      }
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } }
      })
      if (error) alert('Registrasi gagal: ' + error.message)
      else {
        alert('Registrasi berhasil! Silakan login.')
        setIsRegister(false)
        setFullName('')
        setEmail('')
        setPassword('')
        setConfirmPassword('')
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) alert('Login gagal: ' + error.message)
      else router.push('/user')
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ width: '100%', maxWidth: '420px', background: '#fff', borderRadius: '16px', boxShadow: '0 4px 24px rgba(18,130,67,0.10)', padding: '2rem' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <img src="/logo-ipm.png" alt="Logo IPM" style={{ width: '72px', height: '72px', objectFit: 'contain', margin: '0 auto 0.75rem' }} />
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#094E27', margin: 0 }}>PEMILIHAN FORMATUR</h1>
          <p style={{ fontSize: '1rem', fontWeight: 600, color: '#128243', margin: '2px 0 0' }}>PC IPM PIYUNGAN</p>
          <p style={{ fontSize: '0.8rem', color: '#888', margin: '2px 0 0' }}>Periode 2026–2028</p>
        </div>

        {/* Tab Toggle */}
        <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1.5px solid #1CB15B', marginBottom: '1.5rem' }}>
          <button
            onClick={() => setIsRegister(false)}
            style={{
              flex: 1, padding: '0.5rem',
              background: !isRegister ? '#1CB15B' : '#fff',
              color: !isRegister ? '#fff' : '#1CB15B',
              border: 'none', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem'
            }}
          >
            Masuk
          </button>
          <button
            onClick={() => setIsRegister(true)}
            style={{
              flex: 1, padding: '0.5rem',
              background: isRegister ? '#1CB15B' : '#fff',
              color: isRegister ? '#fff' : '#1CB15B',
              border: 'none', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem'
            }}
          >
            Daftar
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {isRegister && (
            <div>
              <label style={labelStyle}>Nama Lengkap</label>
              <input
                type="text"
                placeholder="Masukkan nama lengkap"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                style={inputStyle}
              />
            </div>
          )}
          <div>
            <label style={labelStyle}>Email</label>
            <input
              type="email"
              placeholder="Masukkan email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Password</label>
            <input
              type="password"
              placeholder={isRegister ? 'Minimal 6 karakter' : 'Masukkan password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={inputStyle}
            />
          </div>
          {isRegister && (
            <div>
              <label style={labelStyle}>Konfirmasi Password</label>
              <input
                type="password"
                placeholder="Ulangi password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                style={inputStyle}
              />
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
              transition: 'background 0.2s'
            }}
          >
            {loading ? 'Memproses...' : isRegister ? 'Daftar Sekarang' : 'Masuk'}
          </button>
        </form>

        {/* Lupa Password */}
        {!isRegister && (
          <div style={{ textAlign: 'center', marginTop: '1rem' }}>
            <Link href="/forgot-password" style={{ color: '#B77314', fontSize: '0.85rem', textDecoration: 'none' }}>
              Lupa password?
            </Link>
          </div>
        )}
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
  transition: 'border 0.2s'
}