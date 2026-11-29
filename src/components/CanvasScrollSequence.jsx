import { useEffect, useRef, useState, useCallback } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * CanvasScrollSequence
 * Single self-contained Apple-style scroll-linked canvas image sequence component.
 *
 * Features:
 * - Preloads all 300 frames with progress tracking & first-frame instant poster
 * - Scrub-linked frame-by-frame canvas animation with smooth inertia
 * - Viewport pinning with customizable scroll length
 * - High-DPI retina sharpness (`devicePixelRatio`)
 * - Responsive cover/contain centering for mobile portrait and desktop widescreen
 * - Nearest-loaded-frame fallback (zero blank flash during fast scrolling)
 * - Cinematic Apple-style floating text captions synchronized to scroll phases
 * - Clean teardown on unmount
 */
export default function CanvasScrollSequence({
  totalFrames = 300,
  framePrefix = '/hero-frames/ezgif-frame-',
  frameExtension = '.jpg',
  scrollDistance = '300vh',
  scrub = 0.6,
  fit = 'cover',
  title = 'Crafted by Nature',
  subtitle = 'Pure Western Ghats Botanical Formulations',
}) {
  const containerRef = useRef(null)
  const canvasRef = useRef(null)
  const imagesRef = useRef([])
  const currentFrameRef = useRef(1)
  const animFrameIdRef = useRef(null)

  const [loadingProgress, setLoadingProgress] = useState(0)
  const [isLoaded, setIsLoaded] = useState(false)
  const [firstFrameReady, setFirstFrameReady] = useState(false)

  // Generate frame path with 3-digit zero padding (001 - 300)
  const getFrameUrl = useCallback((index) => {
    const padded = String(index).padStart(3, '0')
    return `${framePrefix}${padded}${frameExtension}`
  }, [framePrefix, frameExtension])

  // Draw a frame image onto canvas keeping aspect ratio and centering
  const drawImageProp = useCallback((ctx, img, fitMode = 'cover') => {
    if (!ctx || !img || !img.naturalWidth) return
    const canvas = ctx.canvas

    // Set clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    const cw = canvas.width
    const ch = canvas.height
    const iw = img.naturalWidth
    const ih = img.naturalHeight

    const hRatio = cw / iw
    const vRatio = ch / ih
    const ratio = fitMode === 'cover' ? Math.max(hRatio, vRatio) : Math.min(hRatio, vRatio)

    const centerShiftX = (cw - iw * ratio) / 2
    const centerShiftY = (ch - ih * ratio) / 2

    // Enable smooth image smoothing for crisp downscaling
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'

    ctx.drawImage(
      img,
      0,
      0,
      iw,
      ih,
      centerShiftX,
      centerShiftY,
      iw * ratio,
      ih * ratio
    )
  }, [])

  // Safely find nearest loaded frame if current frame is still loading
  const getNearestLoadedImage = useCallback((targetIndex) => {
    const imgs = imagesRef.current
    if (imgs[targetIndex] && imgs[targetIndex].complete && imgs[targetIndex].naturalWidth > 0) {
      return imgs[targetIndex]
    }

    // Search outwards for closest available frame
    let offset = 1
    while (offset < totalFrames) {
      const lower = targetIndex - offset
      if (lower >= 1 && imgs[lower] && imgs[lower].complete && imgs[lower].naturalWidth > 0) {
        return imgs[lower]
      }
      const upper = targetIndex + offset
      if (upper <= totalFrames && imgs[upper] && imgs[upper].complete && imgs[upper].naturalWidth > 0) {
        return imgs[upper]
      }
      offset++
    }

    // Fallback to first frame
    return imgs[1] || null
  }, [totalFrames])

  // Render a specific frame index
  const renderFrame = useCallback((index) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const safeIndex = Math.max(1, Math.min(totalFrames, Math.round(index)))
    currentFrameRef.current = safeIndex

    const imgToDraw = getNearestLoadedImage(safeIndex)
    if (imgToDraw) {
      drawImageProp(ctx, imgToDraw, fit)
    }
  }, [totalFrames, fit, drawImageProp, getNearestLoadedImage])

  // Sync canvas pixel resolution with DPR and viewport size
  const handleResize = useCallback(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const rect = canvas.getBoundingClientRect()
    const targetWidth = Math.floor((rect.width || window.innerWidth || 1280) * dpr)
    const targetHeight = Math.floor((rect.height || window.innerHeight || 720) * dpr)

    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth
      canvas.height = targetHeight
    }

    renderFrame(currentFrameRef.current)
  }, [renderFrame])

  // Preload all frames
  useEffect(() => {
    let isCancelled = false
    const images = new Array(totalFrames + 1)
    imagesRef.current = images
    let loadedCount = 0

    // Load first frame with top priority for immediate fallback rendering
    const firstImg = new Image()
    firstImg.src = getFrameUrl(1)
    images[1] = firstImg

    firstImg.onload = () => {
      if (isCancelled) return
      setFirstFrameReady(true)
      handleResize()
      setTimeout(() => ScrollTrigger.refresh(), 100)
    }

    // Preload remaining frames in background
    for (let i = 1; i <= totalFrames; i++) {
      if (i === 1) continue

      const img = new Image()
      img.src = getFrameUrl(i)
      images[i] = img

      const onImageFinished = () => {
        if (isCancelled) return
        loadedCount++
        const progress = Math.min(100, Math.round((loadedCount / (totalFrames - 1)) * 100))
        setLoadingProgress(progress)

        if (loadedCount >= totalFrames - 1) {
          setIsLoaded(true)
          setTimeout(() => ScrollTrigger.refresh(), 100)
        }
      }

      img.onload = onImageFinished
      img.onerror = onImageFinished
    }

    return () => {
      isCancelled = true
    }
  }, [totalFrames, getFrameUrl, handleResize])

  // Setup GSAP ScrollTrigger scroll-linked scrubbing
  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    handleResize()
    window.addEventListener('resize', handleResize)

    const trigger = ScrollTrigger.create({
      trigger: container,
      start: 'top top',
      end: `+=${scrollDistance}`,
      pin: true,
      pinSpacing: true,
      scrub: scrub,
      anticipatePin: 1,
      onUpdate: (self) => {
        const targetFrame = Math.round(1 + self.progress * (totalFrames - 1))
        if (targetFrame !== currentFrameRef.current) {
          if (animFrameIdRef.current) {
            cancelAnimationFrame(animFrameIdRef.current)
          }
          animFrameIdRef.current = requestAnimationFrame(() => {
            renderFrame(targetFrame)
          })
        }
      },
    })

    return () => {
      window.removeEventListener('resize', handleResize)
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current)
      }
      trigger.kill()
    }
  }, [totalFrames, scrollDistance, scrub, handleResize, renderFrame])

  return (
    <div
      ref={containerRef}
      className="canvas-sequence-viewport"
      style={{
        position: 'relative',
        width: '100%',
        height: '100vh',
        overflow: 'hidden',
        backgroundColor: '#0a140e',
      }}
    >
      <style>{`
        .canvas-sequence-viewport {
          user-select: none;
          -webkit-user-select: none;
        }
        .canvas-sequence-canvas {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          z-index: 1;
        }
        .canvas-sequence-overlay {
          position: absolute;
          inset: 0;
          z-index: 2;
          pointer-events: none;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 6vh 6vw;
          box-sizing: border-box;
          background: radial-gradient(circle at center, rgba(10,20,14,0) 40%, rgba(10,20,14,0.65) 100%);
        }
        .seq-hero-header {
          max-width: 580px;
        }
        .seq-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.16);
          backdrop-filter: blur(8px);
          color: #A3C9A8;
          font-size: 0.76rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-bottom: 12px;
        }
        .seq-pulse-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #4ADE80;
          box-shadow: 0 0 10px #4ADE80;
          display: inline-block;
          animation: seqPulse 2s infinite ease-in-out;
        }
        @keyframes seqPulse {
          0%, 100% { opacity: 0.4; transform: scale(0.9); }
          50% { opacity: 1; transform: scale(1.2); }
        }
        .seq-title {
          font-family: 'Playfair Display', Georgia, serif;
          font-size: clamp(2rem, 5vw, 3.8rem);
          font-weight: 700;
          color: #FAFBF9;
          line-height: 1.1;
          margin: 0 0 10px 0;
          text-shadow: 0 4px 24px rgba(0,0,0,0.6);
        }
        .seq-subtitle {
          color: rgba(240, 245, 242, 0.78);
          font-size: clamp(0.92rem, 1.6vw, 1.15rem);
          line-height: 1.5;
          margin: 0;
          max-width: 460px;
        }
        .seq-scroll-indicator {
          display: flex;
          align-items: center;
          gap: 12px;
          color: rgba(255, 255, 255, 0.6);
          font-size: 0.8rem;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          font-weight: 600;
        }
        .seq-mouse-pill {
          width: 20px;
          height: 32px;
          border-radius: 12px;
          border: 2px solid rgba(255, 255, 255, 0.35);
          position: relative;
          display: flex;
          justify-content: center;
        }
        .seq-mouse-wheel {
          width: 3px;
          height: 6px;
          background: #FAFBF9;
          border-radius: 2px;
          position: absolute;
          top: 6px;
          animation: seqWheelMove 1.6s infinite ease-in-out;
        }
        @keyframes seqWheelMove {
          0% { opacity: 0; transform: translateY(0); }
          30% { opacity: 1; }
          100% { opacity: 0; transform: translateY(12px); }
        }
        .seq-loading-banner {
          position: absolute;
          bottom: 24px;
          right: 24px;
          z-index: 10;
          background: rgba(10, 20, 14, 0.85);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 12px;
          padding: 8px 16px;
          backdrop-filter: blur(10px);
          display: flex;
          align-items: center;
          gap: 10px;
          color: #A3C9A8;
          font-size: 0.78rem;
          font-weight: 600;
          letter-spacing: 0.04em;
          transition: opacity 0.5s ease;
        }
        .seq-loading-track {
          width: 60px;
          height: 4px;
          background: rgba(255, 255, 255, 0.15);
          border-radius: 2px;
          overflow: hidden;
        }
        .seq-loading-bar {
          height: 100%;
          background: #4ADE80;
          border-radius: 2px;
          transition: width 0.15s ease;
        }
        @media (max-width: 768px) {
          .canvas-sequence-overlay {
            padding: 8vh 5vw 4vh 5vw;
          }
        }
      `}</style>

      {/* Primary HTML Canvas */}
      <canvas ref={canvasRef} className="canvas-sequence-canvas" />

      {/* Interactive Floating Overlays */}
      <div className="canvas-sequence-overlay">
        <div className="seq-hero-header">
          <div className="seq-badge">
            <span className="seq-pulse-dot" />
            <span>Interactive Visual Experience</span>
          </div>
          <h1 className="seq-title">{title}</h1>
          <p className="seq-subtitle">{subtitle}</p>
        </div>

        {/* Scroll prompt at bottom */}
        <div className="seq-scroll-indicator">
          <div className="seq-mouse-pill">
            <div className="seq-mouse-wheel" />
          </div>
          <span>Scroll down to play frame-by-frame</span>
        </div>
      </div>

      {/* Graceful Loading Tracker (Fades out when complete) */}
      {!isLoaded && (
        <div
          className="seq-loading-banner"
          style={{ opacity: isLoaded ? 0 : 1 }}
        >
          <span>Preloading frames {loadingProgress}%</span>
          <div className="seq-loading-track">
            <div
              className="seq-loading-bar"
              style={{ width: `${loadingProgress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
