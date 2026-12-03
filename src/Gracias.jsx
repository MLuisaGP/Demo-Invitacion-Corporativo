import { useEffect, useRef } from 'react'
import { reduceMotion } from './hooks'

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)
const easeInQuad = (t) => t * t

export default function Gracias() {
  const sectionRef = useRef(null)
  const cometRef = useRef(null)
  const impactFlashRef = useRef(null)
  const impactRingRef = useRef(null)
  const orbitRef = useRef(null)
  const titleRef = useRef(null)
  const flareRef = useRef(null)
  const copyRef = useRef(null)
  const ctaRef = useRef(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduced = reduceMotion()

    const applyProgress = (p) => {
      // 1. Descenso del cometa (p: 0.00 -> 0.44)
      const cometIn = clamp(p / 0.44, 0, 1)
      const cometMove = easeInQuad(cometIn)
      const cometFadeIn = clamp(p / 0.08, 0, 1)
      const cometFadeOut = 1 - clamp((p - 0.43) / 0.1, 0, 1)
      const cometOpacity = reduced ? 0 : cometFadeIn * cometFadeOut

      if (cometRef.current) {
        // La punta del cometa viaja desde 0vh hasta 50vh (centro exacto)
        const headY = -4 + cometMove * 54
        const tailScale = 0.45 + cometMove * 0.75
        cometRef.current.style.opacity = cometOpacity.toFixed(3)
        cometRef.current.style.transform = `translate3d(-50%, calc(${headY.toFixed(2)}vh - 100%), 0) scaleY(${tailScale.toFixed(3)})`
      }

      // 2. Impacto e iluminación del centro (p: 0.40 -> 0.78)
      const impactRaw = clamp((p - 0.39) / 0.32, 0, 1)
      const impactPeak = Math.sin(clamp((p - 0.39) / 0.24, 0, 1) * Math.PI)
      const glowRest = easeOutCubic(clamp((p - 0.44) / 0.28, 0, 1))

      if (impactFlashRef.current) {
        const flashOpacity = reduced ? 0.35 : clamp(impactPeak * 0.95 + glowRest * 0.35, 0, 1)
        const flashScale = reduced ? 1 : 0.25 + easeOutCubic(impactRaw) * 1.15
        impactFlashRef.current.style.opacity = flashOpacity.toFixed(3)
        impactFlashRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${flashScale.toFixed(3)})`
      }

      if (impactRingRef.current) {
        const ringT = clamp((p - 0.42) / 0.36, 0, 1)
        const ringOpacity = reduced ? 0 : Math.sin(ringT * Math.PI) * 0.85
        const ringScale = 0.12 + easeOutCubic(ringT) * 2.15
        impactRingRef.current.style.opacity = ringOpacity.toFixed(3)
        impactRingRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${ringScale.toFixed(3)})`
      }

      // 3. Órbita 3D cobra brillo al encenderse el centro
      if (orbitRef.current) {
        const orbT = reduced ? 1 : easeOutCubic(clamp((p - 0.36) / 0.36, 0, 1))
        orbitRef.current.style.opacity = (0.24 + orbT * 0.48).toFixed(3)
        orbitRef.current.style.setProperty('--orb-scale', (0.86 + orbT * 0.14).toFixed(3))
      }

      // 4. Emerge "Gracias por ser parte" desde la luz central (p: 0.46 -> 0.74)
      const titleT = reduced ? 1 : easeOutCubic(clamp((p - 0.46) / 0.28, 0, 1))
      if (titleRef.current) {
        const scale = 0.84 + titleT * 0.16
        const y = (1 - titleT) * 20
        const blur = (1 - titleT) * 14
        titleRef.current.style.opacity = titleT.toFixed(3)
        titleRef.current.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`
        titleRef.current.style.filter = blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : 'none'
      }

      // 5. Haz horizontal se despliega desde el centro (p: 0.48 -> 0.74)
      const flareT = reduced ? 1 : easeOutCubic(clamp((p - 0.48) / 0.26, 0, 1))
      if (flareRef.current) {
        flareRef.current.style.opacity = flareT.toFixed(3)
        flareRef.current.style.transform = `scaleX(${(0.05 + flareT * 0.95).toFixed(3)})`
      }

      // 6. Mensaje y botón aparecen suavemente (p: 0.62 -> 0.88)
      const copyT = reduced ? 1 : easeOutCubic(clamp((p - 0.62) / 0.22, 0, 1))
      if (copyRef.current) {
        const y = (1 - copyT) * 24
        const blur = (1 - copyT) * 8
        copyRef.current.style.opacity = copyT.toFixed(3)
        copyRef.current.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`
        copyRef.current.style.filter = blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : 'none'
      }

      const ctaT = reduced ? 1 : easeOutCubic(clamp((p - 0.7) / 0.2, 0, 1))
      if (ctaRef.current) {
        const y = (1 - ctaT) * 20
        ctaRef.current.style.opacity = ctaT.toFixed(3)
        ctaRef.current.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`
        ctaRef.current.style.pointerEvents = ctaT > 0.5 ? 'auto' : 'none'
      }
    }

    if (reduced) {
      applyProgress(1)
      return
    }

    let raf = 0
    let visible = false
    let mxRaf = 0
    let nx = 0
    let ny = 0

    const calcScroll = () => {
      raf = 0
      const rect = section.getBoundingClientRect()
      const vh = window.innerHeight || 1
      const enterOffset = vh * 0.35
      const total = Math.max(1, rect.height - vh + enterOffset)
      const p = clamp((-rect.top + enterOffset) / total, 0, 1)
      applyProgress(p)
    }

    const reqScroll = () => {
      if (visible && !raf) raf = requestAnimationFrame(calcScroll)
    }

    const onMove = (e) => {
      if (!visible) return
      const rect = section.getBoundingClientRect()
      nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5
      ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5
      if (!mxRaf) {
        mxRaf = requestAnimationFrame(() => {
          section.style.setProperty('--gx', nx.toFixed(3))
          section.style.setProperty('--gy', ny.toFixed(3))
          mxRaf = 0
        })
      }
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) reqScroll()
      },
      { rootMargin: '15% 0px' }
    )
    io.observe(section)

    window.addEventListener('scroll', reqScroll, { passive: true })
    window.addEventListener('resize', reqScroll)
    window.addEventListener('mousemove', onMove, { passive: true })
    calcScroll()

    return () => {
      io.disconnect()
      window.removeEventListener('scroll', reqScroll)
      window.removeEventListener('resize', reqScroll)
      window.removeEventListener('mousemove', onMove)
      if (raf) cancelAnimationFrame(raf)
      if (mxRaf) cancelAnimationFrame(mxRaf)
    }
  }, [])

  return (
    <section
      id="gracias"
      ref={sectionRef}
      aria-label="Gracias por ser parte"
      className="gracias-scene relative z-10"
    >
      <div className="gracias-sticky flex items-center justify-center text-center px-[5vw] overflow-hidden">
        {/* Aurora y grano */}
        <div
          className="aurora !opacity-35"
          style={{
            transform: 'translate(calc(var(--gx, 0) * 26px), calc(var(--gy, 0) * 26px))',
          }}
          aria-hidden="true"
        />
        <div className="cinema-grain pointer-events-none absolute inset-0" aria-hidden="true" />

        {/* Órbita 3D libre en el fondo */}
        <div
          ref={orbitRef}
          className="gracias-orbit pointer-events-none"
          style={{
            transform:
              'translate(calc(-50% + var(--gx, 0) * -20px), calc(-50% + var(--gy, 0) * -16px)) scale(var(--orb-scale, 0.86))',
          }}
          aria-hidden="true"
        >
          <div className="gracias-core" />
          <div className="gracias-ring gracias-ring-1" />
          <div className="gracias-ring gracias-ring-2" />
          <div className="gracias-ring gracias-ring-3" />
        </div>

        {/* Cometa luminoso que cae hacia el centro con el scroll */}
        <div ref={cometRef} className="gracias-comet pointer-events-none" aria-hidden="true">
          <div className="gracias-comet-tail" />
          <div className="gracias-comet-head" />
        </div>

        {/* Destello e iluminación central al impactar el cometa */}
        <div ref={impactFlashRef} className="gracias-impact-flash pointer-events-none" aria-hidden="true" />
        <div ref={impactRingRef} className="gracias-impact-ring pointer-events-none" aria-hidden="true" />

        {/* Horizonte luminoso curvo en la base */}
        <div className="gracias-horizon pointer-events-none" aria-hidden="true" />

        {/* Contenido abierto, sin contenedores ni cuadros */}
        <div
          className="relative z-10 max-w-[820px] mx-auto flex flex-col items-center"
          style={{
            transform: 'translate(calc(var(--gx, 0) * -8px), calc(var(--gy, 0) * -8px))',
          }}
        >
          <h2
            ref={titleRef}
            className="font-display font-bold tracking-tight leading-[1.02] text-[clamp(2.8rem,8vw,6rem)] text-white will-change-transform"
          >
            <span className="grad-text gracias-title-glow block sm:inline">Gracias</span>{' '}
            <span className="text-white/95">por ser parte</span>
          </h2>

          {/* Haz de luz horizontal cinematográfico */}
          <div ref={flareRef} className="gracias-flare my-7 will-change-transform" aria-hidden="true" />

          <p
            ref={copyRef}
            className="text-mut text-base sm:text-xl max-w-[600px] leading-relaxed will-change-transform"
          >
            Tu presencia hace de NOVA Tech Summit una experiencia única.
            <br />
            <strong className="mt-2 inline-block font-display font-semibold text-white tracking-tight">
              ¡Te esperamos el 12 de marzo!
            </strong>
          </p>

          <div ref={ctaRef} className="mt-10 will-change-transform">
            <a href="#registro" className="btn magnetic !px-9 !py-4 text-base">
              Reservar mi lugar
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
