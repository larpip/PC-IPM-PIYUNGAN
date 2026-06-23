import { supabaseAdmin } from '../../../lib/supabase'

export default async function handler(req, res) {
  const { data } = await supabaseAdmin.from('voting_settings').select('voting_open').single()
  res.status(200).json(data)
}