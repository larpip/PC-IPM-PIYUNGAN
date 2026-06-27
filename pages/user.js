import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/router'

export default function UserPage() {
  const [user, setUser] = useState(null)
  const [candidates, setCandidates] = useState([])
  const [votingOpen, setVotingOpen] = useState(false)
  const [selected, setSelected] = useState([]) // array of candidate ids
  const [hasVoted, setHasVoted] = useState(false) // sudah memilih 7?
  const [votedCount, setVotedCount] = useState(0) // berapa yang sudah dipilih
  const [votedIds, setVotedIds] = useState([]) // id kandidat yang sudah dipilih
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const router = useRouter()

  useEffect(() => {
    checkUserAndData()
  }, [])

  const checkUserAndData = async () => {
    // Ambil user dari Supabase Auth
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/')
      return
    }
    setUser(user)

    // Ambil status voting
    const { data: settings } = await supabase
      .from('voting_settings')
      .select('voting_open')
      .single()
    setVotingOpen(settings?.voting_open || false)

    // Cek suara yang sudah dilakukan user ini
    const { data: votes } = await supabase
      .from('user_votes')
      .select('candidate_id')
      .eq('user_id', user.id)

    if (votes && votes.length > 0) {
      const ids = votes.map(v => v.candidate_id)
      setVotedIds(ids)
      setVotedCount(ids.length)
      if (ids.length >= 7) {
        setHasVoted(true)
      }
    }

    // Ambil daftar kandidat
    const { data: cands } = await supabase
      .from('candidates')
      .select('*')
      .order('id')
    setCandidates(cands || [])

    setLoading(false)
  }

  const toggleCandidate = (candidateId) => {
    if (!votingOpen) return
    if (hasVoted) return

    setSelected(prev => {
      if (prev.includes(candidateId)) {
        // Hapus dari selection
        return prev.filter(id => id !== candidateId)
      } else {
        // Cek apakah masih bisa menambah
        const totalAfterAdd = votedCount + prev.length + 1
        if (totalAfterAdd > 7) {
          alert('Maksimal memilih 7 kandidat!')
          return prev
        }
        // Cek apakah sudah pernah divote sebelumnya
        if (votedIds.includes(candidateId)) {
          alert('Anda sudah memilih kandidat ini sebelumnya.')
          return prev
        }
        return [...prev, candidateId]
      }
    })
  }

  const handleVote = async () => {
    if (selected.length === 0) {
      alert('Pilih minimal 1 kandidat!')
      return
    }
    if (!votingOpen) {
      alert('Voting belum dibuka.')
      return
    }

    const totalAfterVote = votedCount + selected.length
    if (totalAfterVote > 7) {
      alert(`Anda hanya bisa memilih ${7 - votedCount} kandidat lagi.`)
      return
    }

    setSubmitting(true)

    const res = await fetch('/api/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: user.id,
        candidate_ids: selected
      })
    })

    const data = await res.json()

    if (res.ok) {
      // Update state lokal
      const newVotedIds = [...votedIds, ...selected]
      setVotedIds(newVotedIds)
      setVotedCount(newVotedIds.length)
      setSelected([])

      if (newVotedIds.length >= 7) {
        setHasVoted(true)
      }

      alert(`✅ Berhasil memilih ${data.voted} kandidat! (Total: ${data.total_voted}/7)`)
      
      // Refresh data kandidat untuk update hitungan
      const { data: cands } = await supabase
        .from('candidates')
        .select('*')
        .order('id')
      setCandidates(cands || [])
    } else {
      alert('Gagal: ' + (data.error || 'Terjadi kesalahan'))
    }

    setSubmitting(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#094E27', fontSize: '1.2rem' }}>Memuat...</p>
      </div>
    )
  }

  // Tampilan setelah memilih 7 kandidat
  if (hasVoted) {
    const totalVotes = candidates.reduce((sum, c) => sum + (c.vote_count || 0), 0)
    return (
      <div style={{
        minHeight: '100vh',
        background: '#f0fdf4',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}>
        <div style={{
          background: '#fff',
          borderRadius: '16px',
          padding: '2rem',
          maxWidth: '600px',
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 4px 24px rgba(18,130,67,0.10)'
        }}>
          <img src="/logo-ipm.png" alt="Logo IPM" style={{ width: '100px', height: '100px', objectFit: 'contain', margin: '0 auto 1rem' }} />
          <h1 style={{ color: '#094E27', marginBottom: '0.5rem' }}>✅ Terima Kasih!</h1>
          <p style={{ color: '#555', marginBottom: '1.5rem' }}>
            Anda telah memilih {votedCount} kandidat.
          </p>

          <h3 style={{ color: '#094E27', marginBottom: '1rem' }}>Hasil Sementara</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#D6FCE2' }}>
                  <th style={{ padding: '0.5rem', textAlign: 'left' }}>Foto</th>
                  <th style={{ padding: '0.5rem', textAlign: 'left' }}>Nama</th>
                  <th style={{ padding: '0.5rem', textAlign: 'center' }}>Suara</th>
                  <th style={{ padding: '0.5rem', textAlign: 'center' }}>%</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map(c => {
                  const pct = totalVotes > 0 ? ((c.vote_count / totalVotes) * 100).toFixed(1) : 0
                  return (
                    <tr key={c.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: '0.5rem' }}>
                        <img
                          src={c.photo_url || '/default-avatar.png'}
                          alt={c.name}
                          style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                        />
                      </td>
                      <td style={{ padding: '0.5rem', fontWeight: 600, color: '#094E27' }}>
                        {c.name}
                        {votedIds.includes(c.id) && ' ✅'}
                      </td>
                      <td style={{ padding: '0.5rem', textAlign: 'center' }}>{c.vote_count}</td>
                      <td style={{ padding: '0.5rem', textAlign: 'center' }}>{pct}%</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <button
            onClick={handleLogout}
            style={{
              marginTop: '1.5rem',
              padding: '0.6rem 1.5rem',
              background: '#dc2626',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.9rem'
            }}
          >
            Logout
          </button>
        </div>
      </div>
    )
  }

  // Tampilan voting utama
  const maxCanSelect = 7 - votedCount

  return (
    <div style={{ minHeight: '100vh', background: '#f0fdf4', padding: '2rem' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <img src="/logo-ipm.png" alt="Logo IPM" style={{ width: '60px', height: '60px', objectFit: 'contain' }} />
            <div>
              <h1 style={{ color: '#094E27', fontWeight: 700, fontSize: '1.3rem', margin: 0 }}>🗳️ PEMILIHAN FORMATUR</h1>
              <p style={{ color: '#888', fontSize: '0.85rem', margin: '2px 0 0' }}>PC IPM PIYUNGAN 2026-2028</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontWeight: 600, color: '#094E27', fontSize: '0.9rem' }}>
              👤 {user?.user_metadata?.full_name || user?.email}
            </span>
            <button
              onClick={handleLogout}
              style={{
                padding: '0.5rem 1rem',
                background: '#dc2626',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.85rem'
              }}
            >
              Logout
            </button>
          </div>
        </div>

        {/* Info Voting */}
        {!votingOpen && (
          <div style={{
            background: '#FFF3A1',
            color: '#774304',
            padding: '1rem',
            borderRadius: '10px',
            marginBottom: '1.5rem',
            fontWeight: 600,
            textAlign: 'center'
          }}>
            ⏳ Voting belum dibuka oleh admin.
          </div>
        )}

        {votingOpen && !hasVoted && (
          <div style={{
            background: '#D6FCE2',
            color: '#094E27',
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            marginBottom: '1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.5rem'
          }}>
            <span style={{ fontWeight: 600 }}>
              🗳️ Pilih {maxCanSelect} kandidat lagi (maksimal 7)
            </span>
            <span style={{ fontSize: '0.9rem' }}>
              Sudah dipilih: <strong>{votedCount}/7</strong>
              {selected.length > 0 && ` | Baru: ${selected.length}`}
            </span>
          </div>
        )}

        {/* Grid Kandidat */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem'
        }}>
          {candidates.map(candidate => {
            const isSelected = selected.includes(candidate.id)
            const isAlreadyVoted = votedIds.includes(candidate.id)
            const isDisabled = isAlreadyVoted

            return (
              <div
                key={candidate.id}
                onClick={() => !isDisabled && toggleCandidate(candidate.id)}
                style={{
                  textAlign: 'center',
                  borderRadius: '12px',
                  padding: '1rem',
                  cursor: isDisabled ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s',
                  background: isSelected ? '#d1fae5' : isAlreadyVoted ? '#f5f5f5' : '#fff',
                  border: isSelected
                    ? '3px solid #1CB15B'
                    : isAlreadyVoted
                    ? '1px solid #e5e7eb'
                    : '1px solid #e5e7eb',
                  opacity: isDisabled ? 0.7 : 1
                }}
              >
                {candidate.photo_url ? (
                  <img
                    src={candidate.photo_url}
                    alt={candidate.name}
                    style={{
                      width: '100px',
                      height: '100px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      margin: '0 auto 0.75rem',
                      display: 'block',
                      background: '#e5e7eb'
                    }}
                  />
                ) : (
                  <div style={{
                    width: '100px',
                    height: '100px',
                    borderRadius: '50%',
                    background: '#e5e7eb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 0.75rem',
                    fontSize: '2.5rem'
                  }}>
                    📷
                  </div>
                )}
                <h3 style={{ margin: '0 0 0.25rem', fontWeight: 600, color: '#094E27', fontSize: '0.95rem' }}>
                  {candidate.name}
                </h3>
                {isAlreadyVoted && (
                  <span style={{ color: '#1CB15B', fontWeight: 600, fontSize: '0.85rem' }}>✅ Sudah dipilih</span>
                )}
                {isSelected && !isAlreadyVoted && (
                  <span style={{ color: '#1CB15B', fontWeight: 600, fontSize: '0.85rem' }}>☑️ Dipilih</span>
                )}
                {!isSelected && !isAlreadyVoted && (
                  <span style={{ color: '#aaa', fontSize: '0.8rem' }}>Klik untuk memilih</span>
                )}
              </div>
            )
          })}
        </div>

        {candidates.length === 0 && (
          <p style={{ textAlign: 'center', color: '#888', padding: '2rem' }}>
            Belum ada kandidat.
          </p>
        )}

        {/* Tombol Vote */}
        <button
          onClick={handleVote}
          disabled={!votingOpen || selected.length === 0 || submitting}
          style={{
            width: '100%',
            padding: '0.85rem',
            background: votingOpen && selected.length > 0 && !submitting ? '#1CB15B' : '#56E28D',
            color: '#fff',
            border: 'none',
            borderRadius: '10px',
            fontWeight: 700,
            fontSize: '1.1rem',
            cursor: votingOpen && selected.length > 0 && !submitting ? 'pointer' : 'not-allowed',
            fontFamily: 'Poppins, sans-serif',
            transition: 'background 0.2s'
          }}
        >
          {submitting
            ? 'Mengirim...'
            : selected.length > 0
            ? `Kirim Suara (${selected.length} kandidat)`
            : 'Pilih Kandidat Terlebih Dahulu'}
        </button>
      </div>
    </div>
  )
}