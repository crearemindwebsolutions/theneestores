import Navbar from './Navbar'
import OfferMarquee from './OfferMarquee'
import Footer from './Footer'
import { brandInfo } from '../data/products'
import { ImageWithSkeleton } from './Skeleton'
import './PagesShared.css'
import './OurStoryPage.css'

const WesternGhatsIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 20h20" />
    <path d="m3 20 5.5-9 4 6 3-4.5 5.5 7.5" opacity="0.5" />
    <path d="M12 11c3-4 7-5 9-5 0 3-1 6-4 8" />
    <path d="M12 11v8" />
    <path d="M12 15c-2-1.5-4-1.5-5 0" />
  </svg>
)

const SunShadeIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="9" r="4" fill="currentColor" fillOpacity="0.12" />
    <path d="M12 2v2.5" />
    <path d="M4.93 4.93l1.77 1.77" />
    <path d="M2 9h2.5" />
    <path d="M22 9h-2.5" />
    <path d="M19.07 4.93l-1.77 1.77" />
    <path d="M3 16c3-1.5 6-1.5 9 0s6 1.5 9 0" />
    <path d="M5 20c2.5-1.2 5-1.2 7 0s4.5 1.2 7 0" opacity="0.65" />
  </svg>
)

const StoneGroundIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.5 11h17c0 4.8-3.6 8-8.5 8s-8.5-3.2-8.5-8Z" fill="currentColor" fillOpacity="0.12" />
    <path d="m16 4 2 2-7.5 7.5a1.8 1.8 0 0 1-2.5 0l-.5-.5a1.8 1.8 0 0 1 0-2.5L16 4Z" />
    <path d="M7 19.5h10" />
    <circle cx="12" cy="14" r="1.2" fill="currentColor" />
  </svg>
)

const CertifiedPurityIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="currentColor" fillOpacity="0.12" />
    <path d="m9 11.5 2 2 4-4" />
  </svg>
)

const STORY_PILLARS = [
  {
    icon: <WesternGhatsIcon />,
    className: 'pillar-icon-ghats',
    title: 'Western Ghats Direct Sourcing',
    desc: 'Harvested from natural fertile soils along the foothills of Tenkasi, enriched by fresh mountain streams and clean village air.',
  },
  {
    icon: <SunShadeIcon />,
    className: 'pillar-icon-sun',
    title: 'Traditional Sun-Shade Drying',
    desc: 'We never apply artificial high-temperature industrial blowers. Shade-drying preserves volatile floral oils, natural green chlorophyll, and delicate antioxidants.',
  },
  {
    icon: <StoneGroundIcon />,
    className: 'pillar-icon-stone',
    title: 'Slow Stone-Ground Craft',
    desc: 'Spices and leaves are gently stone-ground at low RPM to ensure zero friction heat, retaining grandmother’s authentic aroma and curative potency.',
  },
  {
    icon: <CertifiedPurityIcon />,
    className: 'pillar-icon-certified',
    title: 'Zero Preservatives & FSSAI Certified',
    desc: 'No artificial flavors, colors, maltodextrin, or anti-caking agents. Certified under Central FSSAI License #22425278000320.',
  },
]

const IMPACT_NUMS = [
  { num: '16,000+', lbl: 'Families Healed Naturally Across India' },
  { num: '100%', lbl: 'Women-Led Artisanal Rural Processing' },
  { num: '0%', lbl: 'Chemicals, Preservatives or Synthetic Additives' },
  { num: 'FSSAI', lbl: 'Officially Certified Food Safety Standards' },
]

const OurStoryPage = ({ onOpenAccount }) => {
  return (
    <div className="page-wrapper our-story-page">
      <OfferMarquee />
      <header className="site-header-sticky">
        <Navbar onOpenAccount={onOpenAccount} currentRoute="about" />
      </header>

      {/* Hero */}
      <section className="page-hero-banner">
        <div className="page-breadcrumb">
          <a href="#home">Home</a>
          <span className="page-breadcrumb-sep">➔</span>
          <span>Our Story</span>
        </div>
        <h1>Rooted in Kadayam, Tenkasi</h1>
        <p className="page-hero-desc">
          How a humble village initiative in Manthiyoor, Tamil Nadu blossomed into a trusted household
          symbol of pure botanicals and daily wellness.
        </p>

        <div className="page-trust-strip">
          <span className="page-trust-pill">🌾 Kadayam, Tenkasi Roots</span>
          <span className="page-trust-pill">👩‍🌾 100% Women Artisans</span>
          <span className="page-trust-pill">🏺 Heirloom Recipes</span>
          <span className="page-trust-pill">✨ The Roots Enterprises</span>
        </div>
      </section>

      <main className="page-main-content">
        {/* Story Intro Card with Village Image */}
        <div className="story-hero-card">
          <div className="story-hero-text">
            <span className="story-kicker">OUR HUMBLE ORIGINS</span>
            <h2>Where Healing Begins in the Village Soil</h2>
            <p>
              In the serene shadow of the Western Ghats lies Kadayam, an agricultural haven blessed with
              nutrient-rich black and red soil. For generations, village households here maintained unshakeable
              health through homegrown botanical concoctions—hibiscus petals dried under verandah eaves,
              country garlic roasted over slow wood fires, and wild moringa picked fresh at dawn.
            </p>
            <p>
              In 2024, <strong>The Roots Enterprises</strong> was founded with a singular conviction: to rescue
              these profound Tamil herbal traditions from corporate industrialization, and to place them in your hands
              with uncompromising purity.
            </p>
            <div className="story-quote-box">
              <p>
                "We don't manufacture tea in automated factories. Our mothers and sisters in Manthiyoor sort each flower,
                shade-dry every leaf, and blend each jar with prayer and dignity."
              </p>
              <span>— Anitha, Founder, THENEE The Roots Enterprises</span>
            </div>
          </div>

          <div className="story-hero-media">
            <ImageWithSkeleton
              src="/images/custom_thenee/rural-women-artisans.jpg"
              alt="Rural Women Artisans of THENEE"
              className="story-main-img"
              skeletonBorderRadius="16px"
            />
            <span className="img-caption">Our artisan self-help team hand-sorting botanicals in Tenkasi</span>
          </div>
        </div>

        {/* 4 Pillars Section */}
        <div className="story-pillars-section">
          <div className="pillars-header">
            <h2>The 4 Sacred Pillars of THENEE Purity</h2>
            <p>Why every cup and spoonful tastes and heals distinctly better:</p>
          </div>

          <div className="pillars-grid">
            {STORY_PILLARS.map((p, idx) => (
              <div className="pillar-card" key={idx}>
                <div className={`pillar-icon ${p.className || ''}`}>{p.icon}</div>
                <h3>{p.title}</h3>
                <p>{p.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Impact Numbers */}
        <div className="story-impact-strip">
          {IMPACT_NUMS.map((item, idx) => (
            <div className="impact-num-item" key={idx}>
              <span className="impact-big-val">{item.num}</span>
              <span className="impact-big-lbl">{item.lbl}</span>
            </div>
          ))}
        </div>

        {/* Women Empowerment Narrative */}
        <div className="empowerment-narrative-card">
          <div className="empowerment-media">
            <ImageWithSkeleton
              src="/images/custom_thenee/herbal-harvest-village.jpg"
              alt="Village Harvest"
              className="empowerment-img"
              skeletonBorderRadius="16px"
            />
          </div>
          <div className="empowerment-content">
            <span className="story-kicker">COMMUNITY EMPOWERMENT</span>
            <h2>Dignity & Fair Livelihoods for Rural Women</h2>
            <p>
              Every product you purchase has a face and a heartbeat behind it. In rural Tenkasi, access to dignified,
              flexible employment for women has historically been limited.
            </p>
            <p>
              By establishing our processing and blending center directly within the village of Manthiyoor, THENEE
              provides over a dozen local homemakers with reliable monthly incomes, safe working conditions, and
              leadership opportunities. When you enjoy a cup of Thenee Herbal Tea, you are actively supporting a rural family’s
              children education and self-reliance.
            </p>
            <div className="empowerment-buttons">
              <a href="#products" className="btn-story-explore">
                Explore Handcrafted Products →
              </a>
              <a
                href={`https://wa.me/${brandInfo.whatsapp.replace(/\D/g, '')}?text=Hello%20THENEE%2C%20I%20want%20to%20learn%20more%20about%20your%20story.`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-story-wa"
              >
                💬 Chat With Tenkasi Unit
              </a>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default OurStoryPage
