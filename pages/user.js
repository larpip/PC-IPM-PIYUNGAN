import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/router'

export default function UserVote() {
  const [candidates, setCandidates] = useState([])
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(false)
  const [hasVoted, setHasVoted] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const user = localStorage.getItem('user')
    if (!user) {
      router.push('/')
      return
    }
    loadCandidates()
    checkVoteStatus()
  }, [])

  const loadCandidates = async () => {
    const { data } = await supabase
      .from('candidates')
      .select('*')
      .order('created_at')
    setCandidates(data || [])
  }

  const checkVoteStatus = async () => {
    const user = JSON.parse(localStorage.getItem('user'))
    const { data } = await supabase
      .from('votes')
      .select('*')
      .eq('user_id', user.id)
      .single()
    
    if (data) setHasVoted(true)
  }

  const handleVote = async () => {
    if (!selected) {
      alert('Pilih kandidat dulu!')
      return
    }

    setLoading(true)
    const user = JSON.parse(localStorage.getItem('user'))

    const { error } = await supabase
      .from('votes')
      .insert([{ user_id: user.id, candidate_id: selected }])

    if (error) {
      alert('Gagal vote: ' + error.message)
    } else {
      alert('✅ Vote berhasil!')
      setHasVoted(true)
    }
    setLoading(false)
  }

  const handleLogout = () => {
    localStorage.removeItem('user')
    router.push('/')
  }

  if (hasVoted) {
    return (
      <div style={{ minHeight: '100vh', background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
        <div style={{ background: '#fff', borderRadius: '16px', padding: '2rem', maxWidth: '400px', textAlign: 'center' }}>
          <h1>✅ Terima Kasih!</h1>
          <p style={{ color: '#555' }}>Anda sudah melakukan voting.</p>
          <button onClick={handleLogout} style={{ marginTop: '1rem', padding: '0.65rem 2rem', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
            Logout
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f0fdf4', padding: '2rem' }}>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h1 style={{ color: '#094E27' }}>🗳️ Pilih Kandidat</h1>
          <button onClick={handleLogout} style={{ padding: '0.5rem 1rem', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
            Logout
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
          {candidates.map((candidate) => (
            <div
              key={candidate.id}
              onClick={() => setSelected(candidate.id)}
              style={{
                textAlign: 'center',
                background: selected === candidate.id ? '#d1fae5' : '#fff',
                border: selected === candidate.id ? '3px solid #1CB15B' : '1px solid #e5e7eb',
                borderRadius: '12px',
                padding: '1rem',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {candidate.image_url ? (
                <img 
                  src={candidate.image_url} 
                  alt={candidate.name}
                  style={{ 
                    width: '120px', 
                    height: '120px', 
                    borderRadius: '50%', 
                    objectFit: 'cover',
                    margin: '0 auto 0.75rem',
                    display: 'block',
                    background: '#e5e7eb'
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none'
                    e.target.parentElement.innerHTML += `<div style="width:120px;height:120px;border-radius:50%;background:#e5e7eb;display:flex;align-items:center;justify-content:center;margin:0 auto 0.75rem;font-size:3rem;">📷</div>`
                  }}
                />
              ) : (
                <div style={{ width: '120px', height: '120px', borderRadius: '50%', background: '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem', fontSize: '3rem' }}>
                  🗳️
                </div>
              )}
              <h3 style={{ margin: 0 }}>{candidate.name}</h3>
              {selected === candidate.id && (
                <div style={{ marginTop: '0.5rem', color: '#1CB15B', fontWeight: 'bold' }}>✅ Dipilih</div>
              )}
            </div>
          ))}
        </div>

        {candidates.length === 0 && (
          <p style={{ textAlign: 'center', color: '#888', padding: '2rem' }}>Belum ada kandidat.</p>
        )}

        <button
          onClick={handleVote}
          disabled={loading || candidates.length === 0}
          style={{
            marginTop: '1.5rem',
            padding: '0.75rem',
            background: loading || candidates.length === 0 ? '#56E28D' : '#1CB15B',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            fontWeight: 700,
            fontSize: '1rem',
            cursor: loading || candidates.length === 0 ? 'not-allowed' : 'pointer',
            width: '100%'
          }}
        >
          {loading ? 'Memproses...' : 'Vote Sekarang'}
        </button>
      </div>
    </div>
  )
}