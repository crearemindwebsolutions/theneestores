import Razorpay from 'razorpay'

export default async function handler(req, res) {
  // CORS configuration
  res.setHeader('Access-Control-Allow-Credentials', 'true')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST')
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  )

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' })
  }

  const keyId = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET

  if (!keyId || !keySecret) {
    return res.status(401).json({ error: 'Razorpay API credentials not configured' })
  }

  try {
    const { amount, currency = 'INR', receipt, notes } = req.body || {}

    // Validation: amount in paise must be >= 100 paise (i.e. >= Re 1)
    const amountInPaise = Math.round(Number(amount))
    if (!amountInPaise || amountInPaise < 100) {
      return res.status(400).json({ error: 'Invalid amount. Minimum amount is 100 paise (₹1.00)' })
    }

    const instance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    })

    const options = {
      amount: amountInPaise,
      currency: currency || 'INR',
      receipt: receipt || `rcpt_${Date.now()}`,
      notes: notes || {},
    }

    const order = await instance.orders.create(options)

    return res.status(200).json({
      success: true,
      order_id: order.id,
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: keyId,
    })
  } catch (error) {
    console.error('Razorpay Create Order Error:', error)
    const statusCode = error.statusCode || error.status || 500
    return res.status(statusCode).json({
      error: error.error?.description || error.message || 'Failed to create Razorpay order',
    })
  }
}
