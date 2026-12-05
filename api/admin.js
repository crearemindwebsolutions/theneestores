import { createClient } from '@supabase/supabase-js'

export default async function adminHandler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  const supabaseUrl =
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    'https://fdfqtfocdqvontrwkclf.supabase.co'

  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
    ''

  const anonKey =
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    'sb_publishable_Vg1laRvRoaPpk_ZMLdgT0A_jIe6yOoO'

  // Extract query parameters and body
  const query = req.url ? new URL(req.url, 'http://localhost').searchParams : new URLSearchParams()
  const action = req.body?.action || query.get('action') || 'get-users'

  const getAdminClient = () => {
    const activeKey = serviceKey || anonKey
    return createClient(supabaseUrl, activeKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  }

  // --------------------------------------------------------------------------
  // ACTION: get-orders (Fetch all store orders for all admins)
  // --------------------------------------------------------------------------
  if (action === 'get-orders') {
    try {
      const client = getAdminClient()
      const { data, error } = await client
        .from('orders')
        .select('*')
        .not('order_number', 'like', 'SYSTEM_%')
        .neq('order_status', 'System_Sync')
        .order('created_at', { ascending: false })
        .limit(500)

      if (error) {
        return res.status(200).json({
          success: false,
          error: error.message,
          orders: [],
        })
      }

      return res.status(200).json({
        success: true,
        source: serviceKey ? 'supabase-admin' : 'supabase-anon',
        orders: data || [],
      })
    } catch (err) {
      console.error('API admin get-orders error:', err)
      return res.status(500).json({ success: false, error: err.message, orders: [] })
    }
  }

  // --------------------------------------------------------------------------
  // ACTION: update-order (Update any order status/tracking/address as admin)
  // --------------------------------------------------------------------------
  if (action === 'update-order') {
    const { orderIdentifier, patch } = req.body || {}
    if (!orderIdentifier || !patch || typeof patch !== 'object') {
      return res.status(400).json({ success: false, error: 'Missing orderIdentifier or patch' })
    }

    try {
      const client = getAdminClient()
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        String(orderIdentifier).trim()
      )

      let result
      if (isUUID) {
        result = await client.from('orders').update(patch).eq('id', orderIdentifier)
      } else {
        const cleanNum = String(orderIdentifier).trim()
        const altNum = cleanNum.startsWith('#') ? cleanNum.slice(1) : `#${cleanNum}`
        result = await client.from('orders').update(patch).in('order_number', [cleanNum, altNum])
      }

      if (result.error) {
        return res.status(400).json({ success: false, error: result.error.message })
      }
      return res.status(200).json({ success: true })
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message })
    }
  }

  // --------------------------------------------------------------------------
  // ACTION: delete-order (Delete any order as admin)
  // --------------------------------------------------------------------------
  if (action === 'delete-order') {
    const { orderIdentifier } = req.body || {}
    if (!orderIdentifier) {
      return res.status(400).json({ success: false, error: 'Missing orderIdentifier' })
    }

    try {
      const client = getAdminClient()
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        String(orderIdentifier).trim()
      )

      let result
      if (isUUID) {
        result = await client.from('orders').delete().eq('id', orderIdentifier)
      } else {
        const cleanNum = String(orderIdentifier).trim()
        const altNum = cleanNum.startsWith('#') ? cleanNum.slice(1) : `#${cleanNum}`
        result = await client.from('orders').delete().in('order_number', [cleanNum, altNum])
      }

      if (result.error) {
        return res.status(400).json({ success: false, error: result.error.message })
      }
      return res.status(200).json({ success: true })
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message })
    }
  }

  // --------------------------------------------------------------------------
  // ACTION: get-inquiries (Fetch all customer inquiries for all admins)
  // --------------------------------------------------------------------------
  if (action === 'get-inquiries') {
    try {
      const client = getAdminClient()
      const { data, error } = await client
        .from('inquiries')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        return res.status(200).json({ success: false, error: error.message, inquiries: [] })
      }
      return res.status(200).json({ success: true, inquiries: data || [] })
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message, inquiries: [] })
    }
  }

  // --------------------------------------------------------------------------
  // ACTION: update-inquiry (Update inquiry status as admin)
  // --------------------------------------------------------------------------
  if (action === 'update-inquiry') {
    const { inquiryId, status } = req.body || {}
    if (!inquiryId || !status) {
      return res.status(400).json({ success: false, error: 'Missing inquiryId or status' })
    }

    try {
      const client = getAdminClient()
      const { error } = await client.from('inquiries').update({ status }).eq('id', inquiryId)
      if (error) {
        return res.status(400).json({ success: false, error: error.message })
      }
      return res.status(200).json({ success: true })
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message })
    }
  }

  // --------------------------------------------------------------------------
  // ACTION: get-users (Fetch all registered users directly from Supabase Auth & DB)
  // --------------------------------------------------------------------------
  if (action === 'get-users') {
    try {
      // 1. If Service Role Key is present: use Supabase Admin API for 100% direct Auth access
      if (serviceKey) {
        const adminClient = createClient(supabaseUrl, serviceKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        })

        const [usersRes, profilesRes] = await Promise.all([
          adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 }),
          adminClient.from('profiles').select('*'),
        ])

        const authUsers = usersRes.data?.users || []
        const profiles = profilesRes.data || []

        const merged = authUsers.map((u) => {
          const prof = profiles.find((p) => p.id === u.id) || {}
          const rawProv = (u.app_metadata?.provider || prof.provider || '').toLowerCase()
          let provider = 'email'
          if (rawProv === 'google' || rawProv.includes('google')) {
            provider = 'google'
          } else if (rawProv === 'phone' || rawProv === 'number' || rawProv === 'sms' || (!u.email && u.phone)) {
            provider = 'number'
          } else if (u.email) {
            provider = 'email'
          } else if (u.phone) {
            provider = 'number'
          }

          return {
            id: u.id,
            name:
              prof.full_name ||
              u.user_metadata?.full_name ||
              u.user_metadata?.name ||
              (u.email ? u.email.split('@')[0] : 'Member Patron'),
            email: u.email || prof.email || '',
            phone: prof.phone || u.phone || u.user_metadata?.phone || '',
            greenPoints: prof.reward_points !== undefined ? prof.reward_points : 100,
            city: prof.addresses && prof.addresses[0]?.city ? prof.addresses[0].city : '',
            createdAt: u.created_at || prof.created_at,
            profileCompleted: Boolean(prof.profile_completed || u.user_metadata?.profile_completed),
            provider,
            authProvider: provider,
          }
        })

        return res.status(200).json({ success: true, source: 'supabase-admin', users: merged })
      }

      // 2. Client / Anon key fallback: query public.profiles table
      const client = createClient(supabaseUrl, anonKey)
      const { data: profiles, error } = await client
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        return res.status(200).json({
          success: false,
          error: error.message,
          code: error.code,
          hint: error.hint,
          users: [],
        })
      }

      const formatted = (profiles || []).map((p) => {
        const rawProv = (p.provider || '').toLowerCase()
        let provider = 'email'
        if (rawProv === 'google' || rawProv.includes('google')) {
          provider = 'google'
        } else if (rawProv === 'phone' || rawProv === 'number' || rawProv === 'sms' || (!p.email && p.phone)) {
          provider = 'number'
        } else if (p.email) {
          provider = 'email'
        } else if (p.phone) {
          provider = 'number'
        }

        return {
          id: p.id,
          name: p.full_name || p.email?.split('@')[0] || 'Member Patron',
          email: p.email || '',
          phone: p.phone || '',
          greenPoints: p.reward_points !== undefined ? p.reward_points : 100,
          city: p.addresses && p.addresses[0]?.city ? p.addresses[0].city : '',
          createdAt: p.created_at,
          profileCompleted: Boolean(p.profile_completed),
          provider,
          authProvider: provider,
        }
      })

      return res.status(200).json({ success: true, source: 'supabase-profiles', users: formatted })
    } catch (err) {
      console.error('API admin get-users error:', err)
      return res.status(500).json({ success: false, error: err.message, users: [] })
    }
  }

  // --------------------------------------------------------------------------
  // ACTION: update-points (Update user reward points in Supabase profile)
  // --------------------------------------------------------------------------
  if (action === 'update-points') {
    const { userId, newPoints } = req.body || {}
    if (!userId || newPoints === undefined) {
      return res.status(400).json({ success: false, error: 'Missing userId or newPoints' })
    }

    try {
      const activeKey = serviceKey || anonKey
      const client = createClient(supabaseUrl, activeKey)
      const { error } = await client
        .from('profiles')
        .update({ reward_points: Number(newPoints) })
        .eq('id', userId)

      if (error) {
        return res.status(400).json({ success: false, error: error.message })
      }
      return res.status(200).json({ success: true, newPoints: Number(newPoints) })
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message })
    }
  }

  // --------------------------------------------------------------------------
  // ACTION: update-role (Update user role in Supabase profile: admin / customer / staff)
  // --------------------------------------------------------------------------
  if (action === 'update-role') {
    const { userId, role } = req.body || {}
    if (!userId || !role) {
      return res.status(400).json({ success: false, error: 'Missing userId or role' })
    }

    try {
      const activeKey = serviceKey || anonKey
      const client = createClient(supabaseUrl, activeKey)
      const { error } = await client
        .from('profiles')
        .update({ role, updated_at: new Date().toISOString() })
        .eq('id', userId)

      if (error) {
        return res.status(400).json({ success: false, error: error.message })
      }
      return res.status(200).json({ success: true, role })
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message })
    }
  }

  return res.status(400).json({ success: false, error: `Unknown action: ${action}` })
}
