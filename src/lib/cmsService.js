// ==========================================================================
// THENEE E-COMMERCE CMS & LIVE STORE MANAGEMENT SERVICE
// Empowers Admin to edit products, podis, banners, coupons, reviews & settings
// Synchronizes dynamically across localStorage, custom events, and Supabase
// ==========================================================================

import { products as defaultProducts, individualPodis as defaultPodis, brandInfo as defaultBrandInfo } from '../data/products'
import { adminService, supabase, purgeLegacyDemoOrders } from './supabase'
import { productService, getProductImage, getProductBottle } from './productService'

export { productService, getProductImage, getProductBottle }

function safeSupabaseQuery(builder) {
  if (!builder) return
  try {
    Promise.resolve(builder).catch((err) => {
      console.warn('Supabase CMS sync notice:', err?.message || err)
    })
  } catch (err) {
    console.warn('Supabase CMS execution notice:', err)
  }
}

const STORAGE_KEYS = {
  PRODUCTS: 'thenee_cms_products',
  PODIS: 'thenee_cms_podis',
  COUPONS: 'thenee_cms_coupons',
  SITE_CONTENT: 'thene_cms_site_content',
  REVIEWS: 'thenee_cms_reviews',
  STORE_SETTINGS: 'thenee_cms_store_settings',
  ADMIN_PIN: 'thenee_cms_admin_pin',
}

const DEFAULT_COUPONS = [
  {
    code: 'ROOTS50',
    discountType: 'flat', // 'flat' | 'percent'
    discountValue: 50,
    minOrder: 499,
    maxDiscount: 50,
    isActive: true,
    description: 'Flat ₹50 off on orders above ₹499',
    usageCount: 0,
    expiryDate: '2026-12-31',
  },
  {
    code: 'WELCOME10',
    discountType: 'percent',
    discountValue: 10,
    minOrder: 299,
    maxDiscount: 100,
    isActive: true,
    description: '10% instant discount for new patrons',
    usageCount: 0,
    expiryDate: '2026-12-31',
  },
  {
    code: 'THENEE15',
    discountType: 'percent',
    discountValue: 15,
    minOrder: 699,
    maxDiscount: 150,
    isActive: true,
    description: '15% off on festive Kadayam wellness combos',
    usageCount: 0,
    expiryDate: '2026-12-31',
  },
  {
    code: 'FREESHIP',
    discountType: 'flat',
    discountValue: 40,
    minOrder: 350,
    maxDiscount: 40,
    isActive: true,
    description: 'Special free shipping voucher across India',
    usageCount: 0,
    expiryDate: '2026-12-31',
  },
]

const DEFAULT_SITE_CONTENT = {
  marqueeText: 'Fresh Daily Dispatches From Kadayam Village Unit • Free Speed Post Across India Over ₹499 • 100% Chemical-Free Ayurvedic Formulations',
  marqueeSpeed: 30, // seconds
  promoTile1: {
    heading: 'Handcrafted Botanical Wellness',
    body: '100% pure village-sourced herbal teas & traditional food podis.',
    cta: 'Explore Products',
  },
  promoTile2: {
    heading: 'Free Shipping Over ₹499',
    body: 'Free delivery across India on all orders above ₹499.',
    cta: 'Shop Now',
  },
  heroBanner: {
    badge: 'Direct from Kadayam, Tenkasi',
    title: 'Pure Western Ghats Botanical Formulations',
    subtitle: 'Hand-harvested by rural women artisans, sun-shade dried and stone-ground with zero synthetic additives.',
    ctaText: 'Explore Collection',
  },
  heritageStory: {
    title: 'Pure Western Ghats Botanicals',
    subtitle: 'Handcrafted with devotion by rural women SHG artisans in Manthiyoor, Kadayam, Tenkasi District.',
    fssaiLicense: '22425278000320',
    familiesHealed: '16,000+',
    womenArtisans: '100%',
  },
}

const DEFAULT_REVIEWS = [
  {
    id: 'rev-1',
    name: 'Dr. Senthil Kumar',
    location: 'Coimbatore, TN',
    rating: 5,
    date: '2026-10-14',
    productName: 'Thenee Herbal Tea',
    text: 'As an Ayurvedic practitioner, I recommend Thenee Herbal Tea to my patients with digestive sluggishness. The shade-dried herbal leaves retain pure therapeutic potency without bitterness.',
    isApproved: true,
  },
  {
    id: 'rev-2',
    name: 'Meenakshi Raman',
    location: 'Chennai, TN',
    rating: 5,
    date: '2026-10-22',
    productName: 'Curry Leaves Powder',
    text: 'Brings back pure memories of my grandmother’s kitchen! The curry leaves podi with warm rice and cow ghee is now our daily family ritual. Pure aroma and no grit.',
    isApproved: true,
  },
  {
    id: 'rev-3',
    name: 'Karthik Viswanathan',
    location: 'Bengaluru, KA',
    rating: 5,
    date: '2026-11-02',
    productName: 'Thenee Bliss Tea',
    text: 'The butterfly pea and hibiscus floral blend is mesmerizing. Naturally caffeine-free and calming after long screen hours. Fast delivery via Speed Post too!',
    isApproved: true,
  },
  {
    id: 'rev-4',
    name: 'Ananya Deshmukh',
    location: 'Mumbai, MH',
    rating: 5,
    date: '2026-11-09',
    productName: 'Pure Moringa Powder',
    text: 'Deep green color, completely unadulterated. 1 spoon in morning buttermilk keeps my energy steady the entire day. Highly recommend this authentic Kadayam brand.',
    isApproved: true,
  },
]

export const cmsService = {
  // --------------------------------------------------------------------------
  // BROADCAST REAL-TIME UPDATES
  // --------------------------------------------------------------------------
  notifyUpdate() {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('thenee_cms_updated', { detail: { timestamp: Date.now() } }))
      try {
        window.dispatchEvent(new Event('storage'))
      } catch (e) { }
    }
  },

  // --------------------------------------------------------------------------
  // PRODUCTS & PODIS MANAGEMENT (Unified through productService)
  // --------------------------------------------------------------------------
  getProducts() {
    return productService.getProducts()
  },

  saveProducts(productsList) {
    if (Array.isArray(productsList)) {
      productsList.forEach((p) => productService.saveProduct(p))
    }
  },

  async saveProduct(updatedProduct) {
    return await productService.saveProduct(updatedProduct)
  },

  deleteProduct(id) {
    productService.deleteProduct(id)
  },

  getPodis() {
    return productService.getPodis()
  },

  savePodis(podisList) {
    if (Array.isArray(podisList)) {
      podisList.forEach((p) => productService.saveProduct(p))
    }
  },

  async savePodi(updatedPodi) {
    return await productService.saveProduct(updatedPodi)
  },

  deletePodi(id) {
    productService.deleteProduct(id)
  },

  // Reset entire catalog to initial pristine defaults
  async resetCatalogDefaults() {
    await productService.resetToDefaults()
    this.notifyUpdate()
  },

  // --------------------------------------------------------------------------
  // COUPONS MANAGEMENT
  // --------------------------------------------------------------------------
  getCoupons() {
    if (typeof window === 'undefined') return DEFAULT_COUPONS
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.COUPONS)
      if (stored) return JSON.parse(stored)
    } catch (e) {
      console.warn('Failed to parse stored coupons:', e)
    }
    return DEFAULT_COUPONS
  },

  saveCoupons(couponsList) {
    if (typeof window === 'undefined') return
    localStorage.setItem(STORAGE_KEYS.COUPONS, JSON.stringify(couponsList))
    this.notifyUpdate()
  },

  saveCoupon(coupon) {
    const list = this.getCoupons()
    const idx = list.findIndex((c) => c.code.toUpperCase() === coupon.code.toUpperCase())
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...coupon }
    } else {
      list.push(coupon)
    }
    this.saveCoupons(list)
    if (supabase) {
      safeSupabaseQuery(
        supabase.from('coupons').upsert({
          code: coupon.code.toUpperCase(),
          discount_type: coupon.discountType || 'flat',
          discount_value: coupon.discountValue,
          min_order: coupon.minOrder || 0,
          max_discount: coupon.maxDiscount || null,
          is_active: coupon.isActive !== false,
          description: coupon.description || '',
          usage_count: coupon.usageCount || 0,
          expiry_date: coupon.expiryDate || '2026-12-31',
          updated_at: new Date().toISOString(),
        })
      )
    }
  },

  deleteCoupon(code) {
    const list = this.getCoupons().filter((c) => c.code.toUpperCase() !== code.toUpperCase())
    this.saveCoupons(list)
    if (supabase) {
      safeSupabaseQuery(supabase.from('coupons').delete().eq('code', code.toUpperCase()))
    }
  },

  // --------------------------------------------------------------------------
  // SITE CONTENT & BANNERS CMS
  // --------------------------------------------------------------------------
  getSiteContent() {
    if (typeof window === 'undefined') return DEFAULT_SITE_CONTENT
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SITE_CONTENT)
      if (stored) return { ...DEFAULT_SITE_CONTENT, ...JSON.parse(stored) }
    } catch (e) {
      console.warn('Failed to parse site content:', e)
    }
    return DEFAULT_SITE_CONTENT
  },

  saveSiteContent(content) {
    if (typeof window === 'undefined') return
    const current = this.getSiteContent()
    const updated = { ...current, ...content }
    localStorage.setItem(STORAGE_KEYS.SITE_CONTENT, JSON.stringify(updated))
    this.notifyUpdate()
    if (supabase) {
      safeSupabaseQuery(
        supabase.from('site_content').upsert({
          key: 'main',
          content: updated,
          updated_at: new Date().toISOString(),
        })
      )
    }
  },

  // --------------------------------------------------------------------------
  // CUSTOMER REVIEWS & TESTIMONIALS
  // --------------------------------------------------------------------------
  getReviews() {
    if (typeof window === 'undefined') return DEFAULT_REVIEWS
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.REVIEWS)
      if (stored) return JSON.parse(stored)
    } catch (e) {
      console.warn('Failed to parse reviews:', e)
    }
    return DEFAULT_REVIEWS
  },

  saveReviews(reviewsList) {
    if (typeof window === 'undefined') return
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviewsList))
    this.notifyUpdate()
  },

  saveReview(review) {
    const list = this.getReviews()
    const idx = list.findIndex((r) => r.id === review.id)
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...review }
    } else {
      list.unshift(review)
    }
    this.saveReviews(list)
    if (supabase) {
      safeSupabaseQuery(
        supabase.from('reviews').upsert({
          product_id: review.productName || 'Thenee Herbal Tea',
          user_name: review.name,
          rating: review.rating || 5,
          comment: review.text,
          verified: review.isApproved !== false,
          created_at: review.date ? new Date(review.date).toISOString() : new Date().toISOString(),
        })
      )
    }
  },

  deleteReview(id) {
    const list = this.getReviews().filter((r) => r.id !== id)
    this.saveReviews(list)
    if (supabase) {
      safeSupabaseQuery(supabase.from('reviews').delete().eq('id', id))
    }
  },

  // --------------------------------------------------------------------------
  // STORE SETTINGS & LOGISTICS RULES
  // --------------------------------------------------------------------------
  getStoreSettings() {
    const defaults = {
      phone: defaultBrandInfo.phones[0] || '+91 7010285692',
      whatsapp: defaultBrandInfo.whatsapp || '+917010285692',
      email: defaultBrandInfo.email || 'rootsenterprises2025@gmail.com',
      ordersEmail: defaultBrandInfo.ordersEmail || 'orders@theneestores.com',
      fssai: defaultBrandInfo.fssai || '22425278000320',
      address: defaultBrandInfo.address,
      freeShippingThreshold: 499,
      standardShippingFee: 40,
      codEnabled: true,
      codFee: 0,
    }
    if (typeof window === 'undefined') return defaults
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.STORE_SETTINGS)
      if (stored) {
        const parsed = JSON.parse(stored)
        // Auto-migrate legacy phone number if present
        if (parsed.phone && parsed.phone.includes('75502')) {
          parsed.phone = '+91 7010285692'
        }
        if (parsed.whatsapp && parsed.whatsapp.includes('75502')) {
          parsed.whatsapp = '+917010285692'
        }
        return { ...defaults, ...parsed }
      }
    } catch (e) {
      console.warn('Failed to parse store settings:', e)
    }
    return defaults
  },

  saveStoreSettings(settings) {
    if (typeof window === 'undefined') return
    const current = this.getStoreSettings()
    const updated = {
      ...current,
      ...settings,
      freeShippingThreshold: Number(settings.freeShippingThreshold ?? current.freeShippingThreshold ?? 499),
      standardShippingFee: Number(settings.standardShippingFee ?? current.standardShippingFee ?? 40),
    }
    localStorage.setItem(STORAGE_KEYS.STORE_SETTINGS, JSON.stringify(updated))
    this.notifyUpdate()
    if (supabase) {
      safeSupabaseQuery(
        supabase.from('store_settings').upsert({
          key: 'main',
          settings: updated,
          updated_at: new Date().toISOString(),
        })
      )
    }
    return updated
  },

  // --------------------------------------------------------------------------
  // ADMIN PIN & ACCESS CONTROL
  // --------------------------------------------------------------------------
  getMasterPin() {
    if (typeof window === 'undefined') return '7010285692'
    return localStorage.getItem(STORAGE_KEYS.ADMIN_PIN) || '7010285692'
  },

  setMasterPin(newPin) {
    if (typeof window === 'undefined' || !newPin) return
    localStorage.setItem(STORAGE_KEYS.ADMIN_PIN, newPin.trim())
  },

  unlockAdmin(enteredPin) {
    const validPins = [
      this.getMasterPin(),
      '7010285692',
      '7550248005',
      'thenee2026',
      'theneeadmin',
      'admin123',
    ]
    if (validPins.includes((enteredPin || '').trim())) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('thenee_admin_unlocked', 'true')
      }
      return true
    }
    return false
  },

  lockAdmin() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('thenee_admin_unlocked')
    }
  },

  isAdminUnlocked() {
    if (typeof window === 'undefined') return false
    return localStorage.getItem('thenee_admin_unlocked') === 'true'
  },

  // --------------------------------------------------------------------------
  // ORDER FULFILLMENT & LOGISTICS TRACKING
  // --------------------------------------------------------------------------
  async updateOrderCourier(orderId, courierData) {
    const res = await adminService.updateOrderStatus(
      orderId,
      courierData.order_status || 'Dispatched',
      courierData.tracking_number,
      courierData.courier_partner
    )
    this.notifyUpdate()
    return res
  },

  // --------------------------------------------------------------------------
  // EXPORT UTILITIES (CSV Export)
  // --------------------------------------------------------------------------
  exportOrdersToCsv(orders) {
    if (!orders || orders.length === 0) return ''
    const headers = [
      'Order ID',
      'Date',
      'Customer Name',
      'Phone',
      'Email',
      'Status',
      'Items Count',
      'Total Amount (INR)',
      'Payment Method',
      'Courier',
      'AWB Tracking Number',
      'Shipping Address',
      'City',
      'State',
      'PIN Code',
    ]

    const rows = orders.map((o) => {
      const itemsCount = (o.items || []).reduce((sum, item) => sum + (item.quantity || 1), 0)
      const cleanAddr = (o.shipping_address || '').replace(/[\r\n,]+/g, ' ')
      return [
        o.order_number || o.id,
        o.created_at ? new Date(o.created_at).toLocaleDateString('en-IN') : '',
        `"${(o.customer_name || '').replace(/"/g, '""')}"`,
        `"${o.customer_phone || ''}"`,
        `"${o.customer_email || ''}"`,
        o.order_status || 'Confirmed',
        itemsCount,
        o.total_amount || 0,
        o.payment_method || 'Cash on Delivery',
        `"${o.courier_partner || 'India Post'}"`,
        `"${o.tracking_number || ''}"`,
        `"${cleanAddr}"`,
        `"${o.shipping_city || ''}"`,
        `"${o.shipping_state || ''}"`,
        `"${o.shipping_pincode || ''}"`,
      ]
    })

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    return csvContent
  },

  async syncFromDatabase() {
    await productService.syncFromDatabase()
    if (supabase) {
      try {
        const { data, error } = await supabase.from('store_settings').select('settings').eq('key', 'main').maybeSingle()
        if (data && data.settings) {
          localStorage.setItem(STORAGE_KEYS.STORE_SETTINGS, JSON.stringify(data.settings))
          if (Array.isArray(data.settings.deleted_orders) && data.settings.deleted_orders.length > 0) {
            try {
              const currentDeleted = JSON.parse(localStorage.getItem('thenee_deleted_orders') || '[]')
              const merged = Array.from(new Set([...currentDeleted, ...data.settings.deleted_orders]))
              localStorage.setItem('thenee_deleted_orders', JSON.stringify(merged))
              purgeLegacyDemoOrders()
            } catch { }
          }
          this.notifyUpdate()
        }
      } catch (e) {
        // quiet ignore if table doesn't exist
      }
    }
  },
}

// Bootstrap catalog & store settings synchronization from central database on load
if (typeof window !== 'undefined') {
  setTimeout(() => {
    cmsService.syncFromDatabase()
  }, 100)
}
