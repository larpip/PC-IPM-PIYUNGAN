import { useState } from 'react'
import { supabase } from '../lib/supabase'
import Link from 'next/link'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleReset = async (e) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) alert(error.message)
    else setSent(true)
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ width: '100%', maxWidth: '400px', background: '#fff', borderRadius: '16px', boxShadow: '0 4px 24px rgba(18,130,67,0.10)', padding: '2rem' }}>

        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🔑</div>
          <h1 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#094E27', margin: 0 }}>Lupa Password</h1>
          <p style={{ fontSize: '0.85rem', color: '#888', marginTop: '4px' }}>
            Masukkan email terdaftar, kami akan kirim link reset.
          </p>
        </div>

        {sent ? (
          <div style={{ background: '#D6FCE2', border: '1px solid #56E28D', borderRadius: '8px', padding: '1rem', textAlign: 'center' }}>
            <p style={{ color: '#094E27', fontWeight: 600, margin: 0 }}>✅ Link reset dikirim!</p>
            <p style={{ color: '#128243', fontSize: '0.85rem', marginTop: '4px' }}>Cek inbox email kamu.</p>
          </div>
        ) : (
          <form onSubmit={handleReset} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div>
              <label style={labelStyle}>Email</label>
              <input
                type="email"
                placeholder="Email terdaftar"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={inputStyle}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              style={btnStyle(loading)}
            >
              {loading ? 'Mengirim...' : 'Kirim Link Reset'}
            </button>
          </form>
        )}

        <div style={{ textAlign: 'center', marginTop: '1.25rem' }}>
          <Link href="/" style={{ color: '#1CB15B', fontSize: '0.85rem', textDecoration: 'none', fontWeight: 600 }}>
            ← Kembali ke Login
          </Link>
        </div>
      </div>
    </div>
  )
}

const labelStyle = { display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#094E27', marginBottom: '4px' }
const inputStyle = { width: '100%', padding: '0.55rem 0.75rem', border: '1.5px solid #D6FCE2', borderRadius: '7px', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }
const btnStyle = (loading) => ({
  padding: '0.65rem',
  background: loading ? '#56E28D' : '#1CB15B',
  color: '#fff',
  border: 'none',
  borderRadius: '8px',
  fontWeight: 700,
  fontSize: '1rem',
  cursor: loading ? 'not-allowed' : 'pointer'
})