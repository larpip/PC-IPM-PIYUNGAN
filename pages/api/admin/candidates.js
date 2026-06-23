import { supabaseAdmin } from '../../../lib/supabase'

export default async function handler(req, res) {
  const { method } = req

  switch (method) {
    case 'GET':
      const { data } = await supabaseAdmin
        .from('candidates')
        .select('*')
        .order('id')
      return res.status(200).json(data)

    case 'POST':
      const { name, photo_url } = req.body
      if (!name) return res.status(400).json({ error: 'Nama diperlukan' })
      const { data: newCand, error } = await supabaseAdmin
        .from('candidates')
        .insert({ name, photo_url: photo_url || '' })
        .select()
      if (error) return res.status(500).json({ error: error.message })
      return res.status(201).json(newCand)

    case 'PATCH':                          // ← tambahan
      const { id, ...updates } = req.body
      if (!id) return res.status(400).json({ error: 'ID diperlukan' })
      const allowed = {}
      if (updates.name !== undefined) allowed.name = updates.name
      if (updates.photo_url !== undefined) allowed.photo_url = updates.photo_url
      const { error: patchErr } = await supabaseAdmin
        .from('candidates')
        .update(allowed)
        .eq('id', id)
      if (patchErr) return res.status(500).json({ error: patchErr.message })
      return res.status(200).json({ success: true })

    case 'DELETE':
      const { id: deleteId } = req.query
      if (!deleteId) return res.status(400).json({ error: 'ID diperlukan' })
      await supabaseAdmin.from('candidates').delete().eq('id', deleteId)
      return res.status(200).json({ success: true })

    default:
      res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'DELETE'])
      return res.status(405).end()
  }
}