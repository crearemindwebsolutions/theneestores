import crypto from 'crypto'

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

  const keySecret = process.env.RAZORPAY_KEY_SECRET
  if (!keySecret) {
    return res.status(401).json({ error: 'Razorpay secret key not configured' })
  }

  try {
    const { razorpay_order_id, order_id, razorpay_payment_id, payment_id, razorpay_signature, signature } = req.body || {}

    const targetOrderId = razorpay_order_id || order_id
    const targetPaymentId = razorpay_payment_id || payment_id
    const targetSignature = razorpay_signature || signature

    // Validation: missing fields
    if (!targetOrderId || !targetPaymentId || !targetSignature) {
      return res.status(400).json({
        verified: false,
        error: 'Missing required parameters: order_id, payment_id, and razorpay_signature are required',
      })
    }

    // STEP 3: Algorithm: HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)
    const body = `${targetOrderId}|${targetPaymentId}`
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(body.toString())
      .digest('hex')

    // Constant-time string comparison
    const isSignatureValid =
      expectedSignature.length === targetSignature.length &&
      crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(targetSignature))

    if (!isSignatureValid) {
      return res.status(400).json({
        verified: false,
        error: 'Invalid payment signature. Payment could not be verified.',
      })
    }

    return res.status(200).json({
      success: true,
      verified: true,
      message: 'Payment signature verified successfully',
      order_id: targetOrderId,
      payment_id: targetPaymentId,
    })
  } catch (error) {
    console.error('Razorpay Signature Verification Error:', error)
    return res.status(500).json({
      verified: false,
      error: error.message || 'Server error while verifying payment signature',
    })
  }
}
