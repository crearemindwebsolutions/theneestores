// =============================================================================
// THENEE E-COMMERCE - RAZORPAY PAYMENT GATEWAY SERVICE
// Official integration for UPI, Cards, NetBanking, and Wallets
// =============================================================================

export const DEFAULT_RAZORPAY_KEY_ID = 'rzp_test_5173thenee'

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

// Creates a server-side Razorpay Order via Vercel serverless function
export async function createRazorpayOrder({ amount, receipt, notes = {} }) {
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
      return data
    }
  } catch (err) {
    console.warn('Serverless Razorpay order creation notice:', err)
  }

  // Fallback for local Vite dev
  const activeKey = getRazorpayKeyId()
  return {
    success: true,
    fallback: true,
    keyId: activeKey,
    amount: Math.round(Number(amount) * 100),
    currency: 'INR',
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

  // Try creating official order via serverless API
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
  } catch { }

  const options = {
    key: (serverOrder && serverOrder.keyId) || keyId,
    amount: (serverOrder && serverOrder.amount) || Math.round(Number(amount) * 100),
    currency: (serverOrder && serverOrder.currency) || 'INR',
    name: 'THENEE Herbal Stores',
    description: `Order ${orderId} — Traditional Village Blends`,
    image: '/images/custom_thenee/thenee-brand-logo.png',
    order_id: serverOrder?.orderId || undefined,
    handler: function (response) {
      if (onSuccess) {
        onSuccess({
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_order_id: response.razorpay_order_id || serverOrder?.orderId || `rzp_ord_${Date.now()}`,
          razorpay_signature: response.razorpay_signature || '',
        })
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
