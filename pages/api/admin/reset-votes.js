import { supabaseAdmin } from '../../../lib/supabase'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  // Hapus semua data suara
  const { error: deleteErr } = await supabaseAdmin
    .from('user_votes')
    .delete()
    .neq('user_id', '00000000-0000-0000-0000-000000000000') // dummy condition untuk hapus semua

  if (deleteErr) return res.status(500).json({ error: deleteErr.message })

  // Reset hitungan suara semua kandidat
  const { error: updateErr } = await supabaseAdmin
    .from('candidates')
    .update({ vote_count: 0 })
    .neq('id', 0) // update semua baris

  if (updateErr) return res.status(500).json({ error: updateErr.message })

  res.status(200).json({ success: true })
}