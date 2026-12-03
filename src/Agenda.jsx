import { useCallback, useEffect, useRef, useState } from 'react'
import { agenda } from './data'
import { reduceMotion } from './hooks'

const cx = (...a) => a.filter(Boolean).join(' ')

const TAG_ACCENT = {
  Keynote: '#00d4ff',
  Charla: '#6c5ce7',
  Taller: '#ff3ea5',
  Panel: '#a78bfa',
  Networking: '#38bdf8',
  Social: '#ff3ea5',
  General: '#00d4ff',
}

const STEP_DEG = 55 // Separación angular para la transición circular vertical entre eventos

export default function Agenda() {
  const [day, setDay] = useState(1)
  const [activeIdx, setActiveIdx] = useState(0)

  const items = agenda[day]
  const total = items.length

  const sectionRef = useRef(null)
  const dialRingRef = useRef(null)
  const progressArcRef = useRef(null)
  const nodeRefs = useRef([])
  const cardRefs = useRef([])

  const stateRef = useRef({
    target: 0,
    current: 0,
    raf: 0,
    visible: false,
    lastActive: 0,
  })

  const scrollToIndex = useCallback(
    (idx) => {
      const el = sectionRef.current
      if (!el) return
      const clamped = Math.max(0, Math.min(total - 1, idx))
      if (reduceMotion()) {
        setActiveIdx(clamped)
        return
      }
      const top = el.getBoundingClientRect().top + window.scrollY
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight)
      const targetY = top + (clamped / Math.max(1, total - 1)) * scrollable
      window.scrollTo({ top: targetY, behavior: 'smooth' })
    },
    [total]
  )

  const handleDayChange = (nextDay) => {
    if (nextDay === day) return
    setDay(nextDay)
    setActiveIdx(0)
    stateRef.current.lastActive = 0
    const el = sectionRef.current
    if (el && !reduceMotion()) {
      const top = el.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const reduced = reduceMotion()
    const st = stateRef.current
    const maxIdx = Math.max(1, total - 1)
    const circumference = 2 * Math.PI * 136 // r = 136 en SVG viewBox 0 0 320 320

    const applyLayout = (val) => {
      const progress = val / maxIdx
      const isCompact = window.innerWidth < 768
      const radiusY = isCompact ? 145 : 175
      const depthZ = isCompact ? 110 : 150

      // Rotación del dial orbital: lleva el nodo activo a las 3 en punto (0°)
      const nodeStepDeg = 360 / total
      const dialAngle = -val * nodeStepDeg

      if (dialRingRef.current) {
        dialRingRef.current.style.transform = `rotate(${dialAngle.toFixed(3)}deg)`
      }

      // Contrarrotación de etiquetas en el dial para mantener las horas horizontales
      nodeRefs.current.forEach((node, i) => {
        if (!node) return
        const dist = Math.abs(i - val)
        const wrapDist = Math.min(dist, total - dist)
        const scale = Math.max(0.84, 1.18 - wrapDist * 0.14)
        node.style.transform = `translate(-50%, -50%) rotate(${(-dialAngle).toFixed(3)}deg) scale(${scale.toFixed(3)})`
      })

      // Arco de progreso SVG
      if (progressArcRef.current) {
        const dashOffset = circumference * (1 - Math.max(0.03, progress))
        progressArcRef.current.style.strokeDashoffset = dashOffset.toFixed(2)
      }

      // Posicionamiento circular vertical (rueda 3D): solo visible el evento activo y su transición
      cardRefs.current.forEach((card, i) => {
        if (!card) return
        const diff = i - val
        const absDiff = Math.abs(diff)
        const angleDeg = Math.max(-88, Math.min(88, diff * STEP_DEG))
        const rad = (angleDeg * Math.PI) / 180

        // Trayectoria vertical sobre cilindro circular (x=0 siempre alineado, profundidad en Z y giro en X)
        const y = Math.sin(rad) * radiusY
        const z = (Math.cos(rad) - 1) * depthZ
        const rotX = -angleDeg * 0.75
        const scale = Math.max(0.84, 1 - absDiff * 0.14)
        const opacity = absDiff >= 0.9 ? 0 : Math.pow(1 - absDiff / 0.9, 1.45)
        const blur = absDiff < 0.18 ? 0 : Math.min(4, (absDiff - 0.18) * 5)

        card.style.transform = `translate3d(0px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rotX.toFixed(2)}deg) scale(${scale.toFixed(3)})`
        card.style.opacity = opacity.toFixed(3)
        card.style.visibility = opacity > 0.005 ? 'visible' : 'hidden'
        card.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none'
        card.style.zIndex = String(Math.round(30 - absDiff * 10))
        card.style.pointerEvents = absDiff < 0.45 ? 'auto' : 'none'
      })

      const nearest = Math.round(val)
      if (nearest !== st.lastActive) {
        st.lastActive = nearest
        setActiveIdx(nearest)
      }
    }

    if (reduced) {
      applyLayout(activeIdx)
      return
    }

    const computeTarget = () => {
      const rect = el.getBoundingClientRect()
      const scrollable = Math.max(1, rect.height - window.innerHeight)
      const p = Math.min(1, Math.max(0, -rect.top / scrollable))
      st.target = p * maxIdx
    }

    const tick = () => {
      st.raf = 0
      const delta = st.target - st.current
      if (Math.abs(delta) > 0.0008) {
        st.current += delta * 0.16
        applyLayout(st.current)
        st.raf = requestAnimationFrame(tick)
      } else {
        st.current = st.target
        applyLayout(st.current)
      }
    }

    const schedule = () => {
      computeTarget()
      if (!st.raf) st.raf = requestAnimationFrame(tick)
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        st.visible = entry.isIntersecting
        if (st.visible) schedule()
      },
      { rootMargin: '15% 0px' }
    )

    io.observe(el)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)

    computeTarget()
    st.current = st.target
    applyLayout(st.current)

    return () => {
      io.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (st.raf) cancelAnimationFrame(st.raf)
    }
  }, [day, total])

  const activeItem = items[activeIdx] || items[0]
  const activeAccent = TAG_ACCENT[activeItem[3]] || '#00d4ff'
  const circumference = 2 * Math.PI * 136

  return (
    <section
      id="agenda"
      ref={sectionRef}
      className="agenda-circular-scene relative z-10"
      style={{ height: `${total * 42}vh` }}
      aria-label="Itinerario del evento"
    >
      <div className="agenda-circular-sticky sticky top-0 h-screen overflow-hidden flex flex-col justify-center px-[5vw] py-20 sm:py-24">
        {/* Fondo difuminado con el día activo del reloj */}
        <div
          key={`bg-day-${day}`}
          aria-hidden="true"
          className="agenda-day-watermark pointer-events-none select-none absolute inset-0 z-0 flex flex-col items-end justify-end overflow-hidden text-right px-[5vw] pb-16 sm:pb-20"
        >
          <span
            className="font-display font-bold uppercase leading-[0.88] tracking-[-0.04em] whitespace-nowrap text-[clamp(4.5rem,14vw,12rem)] bg-gradient-to-b from-white/[0.14] via-white/[0.08] to-white/[0.02] bg-clip-text text-transparent transition-[filter] duration-500"
            style={{ filter: `blur(3.5px) drop-shadow(0 0 55px ${activeAccent}2b)` }}
          >
            Día {day}
          </span>
          <span
            className="font-display font-semibold uppercase tracking-[0.28em] -mr-[0.28em] whitespace-nowrap text-[clamp(1rem,2.4vw,2rem)] mt-1 text-white/[0.1] transition-colors duration-500"
            style={{ filter: `blur(2px) drop-shadow(0 0 32px ${activeAccent}26)` }}
          >
            {11 + day} de marzo
          </span>
        </div>

        <div className="relative z-10 max-w-[1180px] w-full mx-auto flex flex-col h-full max-h-[820px] justify-between">
          {/* Encabezado y controles */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 z-20">
            <div>
              <p className="reveal uppercase tracking-[.3em] text-xs text-nova-b mb-2">Itinerario</p>
              <h2 className="reveal font-display font-bold leading-[1.08] text-[clamp(1.8rem,4vw,3.1rem)]">
                Programa del evento
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Selector de día */}
              <div className="glass inline-flex p-1 rounded-full" role="tablist" aria-label="Días del evento">
                {[1, 2].map((d) => (
                  <button
                    key={d}
                    type="button"
                    role="tab"
                    aria-selected={day === d}
                    onClick={() => handleDayChange(d)}
                    className={cx(
                      'px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium transition cursor-pointer',
                      day === d ? 'text-white bg-[image:var(--grad)] shadow-[0_4px_20px_rgba(108,92,231,.4)]' : 'text-mut hover:text-white'
                    )}
                  >
                    Día {d} · {11 + d} mar
                  </button>
                ))}
              </div>

              {/* Controles circulares anterior / siguiente */}
              <div className="hidden sm:flex items-center gap-2">
                <span className="font-mono text-xs text-mut mr-1">
                  <b className="text-white">{String(activeIdx + 1).padStart(2, '0')}</b> / {String(total).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => scrollToIndex(activeIdx - 1)}
                  disabled={activeIdx === 0}
                  aria-label="Sesión anterior"
                  className="glass h-9 w-9 rounded-full grid place-items-center text-white/80 hover:text-white hover:border-nova-b/60 disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m18 15-6-6-6 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToIndex(activeIdx + 1)}
                  disabled={activeIdx === total - 1}
                  aria-label="Siguiente sesión"
                  className="glass h-9 w-9 rounded-full grid place-items-center text-white/80 hover:text-white hover:border-nova-b/60 disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Escenario circular: Dial orbital (izq) + Rueda de tarjetas en arco (der) */}
          <div className="relative flex-1 grid md:grid-cols-[minmax(300px,420px)_1fr] items-center gap-4 md:gap-10 my-2 min-h-0">
            {/* Dial orbital giratorio (visible en md+) */}
            <div className="hidden md:flex items-center justify-center relative select-none">
              <div className="relative w-[330px] h-[330px] lg:w-[370px] lg:h-[370px]">
                {/* Resplandor ambiental del dial */}
                <div
                  className="pointer-events-none absolute inset-10 rounded-full blur-3xl opacity-25 transition-colors duration-500"
                  style={{ background: activeAccent }}
                  aria-hidden="true"
                />

                {/* Anillo SVG con marcas de reloj y arco de progreso */}
                <svg className="absolute inset-0 w-full h-full" viewBox="0 0 320 320" aria-hidden="true">
                  <defs>
                    <linearGradient id="agendaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#00d4ff" />
                      <stop offset="50%" stopColor="#6c5ce7" />
                      <stop offset="100%" stopColor="#ff3ea5" />
                    </linearGradient>
                  </defs>

                  {/* Anillo exterior punteado */}
                  <circle
                    cx="160"
                    cy="160"
                    r="150"
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="1"
                    strokeDasharray="2 7"
                  />

                  {/* Pista base */}
                  <circle
                    cx="160"
                    cy="160"
                    r="136"
                    fill="none"
                    stroke="rgba(255,255,255,0.09)"
                    strokeWidth="2"
                  />

                  {/* Arco de progreso ligado al scroll */}
                  <circle
                    ref={progressArcRef}
                    cx="160"
                    cy="160"
                    r="136"
                    fill="none"
                    stroke="url(#agendaGrad)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference}
                    transform="rotate(0 160 160)"
                  />

                  {/* Anillo interior decorativo */}
                  <circle
                    cx="160"
                    cy="160"
                    r="88"
                    fill="rgba(5,6,15,0.65)"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="1"
                  />
                </svg>

                {/* Puntero focal a las 3 en punto (fuera de la píldora activa para no tapar la hora) */}
                <div
                  className="pointer-events-none absolute top-1/2 left-[calc(100%+20px)] -translate-y-1/2 flex items-center gap-1.5 z-0"
                  aria-hidden="true"
                >
                  <span
                    className="h-2 w-2 rounded-full transition-colors duration-300"
                    style={{ background: activeAccent, boxShadow: `0 0 12px ${activeAccent}` }}
                  />
                  <span
                    className="h-px w-6 lg:w-10 opacity-70 transition-colors duration-300"
                    style={{ background: `linear-gradient(90deg, ${activeAccent}, transparent)` }}
                  />
                </div>

                {/* Capa giratoria con los nodos horarios alrededor del círculo */}
                <div
                  ref={dialRingRef}
                  className="absolute inset-0 will-change-transform"
                >
                  {items.map(([h, title, , tag], i) => {
                    const angleRad = ((i * (360 / total)) * Math.PI) / 180
                    const rPct = 42.5 // radio porcentual coincidente con r=136/320
                    const left = 50 + Math.cos(angleRad) * rPct
                    const top = 50 + Math.sin(angleRad) * rPct
                    const isAct = i === activeIdx
                    const accent = TAG_ACCENT[tag] || '#00d4ff'

                    return (
                      <button
                        key={`${day}-${h}`}
                        ref={(el) => { nodeRefs.current[i] = el }}
                        type="button"
                        onClick={() => scrollToIndex(i)}
                        title={`${h} · ${title}`}
                        aria-label={`Ir a ${h} ${title}`}
                        style={{ left: `${left}%`, top: `${top}%` }}
                        className={cx(
                          'absolute z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-display font-semibold cursor-pointer transition-colors duration-300 will-change-transform',
                          isAct
                            ? 'bg-[#0b0e24] text-white border-nova-b/70 shadow-[0_0_22px_rgba(0,212,255,.35)]'
                            : 'bg-[#070917]/90 text-mut border-white/10 hover:text-white hover:border-white/30'
                        )}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full shrink-0"
                          style={{
                            background: isAct ? accent : 'rgba(255,255,255,0.35)',
                            boxShadow: isAct ? `0 0 8px ${accent}` : 'none',
                          }}
                        />
                        <span>{h}</span>
                      </button>
                    )
                  })}
                </div>

                {/* Centro fijo del dial con hora y etiqueta activa */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                  <span className="font-mono text-[10px] uppercase tracking-[.28em] text-mut">
                    Día {day} · {11 + day} mar
                  </span>
                  <span
                    className="font-display font-bold text-4xl lg:text-[2.6rem] leading-none mt-1.5 tracking-tight transition-colors duration-300"
                    style={{ color: activeAccent }}
                  >
                    {activeItem[0]}
                  </span>
                  <span className="mt-2 text-[11px] uppercase tracking-[.2em] px-2.5 py-0.5 rounded-full border border-white/15 bg-white/[0.04] text-white/85">
                    {activeItem[3]}
                  </span>
                </div>
              </div>
            </div>

            {/* Rueda vertical de tarjetas con efecto circular 3D */}
            <div className="relative h-[380px] sm:h-[440px] md:h-[500px] flex items-center justify-center md:justify-start [perspective:1100px]">
              <ol className="agenda-wheel-list relative w-full max-w-[560px] h-[156px] list-none p-0 m-0 [transform-style:preserve-3d]">
                {items.map(([h, t, p, tag], i) => {
                  const isAct = i === activeIdx
                  const accent = TAG_ACCENT[tag] || '#00d4ff'
                  return (
                    <li
                      key={`${day}-${h}`}
                      ref={(el) => { cardRefs.current[i] = el }}
                      onClick={() => scrollToIndex(i)}
                      className={cx(
                        'agenda-wheel-card absolute inset-x-0 top-0 rounded-2xl p-5 sm:p-6 border backdrop-blur-xl cursor-pointer transition-[border-color,box-shadow,background-color] duration-300 will-change-transform [backface-visibility:hidden]',
                        isAct
                          ? 'bg-[#0b0e24]/92 border-nova-b/60 shadow-[0_24px_70px_rgba(0,0,0,.65),0_0_32px_rgba(0,212,255,.16)]'
                          : 'bg-white/[0.035] border-white/10 hover:border-white/25'
                      )}
                    >
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{
                              background: accent,
                              boxShadow: isAct ? `0 0 12px ${accent}` : 'none',
                            }}
                          />
                          <time
                            className="font-display font-bold text-base sm:text-lg tracking-tight"
                            style={{ color: accent }}
                          >
                            {h}
                          </time>
                          <span className="font-mono text-[11px] text-white/35">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                        </div>
                        <span className="text-[.7rem] uppercase tracking-[.14em] px-2.5 py-0.5 rounded-full border border-white/12 bg-white/[0.04] text-mut">
                          {tag}
                        </span>
                      </div>

                      <h3 className="font-display font-semibold text-base sm:text-xl text-white leading-snug">
                        {t}
                      </h3>
                      <p className="text-mut text-xs sm:text-sm mt-1.5 leading-relaxed">
                        {p}
                      </p>
                    </li>
                  )
                })}
              </ol>
            </div>
          </div>

          {/* Barra inferior móvil + indicación de scroll circular */}
          <div className="flex items-center justify-between gap-4 z-20">
            <p className="text-xs text-mut/80 flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-nova-b animate-pulse" />
              Desplaza para girar el itinerario o selecciona cualquier horario
            </p>

            {/* Puntos rápidos de navegación en móvil */}
            <div className="flex md:hidden items-center gap-1.5" aria-label="Navegación rápida">
              {items.map(([h], i) => (
                <button
                  key={`${day}-dot-${h}`}
                  type="button"
                  onClick={() => scrollToIndex(i)}
                  aria-label={`Ir a ${h}`}
                  className={cx(
                    'h-2 rounded-full transition-all cursor-pointer',
                    i === activeIdx ? 'w-6 bg-[image:var(--grad)]' : 'w-2 bg-white/20'
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
