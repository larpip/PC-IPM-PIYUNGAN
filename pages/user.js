import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/router'

export default function UserVote() {
  const [candidates, setCandidates] = useState([])
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(false)
  const [hasVoted, setHasVoted] = useState(false)
  const [username, setUsername] = useState('')
  const router = useRouter()

  useEffect(() => {
    const user = localStorage.getItem('user')
    if (!user) {
      router.push('/')
      return
    }
    const parsed = JSON.parse(user)
    if (parsed.username === 'admin') {
      router.push('/admin')
      return
    }
    setUsername(parsed.username)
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
      <div style={styles.thankYouContainer}>
        <div style={styles.thankYouCard}>
          <img src="/logo_ipm.png" alt="Logo IPM" style={styles.thankYouLogo} />
          <h1>✅ Terima Kasih!</h1>
          <p style={styles.thankYouText}>Anda sudah melakukan voting.</p>
          <button onClick={handleLogout} style={styles.logoutButton}>
            Logout
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={styles.container}>
      <div style={styles.wrapper}>
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <img src="/logo_ipm.png" alt="Logo IPM" style={styles.logo} />
            <h1 style={styles.headerTitle}>🗳️ Pilih Kandidat</h1>
          </div>
          <div style={styles.headerRight}>
            <span style={styles.username}>👤 {username}</span>
            <button onClick={handleLogout} style={styles.logoutButton}>
              Logout
            </button>
          </div>
        </div>

        <div style={styles.candidateGrid}>
          {candidates.map((candidate) => (
            <div
              key={candidate.id}
              onClick={() => setSelected(candidate.id)}
              style={{
                ...styles.candidateCard,
                background: selected === candidate.id ? '#d1fae5' : '#fff',
                border: selected === candidate.id ? '3px solid #1CB15B' : '1px solid #e5e7eb',
              }}
            >
              {candidate.image_url ? (
                <img src={candidate.image_url} alt={candidate.name} style={styles.candidateImage} />
              ) : (
                <div style={styles.candidatePlaceholder}>📷</div>
              )}
              <h3 style={styles.candidateName}>{candidate.name}</h3>
              {selected === candidate.id && (
                <div style={styles.selectedBadge}>✅ Dipilih</div>
              )}
            </div>
          ))}
        </div>

        {candidates.length === 0 && (
          <p style={styles.emptyText}>Belum ada kandidat.</p>
        )}

        <button
          onClick={handleVote}
          disabled={loading || candidates.length === 0}
          style={{
            ...styles.voteButton,
            background: loading || candidates.length === 0 ? '#56E28D' : '#1CB15B',
            cursor: loading || candidates.length === 0 ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Memproses...' : 'Vote Sekarang'}
        </button>
      </div>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    background: '#f0fdf4',
    padding: '2rem',
  },
  wrapper: {
    maxWidth: '700px',
    margin: '0 auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.5rem',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  logo: {
    width: '80px',
    height: '80px',
    objectFit: 'contain',
  },
  headerTitle: {
    color: '#094E27',
    fontWeight: 600,
    fontSize: '1.5rem',
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  username: {
    fontWeight: 600,
    color: '#094E27',
  },
  logoutButton: {
    padding: '0.5rem 1rem',
    background: '#dc2626',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 600,
    fontFamily: 'Poppins, sans-serif',
  },
  candidateGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: '1rem',
  },
  candidateCard: {
    textAlign: 'center',
    borderRadius: '12px',
    padding: '1rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  candidateImage: {
    width: '120px',
    height: '120px',
    borderRadius: '50%',
    objectFit: 'cover',
    margin: '0 auto 0.75rem',
    display: 'block',
    background: '#e5e7eb',
  },
  candidatePlaceholder: {
    width: '120px',
    height: '120px',
    borderRadius: '50%',
    background: '#e5e7eb',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem',
    fontSize: '3rem',
  },
  candidateName: {
    margin: 0,
    fontWeight: 600,
  },
  selectedBadge: {
    marginTop: '0.5rem',
    color: '#1CB15B',
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    color: '#888',
    padding: '2rem',
  },
  voteButton: {
    marginTop: '1.5rem',
    padding: '0.75rem',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 700,
    fontSize: '1rem',
    width: '100%',
    fontFamily: 'Poppins, sans-serif',
  },
  thankYouContainer: {
    minHeight: '100vh',
    background: '#f0fdf4',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
  },
  thankYouCard: {
    background: '#fff',
    borderRadius: '16px',
    padding: '2rem',
    maxWidth: '400px',
    textAlign: 'center',
  },
  thankYouLogo: {
    width: '120px',
    height: '120px',
    objectFit: 'contain',
    margin: '0 auto 1rem',
  },
  thankYouText: {
    color: '#555',
  },
}