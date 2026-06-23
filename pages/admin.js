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
    const { data: candidatesData } = await supabase
      .from('candidates')
      .select('*')
      .order('created_at')
    setCandidates(candidatesData || [])

    const { data: votesData } = await supabase
      .from('votes')
      .select('candidate_id')
    
    const voteCount = {}
    votesData?.forEach(v => {
      voteCount[v.candidate_id] = (voteCount[v.candidate_id] || 0) + 1
    })

    const resultsData = candidatesData?.map(c => ({
      ...c,
      votes: voteCount[c.id] || 0
    })) || []
    setResults(resultsData)
  }

  // TAMBAH KANDIDAT
  const addCandidate = async (e) => {
    e.preventDefault()
    setLoading(true)
    
    const { error } = await supabase
      .from('candidates')
      .insert([{ 
        name: newCandidate.name, 
        image_url: newCandidate.image_url 
      }])

    if (error) {
      alert('Gagal tambah: ' + error.message)
    } else {
      alert('✅ Kandidat ditambahkan!')
      setNewCandidate({ name: '', image_url: '' })
      loadData()
    }
    setLoading(false)
  }

  // UPDATE KANDIDAT
  const updateCandidate = async (e) => {
    e.preventDefault()
    setLoading(true)
    
    const { error } = await supabase
      .from('candidates')
      .update({ 
        name: editingCandidate.name, 
        image_url: editingCandidate.image_url 
      })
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

  // HAPUS KANDIDAT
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

  // RESET VOTES
  const resetVotes = async () => {
    if (!confirm('Yakin reset semua suara? Ini tidak bisa dibatalkan!')) return
    
    const { error } = await supabase
      .from('votes')
      .delete()
      .neq('id', '')

    if (error) {
      alert('Gagal reset: ' + error.message)
    } else {
      alert('✅ Semua suara direset!')
      loadData()
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('user')
    router.push('/')
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f0fdf4', padding: '2rem' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h1 style={{ color: '#094E27' }}>🛡️ Dashboard Admin</h1>
          <button onClick={handleLogout} style={{ padding: '0.5rem 1rem', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
            Logout
          </button>
        </div>

        {/* FORM TAMBAH KANDIDAT */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '1.5rem', marginBottom: '1.5rem' }}>
          <h2>➕ Tambah Kandidat</h2>
          <form onSubmit={addCandidate} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Nama kandidat"
              value={newCandidate.name}
              onChange={(e) => setNewCandidate({ ...newCandidate, name: e.target.value })}
              required
              style={{ flex: 1, padding: '0.55rem', border: '1px solid #e5e7eb', borderRadius: '8px' }}
            />
            <input
              type="text"
              placeholder="URL foto (contoh: /images/kandidat1.jpg)"
              value={newCandidate.image_url}
              onChange={(e) => setNewCandidate({ ...newCandidate, image_url: e.target.value })}
              style={{ flex: 1, padding: '0.55rem', border: '1px solid #e5e7eb', borderRadius: '8px' }}
            />
            <button type="submit" disabled={loading} style={{ padding: '0.55rem 1.5rem', background: '#1CB15B', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
              {loading ? '...' : 'Tambah'}
            </button>
          </form>
        </div>

        {/* FORM EDIT KANDIDAT */}
        {editingCandidate && (
          <div style={{ background: '#fef3c7', borderRadius: '16px', padding: '1.5rem', marginBottom: '1.5rem', border: '2px solid #f59e0b' }}>
            <h2>✏️ Edit Kandidat</h2>
            <form onSubmit={updateCandidate} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="Nama kandidat"
                value={editingCandidate.name}
                onChange={(e) => setEditingCandidate({ ...editingCandidate, name: e.target.value })}
                required
                style={{ flex: 1, padding: '0.55rem', border: '1px solid #e5e7eb', borderRadius: '8px' }}
              />
              <input
                type="text"
                placeholder="URL foto"
                value={editingCandidate.image_url || ''}
                onChange={(e) => setEditingCandidate({ ...editingCandidate, image_url: e.target.value })}
                style={{ flex: 1, padding: '0.55rem', border: '1px solid #e5e7eb', borderRadius: '8px' }}
              />
              <button type="submit" disabled={loading} style={{ padding: '0.55rem 1.5rem', background: '#f59e0b', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                {loading ? '...' : 'Update'}
              </button>
              <button type="button" onClick={() => setEditingCandidate(null)} style={{ padding: '0.55rem 1.5rem', background: '#6b7280', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                Batal
              </button>
            </form>
          </div>
        )}

        {/* DAFTAR KANDIDAT & HASIL */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2>📊 Hasil Voting</h2>
            <button onClick={resetVotes} style={{ padding: '0.4rem 1rem', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8rem' }}>
              Reset Semua Suara
            </button>
          </div>

          {results.length === 0 ? (
            <p style={{ color: '#888', textAlign: 'center', padding: '2rem' }}>Belum ada kandidat.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {results.sort((a, b) => b.votes - a.votes).map((c, i) => (
                <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', background: '#f9fafb', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span style={{ fontWeight: 'bold', minWidth: '30px' }}>#{i + 1}</span>
                    {c.image_url && (
                      <img 
                        src={c.image_url} 
                        alt={c.name} 
                        style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', background: '#e5e7eb' }}
                        onError={(e) => e.target.style.display = 'none'}
                      />
                    )}
                    <span style={{ fontWeight: '600' }}>{c.name}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 'bold', color: '#1CB15B' }}>{c.votes} suara</span>
                    <button 
                      onClick={() => setEditingCandidate(c)} 
                      style={{ padding: '0.25rem 0.75rem', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => deleteCandidate(c.id)} 
                      style={{ padding: '0.25rem 0.75rem', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}
                    >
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