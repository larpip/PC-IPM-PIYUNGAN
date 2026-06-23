import { supabaseAdmin } from '../../../lib/supabase'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  const { data: current } = await supabaseAdmin.from('voting_settings').select('voting_open').single()
  const newStatus = !current.voting_open
  await supabaseAdmin.from('voting_settings').update({ voting_open: newStatus }).eq('id', 1)
  res.status(200).json({ voting_open: newStatus })
}