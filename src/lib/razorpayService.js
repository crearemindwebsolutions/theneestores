// =============================================================================
// THENEE E-COMMERCE - RAZORPAY PAYMENT GATEWAY SERVICE
// Official integration for UPI, Cards, and NetBanking
// =============================================================================

export const DEFAULT_RAZORPAY_KEY_ID = 'rzp_live_U64Fojn3RaNoRp'

// Injects official Razorpay Checkout SDK script dynamically if not preloaded
export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false)
      return
    }

    if (window.Razorpay) {
      resolve(true)
      return
    }

    // Check if script element already exists in DOM
    const existing = document.querySelector('script[src*="checkout.razorpay.com"]')
    if (existing) {
      existing.addEventListener('load', () => resolve(true))
      existing.addEventListener('error', () => resolve(false))
      return
    }

    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => {
      console.warn('Failed to load Razorpay Checkout script from CDN')
      resolve(false)
    }
    document.body.appendChild(script)
  })
}

// Retrieves the active Razorpay Key ID
export function getRazorpayKeyId() {
  if (typeof window !== 'undefined') {
    const customKey = localStorage.getItem('thenee_razorpay_key_id')
    if (customKey && customKey.trim()) {
      return customKey.trim()
    }
  }

  const envKey =
    import.meta.env.VITE_RAZORPAY_KEY_ID ||
    import.meta.env.RAZORPAY_KEY_ID ||
    DEFAULT_RAZORPAY_KEY_ID

  return envKey.trim()
}

// Saves custom Razorpay Key ID
export function saveRazorpayKeyId(key) {
  if (typeof window !== 'undefined') {
    if (key && key.trim()) {
      localStorage.setItem('thenee_razorpay_key_id', key.trim())
    } else {
      localStorage.removeItem('thenee_razorpay_key_id')
    }
  }
}

// Creates a server-side Razorpay Order via /api/create-order
export async function createRazorpayOrder({ amount, receipt, notes = {} }) {
  const amountInPaise = Math.round(Number(amount) * 100)

  // Primary: POST /api/create-order
  try {
    const res = await fetch('/api/create-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: 'INR',
        receipt: receipt || `rcpt_${Date.now()}`,
        notes,
      }),
    })

    if (res.ok) {
      const data = await res.json()
      if (data && (data.order_id || data.id)) {
        return {
          orderId: data.order_id || data.id,
          order_id: data.order_id || data.id,
          amount: data.amount,
          currency: data.currency || 'INR',
          keyId: data.key_id || data.keyId || getRazorpayKeyId(),
        }
      }
    } else {
      const errData = await res.json().catch(() => ({}))
      if (res.status === 401) {
        return {
          error: 'Razorpay Authentication Failed: The API Key ID or Secret was rejected by Razorpay (HTTP 401). Please check that your Key ID and Secret are active in Razorpay Dashboard -> Account & Settings -> API Keys.',
        }
      }
      if (errData?.error) {
        return { error: errData.error }
      }
    }
  } catch (err) {
    console.warn('API /api/create-order notice:', err)
  }

  // Secondary fallback: POST /api/razorpay with action 'create-order'
  try {
    const res = await fetch('/api/razorpay', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'create-order',
        amount: Number(amount),
        receipt,
        notes,
      }),
    })

    if (res.ok) {
      const data = await res.json()
      return {
        orderId: data.orderId || data.order_id || data.id,
        order_id: data.orderId || data.order_id || data.id,
        amount: data.amount,
        currency: data.currency || 'INR',
        keyId: data.keyId || data.key_id || getRazorpayKeyId(),
      }
    }
  } catch (fallbackErr) {
    console.warn('Fallback Razorpay order creation notice:', fallbackErr)
  }

  // Client checkout fallback
  const activeKey = getRazorpayKeyId()
  return {
    success: true,
    fallback: true,
    keyId: activeKey,
    amount: amountInPaise,
    currency: 'INR',
  }
}

// Verifies Razorpay payment signature via /api/verify-payment
export async function verifyRazorpayPayment({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  // Primary: POST /api/verify-payment
  try {
    const res = await fetch('/api/verify-payment', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        razorpay_order_id,
        order_id: razorpay_order_id,
        razorpay_payment_id,
        payment_id: razorpay_payment_id,
        razorpay_signature,
        signature: razorpay_signature,
      }),
    })

    const data = await res.json()
    if (res.ok && (data.verified || data.success)) {
      return { verified: true, data }
    } else {
      return { verified: false, error: data.error || 'Payment signature verification failed' }
    }
  } catch (err) {
    console.warn('Primary verify-payment error, trying fallback:', err)
  }

  // Secondary fallback: POST /api/razorpay with action 'verify-payment'
  try {
    const res = await fetch('/api/razorpay', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'verify-payment',
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      }),
    })

    const data = await res.json()
    if (res.ok && data.verified) {
      return { verified: true, data }
    } else {
      return { verified: false, error: data.error || 'Payment signature verification failed' }
    }
  } catch (fallbackErr) {
    console.warn('Fallback verify error:', fallbackErr)
    return { verified: false, error: fallbackErr.message }
  }
}

// Launches standard Razorpay Checkout Modal
export async function initiateRazorpayPayment({
  orderId,
  amount,
  customer = {},
  onSuccess,
  onFailure,
  onDismiss,
}) {
  const isLoaded = await loadRazorpayScript()
  if (!isLoaded || !window.Razorpay) {
    if (onFailure) {
      onFailure(new Error('Razorpay payment gateway could not be loaded. Please check your internet connection.'))
    }
    return false
  }

  const keyId = getRazorpayKeyId()
  const cleanPhone = (customer.phone || '').replace(/\D/g, '')

  // Create official order via backend serverless API
  let serverOrder = null
  try {
    serverOrder = await createRazorpayOrder({
      amount,
      receipt: `rcpt_${orderId.replace(/[^a-zA-Z0-9]/g, '')}`,
      notes: {
        orderId,
        customerName: customer.name || 'Valued Patron',
        customerPhone: cleanPhone,
        customerEmail: customer.email || '',
        city: customer.city || 'Tenkasi',
      },
    })
  } catch (err) {
    console.warn('Order preparation notice:', err)
  }

  if (serverOrder?.error) {
    if (onFailure) {
      onFailure(new Error(serverOrder.error))
    }
    return false
  }

  const activeOrderId = serverOrder?.orderId || serverOrder?.order_id || undefined

  const options = {
    key: (serverOrder && serverOrder.keyId) || keyId,
    amount: (serverOrder && serverOrder.amount) || Math.round(Number(amount) * 100),
    currency: (serverOrder && serverOrder.currency) || 'INR',
    name: 'THENEE Herbal Stores',
    description: `Order ${orderId} — Traditional Village Blends`,
    image: '/images/custom_thenee/thenee-brand-logo.png',
    order_id: activeOrderId,
    handler: async function (response) {
      try {
        // Step 2 & 3: Send razorpay_payment_id, razorpay_order_id, razorpay_signature to backend to verify signature
        const verification = await verifyRazorpayPayment({
          razorpay_order_id: response.razorpay_order_id || activeOrderId,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        })

        if (!verification.verified) {
          if (onFailure) {
            onFailure(new Error(verification.error || 'Payment signature verification failed. Order not marked as paid.'))
          }
          return
        }

        if (onSuccess) {
          onSuccess({
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id || activeOrderId || `rzp_ord_${Date.now()}`,
            razorpay_signature: response.razorpay_signature || '',
            verified: true,
          })
        }
      } catch (verifyErr) {
        console.error('Signature verification error in handler:', verifyErr)
        if (onFailure) {
          onFailure(new Error('Error verifying payment signature with server.'))
        }
      }
    },
    prefill: {
      name: customer.name || '',
      email: customer.email || '',
      contact: cleanPhone || '',
    },
    notes: {
      order_id: orderId,
      shipping_address: customer.address || '',
      pin_code: customer.pincode || '',
    },
    theme: {
      color: '#1B3524',
      backdrop_color: 'rgba(27, 53, 36, 0.65)',
    },
    modal: {
      ondismiss: function () {
        if (onDismiss) onDismiss()
      },
      escape: true,
      backdropclose: false,
    },
    config: {
      display: {
        blocks: {
          upi: {
            name: 'Pay using UPI / QR',
            instruments: [
              {
                method: 'upi',
              },
            ],
          },
          other: {
            name: 'Cards & NetBanking',
            instruments: [
              {
                method: 'card',
              },
              {
                method: 'netbanking',
              },
            ],
          },
        },
        sequence: ['block.upi', 'block.other'],
        preferences: {
          show_default_blocks: true,
        },
      },
    },
  }

  try {
    const rzp = new window.Razorpay(options)

    rzp.on('payment.failed', function (failRes) {
      console.warn('Razorpay payment failed:', failRes)
      if (onFailure) {
        onFailure(failRes.error || new Error('Payment was declined or cancelled.'))
      }
    })

    rzp.open()
    return true
  } catch (launchErr) {
    console.error('Failed to open Razorpay modal:', launchErr)
    if (onFailure) {
      onFailure(launchErr)
    }
    return false
  }
}
