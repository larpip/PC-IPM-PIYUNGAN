import { supabaseAdmin } from '../../../lib/supabase'

export default async function handler(req, res) {
  // Hanya terima method POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    // Hapus semua data suara
    const { error: deleteErr } = await supabaseAdmin
      .from('user_votes')
      .delete()
      .neq('user_id', '00000000-0000-0000-0000-000000000000')

    if (deleteErr) {
      console.error('Error deleting votes:', deleteErr)
      return res.status(500).json({ error: 'Gagal menghapus data suara' })
    }

    // Reset hitungan suara semua kandidat
    const { error: updateErr } = await supabaseAdmin
      .from('candidates')
      .update({ vote_count: 0 })
      .neq('id', 0)

    if (updateErr) {
      console.error('Error resetting vote counts:', updateErr)
      return res.status(500).json({ error: 'Gagal mereset hitungan suara' })
    }

    return res.status(200).json({ 
      success: true, 
      message: 'Semua data suara berhasil direset' 
    })

  } catch (error) {
    console.error('Unexpected error:', error)
    return res.status(500).json({ error: 'Terjadi kesalahan internal' })
  }
}