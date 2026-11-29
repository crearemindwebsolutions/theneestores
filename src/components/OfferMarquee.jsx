import useStoreSettings from '../lib/useStoreSettings'
import './OfferMarquee.css'

const OfferMarqueeTrack = ({ offers }) => (
  <div className="offer-track">
    {offers.map((offer, idx) => (
      <span className="offer-item" key={idx}>
        {offer}
        <span className="offer-dot" aria-hidden="true">
          ✦
        </span>
      </span>
    ))}
  </div>
)

const OfferMarquee = () => {
  const settings = useStoreSettings()
  const fssai = settings?.fssai || '22425278000320'
  const threshold = settings?.freeShippingThreshold ?? 499

  const offers = [
    'CRAFTED BY RURAL WOMEN IN TAMIL NADU',
    '100% PURE & ORGANIC BOTANICALS',
    `FSSAI LICENSED: ${fssai}`,
    '16,000+ STRONG HAPPY CUSTOMER FAMILY',
    'ZERO CHEMICALS, ZERO PRESERVATIVES, ZERO ADDED SUGAR',
    'DIRECT FROM KADAYAM, TENKASI VILLAGE ROOTS',
    `FREE SHIPPING ACROSS INDIA OVER ₹${threshold}`,
  ]

  return (
    <div className="offer-marquee">
      <div className="offer-marquee-track">
        <OfferMarqueeTrack offers={offers} />
        <OfferMarqueeTrack offers={offers} aria-hidden="true" />
      </div>
    </div>
  )
}

export default OfferMarquee
