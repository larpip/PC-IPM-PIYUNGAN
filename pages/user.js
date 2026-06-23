import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/router'

export default function UserPage() {
  const [user, setUser] = useState(null)
  const [candidates, setCandidates] = useState([])
  const [votingOpen, setVotingOpen] = useState(false)
  const [hasVoted, setHasVoted] = useState(false)
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const router = useRouter()

  useEffect(() => { checkUserAndData() }, [])

  const checkUserAndData = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/'); return }
    setUser(user)

    const { data: settings } = await supabase.from('voting_settings').select('voting_open').single()
    setVotingOpen(settings?.voting_open || false)

    const { data: vote } = await supabase.from('user_votes').select('candidate_id').eq('user_id', user.id).single()
    if (vote) setHasVoted(true)

    const { data: cands } = await supabase.from('candidates').select('*').order('id')
    setCandidates(cands || [])
    setLoading(false)
  }

  const handleVote = async () => {
    if (!selected) return alert('Pilih kandidat terlebih dahulu.')
    if (!votingOpen) return alert('Voting belum dibuka.')
    if (hasVoted) return alert('Anda sudah memilih.')

    setSubmitting(true)
    const { error: voteErr } = await supabase.from('user_votes').insert({ user_id: user.id, candidate_id: selected })
    if (voteErr) { alert(voteErr.message); setSubmitting(false); return }

    const candidate = candidates.find(c => c.id === selected)
    const { error: updateErr } = await supabase
      .from('candidates')
      .update({ vote_count: candidate.vote_count + 1 })
      .eq('id', selected)

    if (updateErr) alert(updateErr.message)
    else {
      setHasVoted(true)
      checkUserAndData()
    }
    setSubmitting(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: '#128243', fontWeight: 600 }}>Memuat...</p>
    </div>
  )

  const totalVotes = candidates.reduce((sum, c) => sum + c.vote_count, 0)

  return (
    <div style={{ minHeight: '100vh', background: '#f0fdf4', padding: '1rem' }}>
      <div style={{ maxWidth: '680px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ background: '#094E27', borderRadius: '14px', padding: '1.25rem', textAlign: 'center', marginBottom: '1rem' }}>
          <img src="/logo-ipm.png" style={{ width: '56px', height: '56px', objectFit: 'contain', marginBottom: '0.5rem' }} />
          <h1 style={{ color: '#D6FCE2', fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>PEMILIHAN FORMATUR</h1>
          <p style={{ color: '#56E28D', fontSize: '0.85rem', margin: '2px 0 0' }}>PC IPM PIYUNGAN 2026–2028</p>
        </div>

        {/* User Info */}
        <div style={{ background: '#fff', borderRadius: '12px', padding: '0.75rem 1rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 1px 6px rgba(0,0,0,0.06)' }}>
          <div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#888' }}>Login sebagai</p>
            <p style={{ margin: 0, fontWeight: 700, color: '#094E27', fontSize: '0.95rem' }}>
              {user?.user_metadata?.full_name || user?.email}
            </p>
          </div>
          <button onClick={handleLogout} style={{ padding: '0.4rem 0.9rem', background: '#f5f5f5', border: '1px solid #ddd', borderRadius: '7px', cursor: 'pointer', fontSize: '0.85rem', color: '#555' }}>
            Logout
          </button>
        </div>

        {/* Sudah Vote → Tampilkan Hasil */}
        {hasVoted ? (
          <div style={{ background: '#fff', borderRadius: '14px', padding: '1.25rem', boxShadow: '0 1px 6px rgba(0,0,0,0.06)' }}>
            <div style={{ background: '#D6FCE2', borderRadius: '8px', padding: '0.75rem', textAlign: 'center', marginBottom: '1.25rem' }}>
              <p style={{ margin: 0, color: '#094E27', fontWeight: 700 }}>✅ Suara Anda sudah tercatat</p>
            </div>
            <h3 style={{ color: '#094E27', margin: '0 0 0.75rem', fontSize: '1rem' }}>Hasil Sementara</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {candidates
                .sort((a, b) => b.vote_count - a.vote_count)
                .map(c => {
                  const pct = totalVotes > 0 ? Math.round((c.vote_count / totalVotes) * 100) : 0
                  return (
                    <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <img
                        src={c.photo_url || '/default-avatar.png'}
                        style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '2px solid #D6FCE2' }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                          <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#094E27' }}>{c.name}</span>
                          <span style={{ fontSize: '0.85rem', color: '#128243', fontWeight: 700 }}>{c.vote_count} suara ({pct}%)</span>
                        </div>
                        <div style={{ height: '8px', background: '#D6FCE2', borderRadius: '99px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${pct}%`, background: '#1CB15B', borderRadius: '99px', transition: 'width 0.5s' }} />
                        </div>
                      </div>
                    </div>
                  )
                })}
            </div>
            <p style={{ fontSize: '0.8rem', color: '#aaa', marginTop: '1rem', textAlign: 'center' }}>
              Total suara masuk: <strong>{totalVotes}</strong>
            </p>
          </div>
        ) : (
          /* Belum Vote → Form Voting */
          <div style={{ background: '#fff', borderRadius: '14px', padding: '1.25rem', boxShadow: '0 1px 6px rgba(0,0,0,0.06)' }}>

            {!votingOpen && (
              <div style={{ background: '#FFF3A1', border: '1px solid #FCE244', borderRadius: '8px', padding: '0.75rem', marginBottom: '1rem', textAlign: 'center' }}>
                <p style={{ margin: 0, color: '#774304', fontWeight: 600 }}>⏳ Voting belum dibuka oleh admin</p>
              </div>
            )}

            <h3 style={{ color: '#094E27', margin: '0 0 1rem', fontSize: '1rem' }}>Pilih Kandidat</h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
              {candidates.map(candidate => (
                <div
                  key={candidate.id}
                  onClick={() => votingOpen && setSelected(candidate.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem',
                    padding: '0.75rem',
                    borderRadius: '10px',
                    border: selected === candidate.id ? '2px solid #1CB15B' : '2px solid #e5e7eb',
                    background: selected === candidate.id ? '#f0fdf4' : '#fff',
                    cursor: votingOpen ? 'pointer' : 'not-allowed',
                    opacity: votingOpen ? 1 : 0.65,
                    transition: 'border 0.15s, background 0.15s'
                  }}
                >
                  <img
                    src={candidate.photo_url || '/default-avatar.png'}
                    style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #D6FCE2', flexShrink: 0 }}
                  />
                  <div>
                    <p style={{ margin: 0, fontWeight: 600, color: '#094E27', fontSize: '0.95rem' }}>{candidate.name}</p>
                    {selected === candidate.id && (
                      <p style={{ margin: '2px 0 0', fontSize: '0.75rem', color: '#1CB15B', fontWeight: 600 }}>✓ Dipilih</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={handleVote}
              disabled={!votingOpen || !selected || submitting}
              style={{
                width: '100%', padding: '0.75rem',
                background: (!votingOpen || !selected || submitting) ? '#56E28D' : '#1CB15B',
                color: '#fff', border: 'none', borderRadius: '10px',
                fontWeight: 700, fontSize: '1rem',
                cursor: (!votingOpen || !selected || submitting) ? 'not-allowed' : 'pointer',
                transition: 'background 0.2s'
              }}
            >
              {submitting ? 'Mengirim...' : 'Kirim Suara'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}