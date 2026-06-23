import { useState, useEffect } from 'react'

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false)
  const [password, setPassword] = useState('')
  const [candidates, setCandidates] = useState([])
  const [votingOpen, setVotingOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhoto, setNewPhoto] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editPhoto, setEditPhoto] = useState('')
  const [users, setUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [newUserPassword, setNewUserPassword] = useState('')
  const [activeTab, setActiveTab] = useState('voting')
  const [loading, setLoading] = useState(false)

  const fetchData = async () => {
    const [candRes, statusRes, userRes] = await Promise.all([
      fetch('/api/admin/candidates'),
      fetch('/api/admin/voting-status'),
      fetch('/api/admin/users')
    ])
    const cands = await candRes.json()
    const status = await statusRes.json()
    const userList = await userRes.json()
    setCandidates(Array.isArray(cands) ? cands : [])
    setVotingOpen(status?.voting_open || false)
    setUsers(Array.isArray(userList) ? userList : [])
  }

  const handleLogin = async () => {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    })
    if (res.ok) {
      setAuthenticated(true)
      fetchData()
    } else {
      alert('Password salah!')
    }
  }

  const handleToggleVoting = async () => {
    setLoading(true)
    await fetch('/api/admin/toggle-voting', { method: 'POST' })
    await fetchData()
    setLoading(false)
  }

  const handleAddCandidate = async (e) => {
    e.preventDefault()
    if (!newName.trim()) return
    await fetch('/api/admin/candidates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim(), photo_url: newPhoto.trim() })
    })
    setNewName('')
    setNewPhoto('')
    fetchData()
  }

const handleEditCandidate = async (id) => {
  const res = await fetch('/api/admin/candidates', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, name: editName.trim(), photo_url: editPhoto.trim() })
  })
  if (res.ok) {
    setEditingId(null)
    fetchData()
  } else {
    const err = await res.json()
    alert('Gagal mengedit: ' + (err.error || 'Terjadi kesalahan'))
  }
}

  const handleDeleteCandidate = async (id) => {
    if (!confirm('Yakin hapus kandidat ini?')) return
    await fetch(`/api/admin/candidates?id=${id}`, { method: 'DELETE' })
    fetchData()
  }

const handleResetVotes = async () => {
  if (!confirm('Reset semua data suara? Aksi ini tidak bisa dibatalkan.')) return
  const res = await fetch('/api/admin/reset-votes', { method: 'POST' })
  if (res.ok) {
    alert('Semua suara telah direset.')
    fetchData()
  } else {
    const err = await res.json()
    alert('Gagal reset: ' + err.error)
  }
}

  const handleResetPassword = async (userId) => {
    if (!newUserPassword) return alert('Isi password baru terlebih dahulu.')
    const res = await fetch('/api/admin/reset-user-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, newPassword: newUserPassword })
    })
    if (res.ok) {
      alert('Password berhasil direset.')
      setNewUserPassword('')
      setSelectedUser(null)
    } else {
      const err = await res.json()
      alert(err.error)
    }
  }

  const totalVotes = candidates.reduce((sum, c) => sum + (c.vote_count || 0), 0)

  // ─── Login Screen ───────────────────────────────────────────────
  if (!authenticated) {
    return (
      <div style={{ minHeight: '100vh', background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
        <div style={{ width: '100%', maxWidth: '380px', background: '#fff', borderRadius: '16px', boxShadow: '0 4px 24px rgba(18,130,67,0.10)', padding: '2rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '2rem', marginBottom: '4px' }}>⚙️</div>
            <h1 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#094E27', margin: 0 }}>Admin Panel</h1>
            <p style={{ fontSize: '0.82rem', color: '#888', marginTop: '4px' }}>PEMILIHAN FORMATUR PC IPM PIYUNGAN</p>
          </div>
          <label style={labelStyle}>Password Admin</label>
          <input
            type="password"
            placeholder="Masukkan password admin"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleLogin()}
            style={{ ...inputStyle, marginBottom: '0.75rem' }}
          />
          <button onClick={handleLogin} style={btnPrimary}>Masuk</button>
        </div>
      </div>
    )
  }

  // ─── Admin Dashboard ─────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', background: '#f0fdf4', padding: '1rem' }}>
      <div style={{ maxWidth: '860px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ background: '#094E27', borderRadius: '14px', padding: '1rem 1.25rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ color: '#D6FCE2', fontWeight: 700, fontSize: '1.1rem', margin: 0 }}>⚙️ Admin Panel</h1>
            <p style={{ color: '#56E28D', fontSize: '0.8rem', margin: '2px 0 0' }}>PC IPM PIYUNGAN 2026–2028</p>
          </div>
          <button onClick={() => { setAuthenticated(false); setPassword('') }} style={{ padding: '0.4rem 0.9rem', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: '7px', color: '#fff', cursor: 'pointer', fontSize: '0.82rem' }}>
            Logout
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', overflowX: 'auto' }}>
          {[
            { id: 'voting', label: '🗳️ Voting' },
            { id: 'candidates', label: '👤 Kandidat' },
            { id: 'users', label: '👥 Peserta' },
            { id: 'results', label: '📊 Hasil' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '0.5rem 1rem', borderRadius: '8px', border: 'none',
                background: activeTab === tab.id ? '#1CB15B' : '#fff',
                color: activeTab === tab.id ? '#fff' : '#094E27',
                fontWeight: 600, cursor: 'pointer', fontSize: '0.88rem',
                boxShadow: '0 1px 4px rgba(0,0,0,0.06)', whiteSpace: 'nowrap'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── Tab: Voting ─────────────────────────────────────── */}
        {activeTab === 'voting' && (
          <div style={card}>
            <h2 style={cardTitle}>Status Voting</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: votingOpen ? '#1CB15B' : '#B77314' }}>
                  {votingOpen ? '🟢 Voting Sedang Berlangsung' : '🔴 Voting Belum Dibuka'}
                </p>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#888' }}>
                  Total suara masuk: <strong>{totalVotes}</strong>
                </p>
              </div>
              <button
                onClick={handleToggleVoting}
                disabled={loading}
                style={{
                  padding: '0.6rem 1.25rem', borderRadius: '8px', border: 'none',
                  background: votingOpen ? '#B77314' : '#1CB15B',
                  color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem'
                }}
              >
                {loading ? '...' : votingOpen ? 'Tutup Voting' : 'Buka Voting'}
              </button>
            </div>
            <hr style={{ margin: '1.25rem 0', borderColor: '#f0f0f0' }} />
            <div>
              <p style={{ margin: '0 0 0.5rem', fontSize: '0.88rem', fontWeight: 600, color: '#094E27' }}>⚠️ Reset Data Suara</p>
              <p style={{ margin: '0 0 0.75rem', fontSize: '0.82rem', color: '#888' }}>Menghapus semua data suara dan mengulang voting dari awal.</p>
              <button onClick={handleResetVotes} style={{ padding: '0.5rem 1rem', background: '#fff', border: '1.5px solid #e53e3e', color: '#e53e3e', borderRadius: '7px', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem' }}>
                Reset Semua Suara
              </button>
            </div>
          </div>
        )}

        {/* ── Tab: Kandidat ───────────────────────────────────── */}
        {activeTab === 'candidates' && (
          <div style={card}>
            <h2 style={cardTitle}>Manajemen Kandidat</h2>

            {/* Form Tambah */}
            <form onSubmit={handleAddCandidate} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1.25rem', alignItems: 'flex-end' }}>
              <div style={{ flex: '1 1 180px' }}>
                <label style={labelStyle}>Nama Kandidat</label>
                <input type="text" placeholder="Nama lengkap" value={newName} onChange={e => setNewName(e.target.value)} required style={inputStyle} />
              </div>
              <div style={{ flex: '1 1 220px' }}>
                <label style={labelStyle}>URL Foto (opsional)</label>
                <input type="text" placeholder="https://..." value={newPhoto} onChange={e => setNewPhoto(e.target.value)} style={inputStyle} />
              </div>
              <button type="submit" style={{ ...btnPrimary, padding: '0.55rem 1.2rem', whiteSpace: 'nowrap' }}>+ Tambah</button>
            </form>

            {/* Daftar Kandidat */}
            {candidates.length === 0 ? (
              <p style={{ color: '#aaa', textAlign: 'center', padding: '2rem 0' }}>Belum ada kandidat.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {candidates.map(c => (
                  <div key={c.id} style={{ border: '1.5px solid #e5e7eb', borderRadius: '10px', padding: '0.75rem', background: '#fafafa' }}>
                    {editingId === c.id ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'flex-end' }}>
                        <input value={editName} onChange={e => setEditName(e.target.value)} style={{ ...inputStyle, flex: '1 1 160px' }} placeholder="Nama" />
                        <input value={editPhoto} onChange={e => setEditPhoto(e.target.value)} style={{ ...inputStyle, flex: '1 1 200px' }} placeholder="URL Foto" />
                        <button onClick={() => handleEditCandidate(c.id)} style={{ ...btnPrimary, padding: '0.5rem 0.9rem' }}>Simpan</button>
                        <button onClick={() => setEditingId(null)} style={{ padding: '0.5rem 0.9rem', border: '1px solid #ddd', background: '#fff', borderRadius: '7px', cursor: 'pointer' }}>Batal</button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <img src={c.photo_url || '/default-avatar.png'} style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #D6FCE2', flexShrink: 0 }} />
                        <div style={{ flex: 1 }}>
                          <p style={{ margin: 0, fontWeight: 600, color: '#094E27' }}>{c.name}</p>
                          <p style={{ margin: 0, fontSize: '0.78rem', color: '#888' }}>{c.vote_count || 0} suara</p>
                        </div>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            onClick={() => { setEditingId(c.id); setEditName(c.name); setEditPhoto(c.photo_url || '') }}
                            style={{ padding: '0.35rem 0.75rem', background: '#FFF3A1', border: '1px solid #FCE244', borderRadius: '6px', cursor: 'pointer', fontSize: '0.82rem', color: '#774304', fontWeight: 600 }}
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteCandidate(c.id)}
                            style={{ padding: '0.35rem 0.75rem', background: '#fff5f5', border: '1px solid #feb2b2', borderRadius: '6px', cursor: 'pointer', fontSize: '0.82rem', color: '#e53e3e', fontWeight: 600 }}
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Peserta ────────────────────────────────────── */}
        {activeTab === 'users' && (
          <div style={card}>
            <h2 style={cardTitle}>Daftar Peserta ({users.length})</h2>
            {users.length === 0 ? (
              <p style={{ color: '#aaa', textAlign: 'center', padding: '2rem 0' }}>Belum ada peserta terdaftar.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {users.map(u => (
                  <div key={u.id} style={{ border: '1.5px solid #e5e7eb', borderRadius: '10px', padding: '0.75rem', background: '#fafafa', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div>
                      <p style={{ margin: 0, fontWeight: 600, color: '#094E27', fontSize: '0.9rem' }}>{u.full_name || '—'}</p>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: '#888' }}>{u.email}</p>
                    </div>
                    <button
                      onClick={() => setSelectedUser(u.id)}
                      style={{ padding: '0.35rem 0.75rem', background: '#FFF3A1', border: '1px solid #FCE244', borderRadius: '6px', cursor: 'pointer', fontSize: '0.82rem', color: '#774304', fontWeight: 600 }}
                    >
                      Reset Password
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Hasil ──────────────────────────────────────── */}
        {activeTab === 'results' && (
          <div style={card}>
            <h2 style={cardTitle}>Hasil Voting</h2>
            <p style={{ margin: '0 0 1rem', fontSize: '0.85rem', color: '#888' }}>Total suara: <strong style={{ color: '#094E27' }}>{totalVotes}</strong></p>
            {candidates.length === 0 ? (
              <p style={{ color: '#aaa', textAlign: 'center', padding: '2rem 0' }}>Belum ada data.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {candidates
                  .sort((a, b) => b.vote_count - a.vote_count)
                  .map((c, i) => {
                    const pct = totalVotes > 0 ? Math.round((c.vote_count / totalVotes) * 100) : 0
                    return (
                      <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={{ fontSize: '1.1rem', fontWeight: 700, color: i === 0 ? '#EAA922' : '#aaa', width: '24px', textAlign: 'center' }}>
                          {i + 1}
                        </span>
                        <img src={c.photo_url || '/default-avatar.png'} style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #D6FCE2' }} />
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                            <span style={{ fontWeight: 600, color: '#094E27' }}>{c.name}</span>
                            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1CB15B' }}>{c.vote_count} ({pct}%)</span>
                          </div>
                          <div style={{ height: '8px', background: '#D6FCE2', borderRadius: '99px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${pct}%`, background: i === 0 ? '#EAA922' : '#1CB15B', borderRadius: '99px' }} />
                          </div>
                        </div>
                      </div>
                    )
                  })}
              </div>
            )}
          </div>
        )}

      </div>

      {/* Modal Reset Password */}
      {selectedUser && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', zIndex: 50 }}>
          <div style={{ background: '#fff', borderRadius: '14px', padding: '1.5rem', maxWidth: '360px', width: '100%' }}>
            <h3 style={{ margin: '0 0 0.75rem', color: '#094E27' }}>Reset Password Peserta</h3>
            <label style={labelStyle}>Password Baru</label>
            <input
              type="password"
              placeholder="Minimal 6 karakter"
              value={newUserPassword}
              onChange={e => setNewUserPassword(e.target.value)}
              style={{ ...inputStyle, marginBottom: '1rem' }}
            />
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button onClick={() => { setSelectedUser(null); setNewUserPassword('') }} style={{ padding: '0.5rem 1rem', background: '#f5f5f5', border: '1px solid #ddd', borderRadius: '7px', cursor: 'pointer' }}>
                Batal
              </button>
              <button onClick={() => handleResetPassword(selectedUser)} style={btnPrimary}>
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const card = { background: '#fff', borderRadius: '14px', padding: '1.25rem', boxShadow: '0 1px 6px rgba(0,0,0,0.06)' }
const cardTitle = { margin: '0 0 1rem', color: '#094E27', fontSize: '1rem', fontWeight: 700 }
const labelStyle = { display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#094E27', marginBottom: '4px' }
const inputStyle = { width: '100%', padding: '0.55rem 0.75rem', border: '1.5px solid #D6FCE2', borderRadius: '7px', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }
const btnPrimary = { padding: '0.55rem 1rem', background: '#1CB15B', color: '#fff', border: 'none', borderRadius: '7px', fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem' }