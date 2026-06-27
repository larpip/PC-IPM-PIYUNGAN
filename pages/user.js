import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/router'

export default function UserPage() {
  const [user, setUser] = useState(null)
  const [candidates, setCandidates] = useState([])
  const [selectedCandidates, setSelectedCandidates] = useState([])
  const [votingOpen, setVotingOpen] = useState(false)
  const [hasVoted, setHasVoted] = useState(false)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  const MAX_VOTE = 7

  useEffect(() => {
    let isMounted = true // 🔥 Cegah state update setelah unmount

    const checkUserAndData = async () => {
      try {
        // 🔥 Cek session dari localStorage dulu
        const storedUser = localStorage.getItem('user')
        if (!storedUser) {
          if (isMounted) router.replace('/')
          return
        }

        const parsedUser = JSON.parse(storedUser)
        
        // 🔥 Ambil data user dari Supabase
        const { data: { user: supabaseUser }, error } = await supabase.auth.getUser()
        
        if (error || !supabaseUser) {
          localStorage.removeItem('user')
          if (isMounted) router.replace('/')
          return
        }

        if (isMounted) {
          setUser(supabaseUser)
          
          // Ambil data voting
          const { data: settings } = await supabase
            .from('voting_settings')
            .select('voting_open')
            .single()
          setVotingOpen(settings?.voting_open || false)

          const { data: votes } = await supabase
            .from('user_votes')
            .select('candidate_id')
            .eq('user_id', supabaseUser.id)
          
          if (votes && votes.length > 0) {
            setHasVoted(true)
            setSelectedCandidates(votes.map(v => v.candidate_id))
          }

          const { data: candidatesList } = await supabase
            .from('candidates')
            .select('*')
            .order('id')
          setCandidates(candidatesList || [])

          setLoading(false)
        }
      } catch (err) {
        console.error('Error:', err)
        if (isMounted) {
          localStorage.removeItem('user')
          router.replace('/')
        }
      }
    }

    checkUserAndData()

    return () => {
      isMounted = false
    }
  }, [router])

  const handleToggleCandidate = (candidateId) => {
    if (hasVoted) return
    if (!votingOpen) return

    setSelectedCandidates(prev => {
      if (prev.includes(candidateId)) {
        return prev.filter(id => id !== candidateId)
      } else {
        if (prev.length >= MAX_VOTE) {
          alert(`Maksimal memilih ${MAX_VOTE} kandidat!`)
          return prev
        }
        return [...prev, candidateId]
      }
    })
  }

  const handleVote = async () => {
    if (selectedCandidates.length === 0) {
      alert('Pilih minimal 1 kandidat!')
      return
    }

    if (selectedCandidates.length > MAX_VOTE) {
      alert(`Maksimal memilih ${MAX_VOTE} kandidat!`)
      return
    }

    if (!votingOpen) {
      alert('Voting sedang ditutup.')
      return
    }

    setLoading(true)

    const votesToInsert = selectedCandidates.map(candidateId => ({
      user_id: user.id,
      candidate_id: candidateId
    }))

    const { error } = await supabase
      .from('user_votes')
      .insert(votesToInsert)

    if (error) {
      alert('Gagal menyimpan suara: ' + error.message)
    } else {
      for (const candidateId of selectedCandidates) {
        await supabase
          .from('candidates')
          .update({ vote_count: supabase.raw('vote_count + 1') })
          .eq('id', candidateId)
      }
      
      setHasVoted(true)
      alert(`Suara berhasil disimpan untuk ${selectedCandidates.length} kandidat!`)
    }
    setLoading(false)
  }

  const handleLogout = async () => {
    localStorage.removeItem('user')
    await supabase.auth.signOut()
    router.replace('/')
  }

  if (loading) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: '#f0fdf4'
      }}>
        <p style={{ fontSize: '1.2rem', color: '#094E27' }}>Memuat...</p>
      </div>
    )
  }

  if (!user) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: '#f0fdf4'
      }}>
        <p style={{ fontSize: '1.2rem', color: '#dc2626' }}>Sesi berakhir, silakan login ulang.</p>
      </div>
    )
  }

  if (hasVoted) {
    const totalVotes = candidates.reduce((sum, c) => sum + c.vote_count, 0)
    return (
      <div style={{ maxWidth: 700, margin: '30px auto', padding: 20 }}>
        <h1>✅ Terima kasih!</h1>
        <p>Anda telah memilih {selectedCandidates.length} kandidat.</p>
        <h2>Hasil Sementara</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f0f0f0' }}>
              <th style={{ padding: 10 }}>Kandidat</th>
              <th style={{ padding: 10 }}>Suara</th>
              <th style={{ padding: 10 }}>Persentase</th>
            </tr>
          </thead>
          <tbody>
            {candidates.map(c => {
              const pct = totalVotes > 0 ? ((c.vote_count / totalVotes) * 100).toFixed(1) : 0
              return (
                <tr key={c.id} style={{ borderBottom: '1px solid #ddd' }}>
                  <td style={{ padding: 10 }}>
                    {c.photo_url && <img src={c.photo_url} alt={c.name} style={{ width: 40, height: 40, borderRadius: '50%', marginRight: 10 }} />}
                    {c.name}
                  </td>
                  <td style={{ padding: 10, textAlign: 'center' }}>{c.vote_count}</td>
                  <td style={{ padding: 10, textAlign: 'center' }}>{pct}%</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <button onClick={handleLogout} style={{ marginTop: 20, padding: '10px 20px', cursor: 'pointer' }}>Logout</button>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 700, margin: '30px auto', padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>🗳️ Pilih Kandidat</h1>
        <button onClick={handleLogout} style={{ padding: '8px 16px', cursor: 'pointer' }}>Logout</button>
      </div>
      <p>Login sebagai: <strong>{user?.email}</strong></p>
      <p>Pilih maksimal <strong>{MAX_VOTE}</strong> kandidat. Saat ini: <strong>{selectedCandidates.length}</strong></p>

      {!votingOpen && (
        <div style={{ background: '#fff3cd', padding: 15, borderRadius: 8, marginBottom: 20 }}>
          ⏳ Voting belum dibuka oleh admin.
        </div>
      )}

      <div style={{ display: 'grid', gap: 12, marginTop: 20 }}>
        {candidates.map(candidate => {
          const isSelected = selectedCandidates.includes(candidate.id)
          return (
            <div
              key={candidate.id}
              onClick={() => handleToggleCandidate(candidate.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 15,
                border: isSelected ? '3px solid #00923F' : '1px solid #ccc',
                padding: 12,
                borderRadius: 10,
                cursor: votingOpen && !hasVoted ? 'pointer' : 'not-allowed',
                background: isSelected ? '#e6f7ed' : 'white',
                opacity: votingOpen ? 1 : 0.7
              }}
            >
              {candidate.photo_url && (
                <img src={candidate.photo_url} alt={candidate.name} style={{ width: 60, height: 60, borderRadius: '50%', objectFit: 'cover' }} />
              )}
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: 0 }}>{candidate.name}</h3>
              </div>
              {isSelected && <span style={{ color: '#00923F', fontWeight: 'bold' }}>✅ Dipilih</span>}
            </div>
          )
        })}
      </div>

      <button
        onClick={handleVote}
        disabled={!votingOpen || selectedCandidates.length === 0 || loading}
        style={{
          width: '100%',
          padding: 15,
          marginTop: 25,
          backgroundColor: votingOpen && selectedCandidates.length > 0 ? '#00923F' : '#ccc',
          color: 'white',
          border: 'none',
          borderRadius: 8,
          fontSize: 18,
          cursor: votingOpen && selectedCandidates.length > 0 ? 'pointer' : 'not-allowed'
        }}
      >
        {loading ? 'Mengirim...' : `Kirim Suara (${selectedCandidates.length}/${MAX_VOTE})`}
      </button>
    </div>
  )
}