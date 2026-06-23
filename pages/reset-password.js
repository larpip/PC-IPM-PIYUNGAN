import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/router'

export default function ResetPassword() {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleUpdate = async (e) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      alert('Password dan konfirmasi tidak sama.')
      return
    }
    if (newPassword.length < 6) {
      alert('Password minimal 6 karakter.')
      return
    }
    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) alert(error.message)
    else {
      alert('Password berhasil diubah. Silakan login.')
      router.push('/')
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ width: '100%', maxWidth: '400px', background: '#fff', borderRadius: '16px', boxShadow: '0 4px 24px rgba(18,130,67,0.10)', padding: '2rem' }}>

        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🔒</div>
          <h1 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#094E27', margin: 0 }}>Buat Password Baru</h1>
        </div>

        <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div>
            <label style={labelStyle}>Password Baru</label>
            <input
              type="password"
              placeholder="Minimal 6 karakter"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Konfirmasi Password</label>
            <input
              type="password"
              placeholder="Ulangi password baru"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              style={inputStyle}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '0.65rem',
              background: loading ? '#56E28D' : '#1CB15B',
              color: '#fff', border: 'none', borderRadius: '8px',
              fontWeight: 700, fontSize: '1rem',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Menyimpan...' : 'Simpan Password Baru'}
          </button>
        </form>
      </div>
    </div>
  )
}

const labelStyle = { display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#094E27', marginBottom: '4px' }
const inputStyle = { width: '100%', padding: '0.55rem 0.75rem', border: '1.5px solid #D6FCE2', borderRadius: '7px', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }