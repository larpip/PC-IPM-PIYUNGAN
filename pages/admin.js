import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/router'

export default function AdminDashboard() {
  const [candidates, setCandidates] = useState([])
  const [results, setResults] = useState([])
  const [newCandidate, setNewCandidate] = useState({ name: '', image_url: '' })
  const [editingCandidate, setEditingCandidate] = useState(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const user = localStorage.getItem('user')
    if (!user || JSON.parse(user).username !== 'admin') {
      router.push('/')
      return
    }
    loadData()
  }, [])

  const loadData = async () => {
    // 🔥 Ambil data kandidat dengan vote_count dari database
    const { data: candidatesData } = await supabase
      .from('candidates')
      .select('*')
      .order('created_at')
    
    setCandidates(candidatesData || [])
    
    // 🔥 Langsung pakai vote_count dari tabel candidates
    // Urutkan berdasarkan vote_count (terbanyak di atas)
    const sortedResults = [...(candidatesData || [])].sort((a, b) => b.vote_count - a.vote_count)
    setResults(sortedResults)
  }

  const addCandidate = async (e) => {
    e.preventDefault()
    setLoading(true)
    
    const { error } = await supabase
      .from('candidates')
      .insert([{ name: newCandidate.name, image_url: newCandidate.image_url }])

    if (error) {
      alert('Gagal tambah: ' + error.message)
    } else {
      alert('✅ Kandidat ditambahkan!')
      setNewCandidate({ name: '', image_url: '' })
      loadData()
    }
    setLoading(false)
  }

  const updateCandidate = async (e) => {
    e.preventDefault()
    setLoading(true)
    
    const { error } = await supabase
      .from('candidates')
      .update({ name: editingCandidate.name, image_url: editingCandidate.image_url })
      .eq('id', editingCandidate.id)

    if (error) {
      alert('Gagal update: ' + error.message)
    } else {
      alert('✅ Kandidat diupdate!')
      setEditingCandidate(null)
      loadData()
    }
    setLoading(false)
  }

  const deleteCandidate = async (id) => {
    if (!confirm('Yakin hapus kandidat ini?')) return
    
    const { error } = await supabase
      .from('candidates')
      .delete()
      .eq('id', id)

    if (error) {
      alert('Gagal hapus: ' + error.message)
    } else {
      loadData()
    }
  }

  const resetVotes = async () => {
    if (!confirm('Yakin reset semua suara? Ini tidak bisa dibatalkan!')) return
    
    try {
      // 🔥 Hapus semua data dari user_votes
      const { error } = await supabase
        .from('user_votes')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000')

      if (error) {
        alert('Gagal reset: ' + error.message)
      } else {
        // 🔥 Reset vote_count di candidates menjadi 0
        const { error: resetError } = await supabase
          .from('candidates')
          .update({ vote_count: 0 })
          .neq('id', '00000000-0000-0000-0000-000000000000')
        
        if (resetError) {
          alert('Gagal reset vote_count: ' + resetError.message)
        } else {
          alert('✅ Semua suara direset!')
          loadData()
        }
      }
    } catch (err) {
      alert('Terjadi kesalahan: ' + err.message)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('user')
    router.push('/')
  }

  return (
    <div style={styles.container}>
      <div style={styles.wrapper}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <img src="/logo_ipm.png" alt="Logo IPM" style={styles.logo} />
            <h1 style={styles.headerTitle}>🛡️ Dashboard Admin</h1>
          </div>
          <button onClick={handleLogout} style={styles.logoutButton}>
            Logout
          </button>
        </div>

        {/* Form Tambah Kandidat */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>➕ Tambah Kandidat</h2>
          <form onSubmit={addCandidate} style={styles.form}>
            <input
              type="text"
              placeholder="Nama kandidat"
              value={newCandidate.name}
              onChange={(e) => setNewCandidate({ ...newCandidate, name: e.target.value })}
              required
              style={styles.input}
            />
            <input
              type="text"
              placeholder="URL foto (contoh: /images/kandidat1.jpg)"
              value={newCandidate.image_url}
              onChange={(e) => setNewCandidate({ ...newCandidate, image_url: e.target.value })}
              style={styles.input}
            />
            <button type="submit" disabled={loading} style={styles.addButton}>
              {loading ? '...' : 'Tambah'}
            </button>
          </form>
        </div>

        {/* Form Edit Kandidat */}
        {editingCandidate && (
          <div style={{ ...styles.card, ...styles.editCard }}>
            <h2 style={styles.cardTitle}>✏️ Edit Kandidat</h2>
            <form onSubmit={updateCandidate} style={styles.form}>
              <input
                type="text"
                placeholder="Nama kandidat"
                value={editingCandidate.name}
                onChange={(e) => setEditingCandidate({ ...editingCandidate, name: e.target.value })}
                required
                style={styles.input}
              />
              <input
                type="text"
                placeholder="URL foto"
                value={editingCandidate.image_url || ''}
                onChange={(e) => setEditingCandidate({ ...editingCandidate, image_url: e.target.value })}
                style={styles.input}
              />
              <div style={styles.editButtons}>
                <button type="submit" disabled={loading} style={styles.updateButton}>
                  {loading ? '...' : 'Update'}
                </button>
                <button type="button" onClick={() => setEditingCandidate(null)} style={styles.cancelButton}>
                  Batal
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Hasil Voting */}
        <div style={styles.card}>
          <div style={styles.resultHeader}>
            <h2 style={styles.cardTitle}>📊 Hasil Voting</h2>
            <button onClick={resetVotes} style={styles.resetButton}>
              Reset Semua Suara
            </button>
          </div>

          {results.length === 0 ? (
            <p style={styles.emptyText}>Belum ada kandidat.</p>
          ) : (
            <div style={styles.resultList}>
              {results.map((c, i) => (
                <div key={c.id} style={styles.resultItem}>
                  <div style={styles.resultLeft}>
                    <span style={styles.rank}>#{i + 1}</span>
                    {c.image_url && (
                      <img src={c.image_url} alt={c.name} style={styles.candidateAvatar} />
                    )}
                    <span style={styles.candidateName}>{c.name}</span>
                  </div>
                  <div style={styles.resultRight}>
                    <span style={styles.voteCount}>{c.vote_count || 0} suara</span>
                    <button onClick={() => setEditingCandidate(c)} style={styles.editButton}>
                      Edit
                    </button>
                    <button onClick={() => deleteCandidate(c.id)} style={styles.deleteButton}>
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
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
    maxWidth: '800px',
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
  card: {
    background: '#fff',
    borderRadius: '16px',
    padding: '1.5rem',
    marginBottom: '1.5rem',
    boxShadow: '0 4px 24px rgba(18,130,67,0.10)',
  },
  editCard: {
    background: '#fef3c7',
    border: '2px solid #f59e0b',
  },
  cardTitle: {
    fontWeight: 600,
    color: '#094E27',
    fontSize: '1.25rem',
    marginBottom: '1rem',
  },
  form: {
    display: 'flex',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  input: {
    flex: 1,
    padding: '0.55rem 0.75rem',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    fontSize: '0.95rem',
    outline: 'none',
    fontFamily: 'Poppins, sans-serif',
    minWidth: '200px',
  },
  addButton: {
    padding: '0.55rem 1.5rem',
    background: '#1CB15B',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 600,
    fontFamily: 'Poppins, sans-serif',
  },
  editButtons: {
    display: 'flex',
    gap: '0.5rem',
  },
  updateButton: {
    padding: '0.55rem 1.5rem',
    background: '#f59e0b',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 600,
    fontFamily: 'Poppins, sans-serif',
  },
  cancelButton: {
    padding: '0.55rem 1.5rem',
    background: '#6b7280',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 600,
    fontFamily: 'Poppins, sans-serif',
  },
  resultHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  resetButton: {
    padding: '0.4rem 1rem',
    background: '#dc2626',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '0.8rem',
    fontWeight: 600,
    fontFamily: 'Poppins, sans-serif',
  },
  emptyText: {
    color: '#888',
    textAlign: 'center',
    padding: '2rem',
  },
  resultList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  resultItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.75rem',
    background: '#f9fafb',
    borderRadius: '8px',
  },
  resultLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  rank: {
    fontWeight: 'bold',
    minWidth: '30px',
  },
  candidateAvatar: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    objectFit: 'cover',
    background: '#e5e7eb',
  },
  candidateName: {
    fontWeight: 600,
  },
  resultRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  voteCount: {
    fontWeight: 'bold',
    color: '#1CB15B',
  },
  editButton: {
    padding: '0.25rem 0.75rem',
    background: '#3b82f6',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '0.8rem',
    fontWeight: 600,
    fontFamily: 'Poppins, sans-serif',
  },
  deleteButton: {
    padding: '0.25rem 0.75rem',
    background: '#dc2626',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '0.8rem',
    fontWeight: 600,
    fontFamily: 'Poppins, sans-serif',
  },
}