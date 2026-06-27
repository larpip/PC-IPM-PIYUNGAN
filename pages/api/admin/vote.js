import { supabaseAdmin } from '../../lib/supabase'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { user_id, candidate_ids } = req.body

  if (!user_id || !candidate_ids || !Array.isArray(candidate_ids)) {
    return res.status(400).json({ error: 'user_id dan candidate_ids (array) diperlukan' })
  }

  if (candidate_ids.length === 0) {
    return res.status(400).json({ error: 'Minimal pilih 1 kandidat' })
  }

  if (candidate_ids.length > 7) {
    return res.status(400).json({ error: 'Maksimal 7 kandidat' })
  }

  // Cek berapa kandidat yang sudah dipilih user ini
  const { data: existingVotes, error: checkError } = await supabaseAdmin
    .from('user_votes')
    .select('candidate_id')
    .eq('user_id', user_id)

  if (checkError) return res.status(500).json({ error: checkError.message })

  const alreadyVoted = existingVotes || []
  const remainingSlots = 7 - alreadyVoted.length

  if (remainingSlots <= 0) {
    return res.status(409).json({ error: 'Anda sudah memilih 7 kandidat' })
  }

  if (candidate_ids.length > remainingSlots) {
    return res.status(400).json({ error: `Anda hanya bisa memilih ${remainingSlots} kandidat lagi` })
  }

  // Filter kandidat yang belum dipilih
  const alreadyVotedIds = alreadyVoted.map(v => v.candidate_id)
  const newVotes = candidate_ids.filter(id => !alreadyVotedIds.includes(id))

  if (newVotes.length === 0) {
    return res.status(409).json({ error: 'Anda sudah memilih kandidat tersebut' })
  }

  // Insert suara baru
  const insertData = newVotes.map(candidate_id => ({ user_id, candidate_id }))
  const { error: insertError } = await supabaseAdmin
    .from('user_votes')
    .insert(insertData)

  if (insertError) return res.status(500).json({ error: insertError.message })

  // Update hitungan suara untuk setiap kandidat
  for (const candidate_id of newVotes) {
    const { data: candidate } = await supabaseAdmin
      .from('candidates')
      .select('vote_count')
      .eq('id', candidate_id)
      .single()

    if (candidate) {
      await supabaseAdmin
        .from('candidates')
        .update({ vote_count: (candidate.vote_count || 0) + 1 })
        .eq('id', candidate_id)
    }
  }

  res.status(200).json({ 
    success: true, 
    voted: newVotes.length,
    total_voted: alreadyVoted.length + newVotes.length,
    remaining: 7 - (alreadyVoted.length + newVotes.length)
  })
}