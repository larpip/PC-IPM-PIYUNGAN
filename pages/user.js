import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/router'

export default function UserPage() {
  const [userData, setUserData] = useState(null)
  const [candidates, setCandidates] = useState([])
  const [selectedCandidates, setSelectedCandidates] = useState([])
  const [hasVoted, setHasVoted] = useState(false)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  const MAX_VOTE = 7

  useEffect(() => {
    const storedUser = localStorage.getItem('user')
    if (!storedUser) {
      router.replace('/')
      return
    }

    const parsedUser = JSON.parse(storedUser)
    if (parsedUser.username === 'admin') {
      router.replace('/admin')
      return
    }

    setUserData(parsedUser)
    fetchData(parsedUser.id)
  }, [router])

  const fetchData = async (userId) => {
    try {
      const { data: votes } = await supabase
        .from('user_votes')
        .select('candidate_id')
        .eq('user_id', userId)
      
      if (votes && votes.length > 0) {
        setHasVoted(true)
        setSelectedCandidates(votes.map(v => v.candidate_id))
      }

      const { data: candidatesList } = await supabase
        .from('candidates')
        .select('*')
        .order('id')
      setCandidates(candidatesList || [])

    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleCandidate = (candidateId) => {
    if (hasVoted) return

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

    setLoading(true)

    console.log('🔍 User ID:', userData.id)
    console.log('🔍 Selected Candidates:', selectedCandidates)

    const votesToInsert = selectedCandidates.map(candidateId => ({
      user_id: userData.id,
      candidate_id: candidateId
    }))

    console.log('📦 Data to insert:', votesToInsert)

    // 1. INSERT ke user_votes
    const { data, error } = await supabase
      .from('user_votes')
      .insert(votesToInsert)
      .select()

    if (error) {
      console.error('❌ Insert error:', error)
      alert('Gagal menyimpan suara: ' + error.message)
      setLoading(false)
      return
    }

    console.log('✅ Insert success:', data)

    // 2. UPDATE vote_count di candidates
    try {
      for (const candidateId of selectedCandidates) {
        // Ambil vote_count saat ini
        const { data: candidate, error: fetchError } = await supabase
          .from('candidates')
          .select('vote_count')
          .eq('id', candidateId)
          .single()
        
        if (fetchError) {
          console.error('❌ Gagal ambil data candidate:', fetchError)
          continue
        }
        
        // Update dengan nilai baru
        const newCount = (candidate?.vote_count || 0) + 1
        const { error: updateError } = await supabase
          .from('candidates')
          .update({ vote_count: newCount })
          .eq('id', candidateId)
        
        if (updateError) {
          console.error('❌ Gagal update vote_count:', updateError)
        }
      }
      
      setHasVoted(true)
      alert(`Suara berhasil disimpan untuk ${selectedCandidates.length} kandidat!`)
    } catch (err) {
      console.error('❌ Error update vote_count:', err)
      alert('Suara tersimpan, tapi ada error update vote count.')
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

  if (!userData) {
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
                    {c.image_url && <img src={c.image_url} alt={c.name} style={{ width: 40, height: 40, borderRadius: '50%', marginRight: 10 }} />}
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
    <div style={{ maxWidth: 900, margin: '30px auto', padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>🗳️ Pilih Kandidat</h1>
        <button onClick={handleLogout} style={{ padding: '8px 16px', cursor: 'pointer' }}>Logout</button>
      </div>
      <p>Login sebagai: <strong>{userData.username}</strong></p>
      <p>Pilih maksimal <strong>{MAX_VOTE}</strong> kandidat. Saat ini: <strong>{selectedCandidates.length}</strong></p>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(5, 1fr)', 
        gap: 16, 
        marginTop: 20 
      }}>
        {candidates.map(candidate => {
          const isSelected = selectedCandidates.includes(candidate.id)
          return (
            <div
              key={candidate.id}
              onClick={() => handleToggleCandidate(candidate.id)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                border: isSelected ? '3px solid #00923F' : '1px solid #ccc',
                padding: 12,
                borderRadius: 10,
                cursor: !hasVoted ? 'pointer' : 'not-allowed',
                background: isSelected ? '#e6f7ed' : 'white',
                opacity: 1,
                textAlign: 'center'
              }}
            >
              {candidate.image_url ? (
                <img 
                  src={candidate.image_url} 
                  alt={candidate.name} 
                  style={{ 
                    width: 80, 
                    height: 80, 
                    borderRadius: '50%', 
                    objectFit: 'cover',
                    marginBottom: 8
                  }} 
                  onError={(e) => {
                    e.target.onerror = null
                    e.target.style.display = 'none'
                    const parent = e.target.parentElement
                    const placeholder = document.createElement('div')
                    placeholder.style.cssText = 'width:80px;height:80px;border-radius:50%;background:#e5e7eb;display:flex;align-items:center;justify-content:center;font-size:2rem;margin-bottom:8px'
                    placeholder.textContent = '📷'
                    parent.insertBefore(placeholder, e.target)
                  }}
                />
              ) : (
                <div style={{ 
                  width: 80, 
                  height: 80, 
                  borderRadius: '50%', 
                  background: '#e5e7eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '2rem',
                  marginBottom: 8
                }}>
                  📷
                </div>
              )}
              <h4 style={{ margin: 0, fontSize: '0.9rem' }}>{candidate.name}</h4>
              {isSelected && <span style={{ color: '#00923F', fontWeight: 'bold', fontSize: '0.8rem' }}>✅ Dipilih</span>}
            </div>
          )
        })}
      </div>

      <button
        onClick={handleVote}
        disabled={selectedCandidates.length === 0 || loading}
        style={{
          width: '100%',
          padding: 15,
          marginTop: 25,
          backgroundColor: selectedCandidates.length > 0 ? '#00923F' : '#ccc',
          color: 'white',
          border: 'none',
          borderRadius: 8,
          fontSize: 18,
          cursor: selectedCandidates.length > 0 ? 'pointer' : 'not-allowed'
        }}
      >
        {loading ? 'Mengirim...' : `Kirim Suara (${selectedCandidates.length}/${MAX_VOTE})`}
      </button>
    </div>
  )
}