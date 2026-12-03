import { useEffect, useRef, useState } from 'react'
import { eventStats, eventTracks } from './data'
import { reduceMotion } from './hooks'

const cx = (...a) => a.filter(Boolean).join(' ')
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

const PALETTES = {
  intro: { c1: [0, 212, 255], c2: [108, 92, 231], c3: [56, 189, 248] },
  ia: { c1: [0, 212, 255], c2: [108, 92, 231], c3: [56, 189, 248] },
  cloud: { c1: [108, 92, 231], c2: [0, 212, 255], c3: [167, 139, 250] },
  cyber: { c1: [255, 62, 165], c2: [108, 92, 231], c3: [244, 114, 182] },
  stats: { c1: [0, 212, 255], c2: [255, 62, 165], c3: [108, 92, 231] },
  finale: { c1: [108, 92, 231], c2: [0, 212, 255], c3: [255, 62, 165] },
}

/* ---------- Canvas cinematográfico de fondo: ondas volumétricas + bokeh ---------- */
function CinemaCanvas({ sceneIdRef, scrollProgressRef }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let raf = 0
    let visible = true
    let w = 0
    let h = 0
    let mx = 0.5
    let my = 0.5

    const cur = {
      c1: [...PALETTES.intro.c1],
      c2: [...PALETTES.intro.c2],
      c3: [...PALETTES.intro.c3],
    }

    const particles = Array.from({ length: 44 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 2.2 + 0.6,
      vx: (Math.random() - 0.5) * 0.00028,
      vy: -(Math.random() * 0.00024 + 0.00008),
      a: Math.random() * 0.5 + 0.15,
      depth: Math.random() * 0.8 + 0.2,
    }))

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = rect.width
      h = rect.height
      canvas.width = Math.max(1, Math.floor(w * dpr))
      canvas.height = Math.max(1, Math.floor(h * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const onMove = (e) => {
      mx = Math.min(1, Math.max(0, e.clientX / (window.innerWidth || 1)))
      my = Math.min(1, Math.max(0, e.clientY / (window.innerHeight || 1)))
    }

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }, { rootMargin: '160px' })
    const ro = new ResizeObserver(resize)
    io.observe(canvas)
    ro.observe(canvas)
    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('mousemove', onMove, { passive: true })

    const lerp = (a, b, t) => a + (b - a) * t
    const rgb = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
    const reduced = reduceMotion()

    let t = 0
    const draw = () => {
      raf = requestAnimationFrame(draw)
      if (!visible || !w || !h) return

      t += reduced ? 0.002 : 0.012
      const sp = scrollProgressRef.current || 0
      const tgt = PALETTES[sceneIdRef.current] || PALETTES.intro
      for (let i = 0; i < 3; i++) {
        cur.c1[i] = lerp(cur.c1[i], tgt.c1[i], 0.07)
        cur.c2[i] = lerp(cur.c2[i], tgt.c2[i], 0.07)
        cur.c3[i] = lerp(cur.c3[i], tgt.c3[i], 0.07)
      }

      ctx.clearRect(0, 0, w, h)

      const bg = ctx.createRadialGradient(
        w * (0.5 + (mx - 0.5) * 0.12),
        h * (0.48 + (my - 0.5) * 0.1),
        w * 0.04,
        w * 0.5,
        h * 0.5,
        w * 0.78
      )
      bg.addColorStop(0, rgb(cur.c1, 0.22))
      bg.addColorStop(0.45, rgb(cur.c2, 0.11))
      bg.addColorStop(1, 'rgba(5,6,15,0)')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      for (let layer = 0; layer < 4; layer++) {
        ctx.beginPath()
        const amp = (24 + layer * 14) * (h / 560)
        const freq = 0.0022 + layer * 0.0006
        const phase = t * (0.9 + layer * 0.22) + sp * 9 + layer * 1.4
        const baseY = h * (0.48 + (layer - 1.5) * 0.055) + (my - 0.5) * (16 + layer * 6)

        for (let x = 0; x <= w; x += 20) {
          const y =
            baseY +
            Math.sin(x * freq + phase) * amp +
            Math.cos(x * freq * 0.55 - phase * 0.7) * (amp * 0.5)
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }

        const lineGrad = ctx.createLinearGradient(0, 0, w, 0)
        lineGrad.addColorStop(0, 'rgba(0,0,0,0)')
        lineGrad.addColorStop(0.22, rgb(layer % 2 === 0 ? cur.c1 : cur.c2, 0.28))
        lineGrad.addColorStop(0.55, rgb(cur.c3, 0.36))
        lineGrad.addColorStop(0.82, rgb(cur.c2, 0.24))
        lineGrad.addColorStop(1, 'rgba(0,0,0,0)')

        ctx.strokeStyle = lineGrad
        ctx.lineWidth = layer === 1 ? 2 : 1.1
        ctx.stroke()
      }

      for (const p of particles) {
        if (!reduced) {
          p.x += p.vx
          p.y += p.vy
          if (p.y < -0.05) { p.y = 1.05; p.x = Math.random() }
          if (p.x < -0.05) p.x = 1.05
          if (p.x > 1.05) p.x = -0.05
        }
        const px = (p.x + (mx - 0.5) * 0.04 * p.depth) * w
        const py = (p.y + (my - 0.5) * 0.04 * p.depth) * h
        ctx.beginPath()
        ctx.arc(px, py, p.r, 0, Math.PI * 2)
        ctx.fillStyle = rgb(p.depth > 0.55 ? cur.c1 : cur.c3, p.a)
        ctx.fill()
      }
      ctx.restore()
    }

    draw()
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMove)
    }
  }, [sceneIdRef, scrollProgressRef])

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" aria-hidden="true" />
}

/* ---------- Contador monumental ---------- */
function Counter({ end, active }) {
  const [val, setVal] = useState(0)
  const ranRef = useRef(false)

  useEffect(() => {
    if (!active || ranRef.current) return
    ranRef.current = true
    if (reduceMotion()) { setVal(end); return }
    const t0 = performance.now()
    let raf = 0
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / 1400)
      setVal(Math.round(end * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, end])

  return (
    <b className="font-display text-5xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white">
      {val}
    </b>
  )
}

/* ---------- Sección Sobre el evento: Scroll natural + ondas de luz y salidas direccionales ---------- */
export default function Evento() {
  const sectionRef = useRef(null)
  const bgLayerRef = useRef(null)
  const sceneIdRef = useRef('ia')
  const scrollProgressRef = useRef(0)
  const [statsVisible, setStatsVisible] = useState(false)
  const statsFiredRef = useRef(false)

  useEffect(() => {
    const root = sectionRef.current
    if (!root) return

    const beats = [...root.querySelectorAll('[data-cine-beat]')]
    if (reduceMotion()) {
      setStatsVisible(true)
      beats.forEach((b) => {
        const content = b.querySelector('[data-cine-content]')
        if (content) {
          content.style.opacity = '1'
          content.style.transform = 'none'
          content.style.filter = 'none'
        }
      })
      return
    }

    let raf = 0
    const update = () => {
      raf = 0
      const vh = window.innerHeight || 1
      const secRect = root.getBoundingClientRect()
      const total = Math.max(1, secRect.height - vh)
      scrollProgressRef.current = clamp(-secRect.top / total)

      // Fusión progresiva del fondo volumétrico al entrar desde Manifiesto y al salir hacia Ponentes
      if (bgLayerRef.current) {
        const enterFade = clamp((vh - secRect.top) / (vh * 0.75))
        const exitFade = clamp(secRect.bottom / (vh * 0.65))
        bgLayerRef.current.style.opacity = Math.min(enterFade, exitFade).toFixed(3)
      }

      let closestScene = sceneIdRef.current
      let closestDist = Infinity

      for (const beat of beats) {
        const rect = beat.getBoundingClientRect()
        const center = rect.top + rect.height * 0.5
        // u = 0 cuando el centro entra por abajo, 0.5 en el centro, 1.0 cuando sale por arriba
        const u = (vh - center) / vh

        const dist = Math.abs(u - 0.5)
        if (dist < closestDist) {
          closestDist = dist
          closestScene = beat.dataset.scene || 'intro'
        }

        const mode = beat.dataset.mode // 'intro' | 'rtl' | 'ltr' | 'stats' | 'finale'
        const content = beat.querySelector('[data-cine-content]')
        const ring = beat.querySelector('[data-cine-ring]')
        const flare = beat.querySelector('[data-cine-flare]')
        const wave = beat.querySelector('[data-cine-wave]')
        const beam = beat.querySelector('[data-cine-beam]')

        // Fase de entrada (0.04 -> 0.40) y fase de salida (0.62 -> 1.02)
        const e = clamp((u - 0.04) / 0.36)
        const ee = 1 - Math.pow(1 - e, 3) // easeOutCubic
        const x = clamp((u - 0.62) / 0.38)
        const ex = x * x // easeInQuad

        if (mode === 'stats' && e > 0.35 && !statsFiredRef.current) {
          statsFiredRef.current = true
          setStatsVisible(true)
        }

        // 1) Animación de la onda / destello
        if (ring && flare) {
          // Onda circular desde el centro + destello anamórfico al entrar
          const waveP = clamp((u - 0.02) / 0.42)
          const ringScale = 0.15 + waveP * 2.5
          const ringAlpha = waveP > 0 && waveP < 1 ? Math.sin(waveP * Math.PI) * 0.85 : 0
          ring.style.transform = `translate3d(-50%,-50%,0) scale(${ringScale.toFixed(3)})`
          ring.style.opacity = ringAlpha.toFixed(3)

          const flareP = clamp((u - 0.06) / 0.34)
          const flareScaleX = 0.1 + flareP * 1.4
          const flareAlpha = flareP > 0 && flareP < 1 ? Math.sin(flareP * Math.PI) * 0.95 : 0
          flare.style.transform = `translate3d(-50%,-50%,0) scaleX(${flareScaleX.toFixed(3)})`
          flare.style.opacity = flareAlpha.toFixed(3)
        }

        if (wave) {
          // Onda de luz direccional que barre derecha->izquierda o izquierda->derecha
          const sweepP = clamp((u - 0.02) / 0.44)
          const dir = mode === 'rtl' ? -1 : 1
          const startX = mode === 'rtl' ? 65 : -65
          const curX = startX + dir * sweepP * 130
          const alpha = sweepP > 0 && sweepP < 1 ? Math.sin(sweepP * Math.PI) * 0.95 : 0
          wave.style.transform = `translate3d(${curX.toFixed(2)}vw, -50%, 0)`
          wave.style.opacity = alpha.toFixed(3)
        }

        if (beam) {
          const beamScale = mode === 'finale' ? ee : ee * (1 - ex * 0.6)
          beam.style.transform = `scaleX(${beamScale.toFixed(3)})`
        }

        // 2) Animación del texto (entrada + meseta legible + salida continuando su camino)
        if (!content) continue

        let tx = 0
        let ty = 0
        let sc = 1
        let op = 1
        let bl = 0

        if (mode === 'intro') {
          // Entra desde el centro tras el destello; sale aumentando el tamaño de las letras mientras desaparece
          sc = 0.86 + ee * 0.14 + ex * 0.48
          op = ee * (1 - ex)
          bl = (1 - ee) * 14 + ex * 12
        } else if (mode === 'rtl') {
          // Entra de derecha a izquierda; al seguir bajando continúa hacia la izquierda y desaparece
          tx = (1 - ee) * 20 - ex * 26
          op = ee * (1 - ex)
          bl = (1 - ee) * 12 + ex * 12
        } else if (mode === 'ltr') {
          // Entra de izquierda a derecha; al seguir bajando continúa hacia la derecha y desaparece
          tx = -(1 - ee) * 20 + ex * 26
          op = ee * (1 - ex)
          bl = (1 - ee) * 12 + ex * 12
        } else if (mode === 'stats') {
          // Entra desde el centro y se mantiene visible al cerrar la sección
          ty = (1 - ee) * 34
          sc = 0.94 + ee * 0.06
          op = ee
          bl = (1 - ee) * 10
        }

        content.style.transform = `translate3d(${tx.toFixed(2)}vw, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(3)})`
        content.style.opacity = clamp(op).toFixed(3)
        content.style.filter = bl > 0.2 ? `blur(${bl.toFixed(1)}px)` : 'none'
      }

      sceneIdRef.current = closestScene
    }

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const trackConfigs = [
    { mode: 'rtl', align: 'text-right items-end ml-auto', beamOrigin: 'origin-right', tagsAlign: 'justify-end' },
    { mode: 'ltr', align: 'text-left items-start mr-auto', beamOrigin: 'origin-left', tagsAlign: 'justify-start' },
    { mode: 'rtl', align: 'text-right items-end ml-auto', beamOrigin: 'origin-right', tagsAlign: 'justify-end' },
  ]

  return (
    <section
      id="evento"
      ref={sectionRef}
      className="relative z-10 overflow-x-clip -mt-[16vh] sm:-mt-[22vh]"
      aria-label="Sobre el evento"
    >
      {/* Fondo volumétrico transparente en bordes: se fusiona sin cortes con Manifiesto y Ponentes */}
      <div
        ref={bgLayerRef}
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          maskImage: 'linear-gradient(180deg, transparent 0%, #000 14%, #000 86%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 14%, #000 86%, transparent 100%)',
        }}
        aria-hidden="true"
      >
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <CinemaCanvas sceneIdRef={sceneIdRef} scrollProgressRef={scrollProgressRef} />
          <div className="cinema-grain pointer-events-none absolute inset-0" />
        </div>
      </div>

      {/* Flujo vertical natural: continúa directo después de "El futuro empieza aquí." */}
      <div className="relative z-10 max-w-[1140px] mx-auto px-[6vw] pt-4 pb-0">
        {/* 01 · IA (der->izq), 02 · Nube (izq->der), 03 · Ciberseguridad (der->izq) */}
        {eventTracks.map((track, i) => {
          const cfg = trackConfigs[i]
          return (
            <div
              key={track.id}
              data-cine-beat
              data-scene={track.id}
              data-mode={cfg.mode}
              className="relative min-h-[78vh] flex items-center py-16"
            >
              {/* Onda de luz direccional */}
              <div
                data-cine-wave
                className="cine-dir-wave"
                style={{
                  background: `linear-gradient(90deg, transparent, ${track.accent}, #ffffff, ${track.accent}, transparent)`,
                  boxShadow: `0 0 42px 8px ${track.glow}`,
                }}
                aria-hidden="true"
              />

              <div data-cine-content className={cx('cine-content flex flex-col max-w-3xl w-full', cfg.align)}>
                <p
                  className="font-mono text-xs sm:text-sm uppercase tracking-[.34em] mb-4"
                  style={{ color: track.accent }}
                >
                  {track.code}
                </p>

                <h3 className="font-display font-bold leading-[1.01] tracking-tight text-[clamp(2.4rem,6.6vw,5.2rem)] text-white">
                  {track.title}
                </h3>

                <div
                  data-cine-beam
                  className={cx('cine-beam my-6 rounded-full', cfg.beamOrigin)}
                  style={{
                    background:
                      cfg.mode === 'rtl'
                        ? `linear-gradient(270deg, ${track.accent}, #ffffff, transparent)`
                        : `linear-gradient(90deg, ${track.accent}, #ffffff, transparent)`,
                    boxShadow: `0 0 24px ${track.accent}`,
                  }}
                />

                <p className="text-white/80 text-lg sm:text-2xl font-light leading-relaxed max-w-2xl mb-6">
                  {track.short}
                </p>

                <div className={cx('flex flex-wrap gap-2', cfg.tagsAlign)}>
                  {track.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-white/15 bg-black/35 px-3.5 py-1 text-xs text-white/85 backdrop-blur-md"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )
        })}

        {/* 04 · Cifras monumentales */}
        <div
          data-cine-beat
          data-scene="stats"
          data-mode="stats"
          className="relative min-h-[58vh] flex items-center justify-center pt-16 pb-4"
        >
          <div data-cine-ring className="cine-center-ring" aria-hidden="true" />
          <div data-cine-content className="cine-content text-center w-full">
            <p className="font-mono text-xs uppercase tracking-[.34em] text-nova-b mb-4">
              La magnitud de NOVA 2027
            </p>
            <h3 className="font-display font-bold text-[clamp(2rem,4.8vw,3.8rem)] leading-tight text-white mb-10 sm:mb-14">
              El escenario donde <span className="grad-text">se redefine la industria</span>
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-y-10 gap-x-6 md:divide-x md:divide-white/12">
              {eventStats.map((s) => (
                <div key={s.label} className="px-4">
                  <div className="inline-flex items-baseline gap-0.5">
                    <Counter end={s.end} active={statsVisible} />
                    <span className="font-display text-4xl sm:text-5xl font-bold grad-text">{s.suffix}</span>
                  </div>
                  <p className="uppercase tracking-[.26em] text-xs text-white/90 font-medium mt-3">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
