import { useEffect, useRef, useState } from 'react'
import Particles from './Particles'
import Evento from './Evento'
import Agenda from './Agenda'
import Hoteles from './Hoteles'
import Registro from './Registro'
import Gracias from './Gracias'
import { useReveal, useScene, useCountdown, reduceMotion } from './hooks'
import { EVENT_DATE, speakers, sponsors, manifesto } from './data'

const cx = (...a) => a.filter(Boolean).join(' ')

/* ---------- Intro cinemática ---------- */
function Intro({ onOpen }) {
  const [state, setState] = useState('')
  useEffect(() => {
    const t1 = setTimeout(() => { setState('open'); onOpen() }, 2100)
    const t2 = setTimeout(() => setState('open done'), 3300)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])
  const skip = () => { setState('open done'); onOpen() }
  return (
    <div className={cx('intro', state)} aria-hidden={state.includes('done')}>
      <div className="bar t" /><div className="bar b" /><div className="flare" />
      <div className="logo-i">NOVA</div>
      <button onClick={skip} className="absolute bottom-6 right-6 z-10 text-xs tracking-widest uppercase text-mut hover:text-white">Saltar</button>
    </div>
  )
}

/* ---------- Efectos globales: progreso, glow, tilt, magnético ---------- */
function useGlobalFx() {
  useEffect(() => {
    const prog = document.getElementById('progress'), glow = document.getElementById('glow'), nav = document.getElementById('nav')
    let raf = 0, mx = 0, my = 0
    const onScroll = () => {
      const h = document.documentElement
      prog.style.transform = `scaleX(${h.scrollTop / (h.scrollHeight - h.clientHeight)})`
      nav.classList.toggle('bg-bg/75', scrollY > 40); nav.classList.toggle('backdrop-blur-xl', scrollY > 40)
    }
    const onMove = (e) => {
      mx = e.clientX; my = e.clientY
      if (!raf) raf = requestAnimationFrame(() => { glow.style.transform = `translate(${mx - 250}px,${my - 250}px)`; raf = 0 })
      const card = e.target.closest && e.target.closest('.tilt')
      if (card && !matchMedia('(pointer:coarse)').matches) {
        const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
        card.style.setProperty('--mx', x * 100 + '%'); card.style.setProperty('--my', y * 100 + '%')
        card.style.transform = `perspective(800px) rotateY(${(x - .5) * 10}deg) rotateX(${(.5 - y) * 10}deg) translateY(-4px)`
      }
      const m = e.target.closest && e.target.closest('.magnetic')
      if (m) { const r = m.getBoundingClientRect(); m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .2}px,${(e.clientY - r.top - r.height / 2) * .3}px)` }
    }
    const onOut = (e) => {
      const c = e.target.closest && e.target.closest('.tilt'); if (c) c.style.transform = ''
      const m = e.target.closest && e.target.closest('.magnetic'); if (m) m.style.transform = ''
    }
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('mousemove', onMove); document.addEventListener('mouseout', onOut)
    onScroll()
    return () => { removeEventListener('scroll', onScroll); removeEventListener('mousemove', onMove); document.removeEventListener('mouseout', onOut) }
  }, [])
}

/* ---------- Hero ---------- */
function Split({ text, start, grad }) {
  return (
    <span className={grad ? 'grad-text' : ''} aria-hidden="true">
      {[...text].map((c, i) => (
        <span key={i} className="ch" style={{ animationDelay: `${start + i * 0.045}s` }}>{c === ' ' ? '\u00a0' : c}</span>
      ))}
    </span>
  )
}

function Hero() {
  const [d, h, m, s] = useCountdown(EVENT_DATE)
  const heroRef = useRef(null)
  useEffect(() => {
    if (reduceMotion()) return
    const el = heroRef.current
    const move = (e) => {
      const x = (e.clientX / innerWidth - .5), y = (e.clientY / innerHeight - .5)
      el.style.setProperty('--px', x.toFixed(3)); el.style.setProperty('--py', y.toFixed(3))
    }
    addEventListener('mousemove', move)
    return () => removeEventListener('mousemove', move)
  }, [])
  const fade = (n) => ({ animationDelay: `${n}s` })
  return (
    <section id="inicio" ref={heroRef} className="relative z-10 min-h-screen flex items-center justify-center text-center px-[5vw] pt-32 pb-20 overflow-hidden">
      <div className="aurora" style={{ transform: 'translate(calc(var(--px,0)*30px),calc(var(--py,0)*30px))' }} />
      <div className="max-w-[980px]" style={{ transform: 'translate(calc(var(--px,0)*-12px),calc(var(--py,0)*-12px))' }}>
        <p className="hero-fade uppercase tracking-[.3em] text-xs text-nova-b mb-5" style={fade(.1)}>Estás invitado · Edición 2027</p>
        <h1 className="font-display font-bold leading-[1.02] tracking-tight text-[clamp(2.6rem,8vw,6.2rem)]" style={{ perspective: 800 }}>
          <span className="sr-only">NOVA TECH SUMMIT 2027</span>
          <Split text="NOVA TECH" start={.2} /><br /><Split text="SUMMIT 2027" start={.6} grad />
        </h1>
        <p className="hero-fade max-w-[680px] mx-auto my-6 text-mut text-lg" style={fade(1.4)}>
          Inteligencia artificial, nube, ciberseguridad y el futuro de la industria. Dos días para conectar con quienes están construyendo lo que sigue.
        </p>
        <div className="hero-fade flex gap-3 justify-center flex-wrap mb-8 text-sm" style={fade(1.6)}>
          <span className="glass rounded-full px-5 py-2">📅 12 – 13 de marzo, 2027</span>
          <span className="glass rounded-full px-5 py-2">📍 Ciudad de México</span>
        </div>
        <div className="hero-fade flex gap-3 sm:gap-4 justify-center flex-wrap mb-9" style={fade(1.8)} aria-label="Cuenta regresiva">
          {[[d, 'Días'], [h, 'Horas'], [m, 'Minutos'], [s, 'Segundos']].map(([v, l]) => (
            <div key={l} className="glass rounded-2xl w-[76px] sm:w-[110px] py-4">
              <b key={v} className="tick block font-display text-3xl sm:text-[2.6rem] leading-none">{String(v).padStart(2, '0')}</b>
              <small className="text-mut uppercase tracking-[.15em] text-[.65rem]">{l}</small>
            </div>
          ))}
        </div>
        <div className="hero-fade flex gap-3 justify-center flex-wrap" style={fade(2)}>
          <a href="#registro" className="btn magnetic">Reservar mi lugar</a>
          <a href="#agenda" className="btn ghost magnetic">Ver itinerario</a>
        </div>
      </div>
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-6 h-10 rounded-2xl border-2 border-white/15" aria-hidden="true">
        <span className="scroll-dot block w-1 h-2 mx-auto mt-1.5 bg-nova-b rounded" />
      </div>
    </section>
  )
}

/* ---------- Escena fijada: manifiesto frase por frase con órbita 3D ---------- */
function Manifesto() {
  const ref = useScene((p, el) => {
    const beats = el.querySelectorAll('.beat')
    const dots = el.querySelectorAll('.beat-dot')
    const orbit = el.querySelector('.orbit')
    const n = beats.length
    const idx = Math.min(n - 1, Math.floor(p * n))
    beats.forEach((b, i) => {
      b.classList.toggle('active', i === idx)
      b.classList.toggle('past', i < idx)
    })
    dots.forEach((d, i) => d.classList.toggle('on', i === idx))

    // En la última frase ("El futuro empieza aquí."), el círculo se convierte en destello de luz
    const isFinal = idx === n - 1
    if (orbit) orbit.classList.toggle('flash', isFinal)
    const fp = Math.min(1, Math.max(0, (p - 0.75) / 0.25))
    el.style.setProperty('--fp', fp.toFixed(4))
  })
  return (
    <section ref={ref} className="scene relative z-10" aria-label="Manifiesto">
      <div className="stick">
        <div className="orbit" aria-hidden="true">
          <div className="core" /><div className="ring" /><div className="ring r2" /><div className="ring r3" />
          <div className="orbit-burst" /><div className="orbit-flare" />
        </div>

        {manifesto.map((b, i) => (
          <div key={b.tag} className={cx('beat', b.pos, i === 0 && 'active')}>
            <p className="uppercase tracking-[.32em] text-[.72rem] text-nova-b mb-3">{b.tag}</p>
            <h2 className={cx(
              'font-display font-bold leading-[1.02] tracking-tight',
              b.hero ? 'text-[clamp(2.4rem,7vw,5.4rem)] grad-text' : 'text-[clamp(2.1rem,5.8vw,4.4rem)] text-white'
            )}>
              {b.text}
            </h2>
            <div className="beat-line my-4" />
            <p className="text-mut text-base sm:text-lg">{b.sub}</p>
          </div>
        ))}

        <div className="absolute right-5 sm:right-8 top-1/2 -translate-y-1/2 flex flex-col gap-2.5 z-10" aria-hidden="true">
          {manifesto.map((b, i) => <span key={b.tag} className={cx('beat-dot', i === 0 && 'on')} />)}
        </div>
      </div>
    </section>
  )
}

const Eyebrow = ({ children }) => <p className="reveal uppercase tracking-[.3em] text-xs text-nova-b mb-4">{children}</p>
const H2 = ({ children }) => <h2 className="reveal font-display font-bold leading-[1.1] text-[clamp(2rem,4.5vw,3.4rem)] mb-4">{children}</h2>

/* ---------- Ponentes: carrusel editorial con retratos ---------- */
function Speakers() {
  const row = [...speakers, ...speakers]
  const featured = speakers[0]

  const secRef = useRef(null)
  const trackRef = useRef(null)
  const ctrl = useRef({ pos: 0, nudge: 0, hold: 0, hoverCard: false, hoverArrow: false })

  useEffect(() => {
    const track = trackRef.current, sec = secRef.current
    if (!track || !sec) return
    let raf = 0, last = performance.now(), visible = false
    const reduced = reduceMotion()

    const tick = (now) => {
      raf = 0
      if (!visible) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const c = ctrl.current
      const half = track.scrollWidth / 2
      if (half > 0) {
        if (!reduced && !c.hoverCard && !c.hoverArrow && c.hold === 0) {
          c.pos += 26 * dt
        }
        if (c.hold !== 0) c.pos += c.hold * 340 * dt
        if (Math.abs(c.nudge) > 0.4) {
          const step = c.nudge * Math.min(1, dt * 10)
          c.pos += step
          c.nudge -= step
        } else {
          c.nudge = 0
        }
        c.pos = ((c.pos % half) + half) % half
        track.style.transform = `translate3d(${-c.pos}px,0,0)`
      }
      raf = requestAnimationFrame(tick)
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick) }
    }, { rootMargin: '100px 0px' })
    io.observe(sec)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [])

  const nudge = (dir) => { ctrl.current.nudge += dir * 280 }
  const setHold = (dir) => { ctrl.current.hold = dir }

  return (
    <section id="ponentes" ref={secRef} className="relative z-10 w-full overflow-x-clip pt-16 pb-24 md:pt-20 md:pb-32" aria-label="Ponentes">
      <div className="relative z-10 mx-auto max-w-7xl">
        {/* Encabezado centrado estilo editorial */}
        <div className="mx-auto mb-16 flex max-w-4xl flex-col items-center px-6 text-center">
          <div className="reveal mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-[image:var(--grad)] text-white shadow-[0_8px_30px_rgba(108,92,231,.45)]">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M16.051 12.616a1 1 0 0 1 1.909.024l.737 1.452a1 1 0 0 0 .737.535l1.634.256a1 1 0 0 1 .588 1.806l-1.172 1.168a1 1 0 0 0-.282.866l.259 1.613a1 1 0 0 1-1.541 1.134l-1.465-.75a1 1 0 0 0-.912 0l-1.465.75a1 1 0 0 1-1.539-1.133l.258-1.613a1 1 0 0 0-.282-.866l-1.156-1.153a1 1 0 0 1 .572-1.822l1.633-.256a1 1 0 0 0 .737-.535z" />
              <path d="M8 15H7a4 4 0 0 0-4 4v2" />
              <circle cx="10" cy="7" r="4" />
            </svg>
          </div>

          <p className="reveal uppercase tracking-[.3em] text-xs text-nova-b mb-3">Ponentes 2027</p>
          <h2 className="reveal relative mb-4 font-display font-bold text-4xl sm:text-5xl tracking-tight text-white">
            Voces que inspiran
            <svg className="pointer-events-none absolute -top-3 -right-8 -z-10 w-24 text-nova-a/25" fill="none" height="86" viewBox="0 0 108 86" width="108" aria-hidden="true">
              <path d="M38.8484 16.236L15 43.5793L78.2688 15L18.1218 71L93 34.1172L70.2047 65.2739"
                stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="24" />
            </svg>
          </h2>
          <p className="reveal max-w-2xl text-mut">
            Líderes en inteligencia artificial, nube y ciberseguridad compartiendo lo que viene. Usa las flechas para explorar.
          </p>
        </div>

        {/* Carrusel de tarjetas retrato con flechas laterales */}
        <div className="relative w-full overflow-hidden">
          <div className="pointer-events-none absolute top-0 left-0 z-10 h-full w-20 sm:w-32 bg-gradient-to-r from-bg to-transparent" />
          <div className="pointer-events-none absolute top-0 right-0 z-10 h-full w-20 sm:w-32 bg-gradient-to-l from-bg to-transparent" />

          <button
            type="button"
            aria-label="Ponente anterior"
            onClick={() => nudge(-1)}
            onMouseEnter={() => { ctrl.current.hoverArrow = true }}
            onMouseLeave={() => { ctrl.current.hoverArrow = false; setHold(0) }}
            onPointerDown={() => setHold(-1)}
            onPointerUp={() => setHold(0)}
            onPointerCancel={() => setHold(0)}
            className="glass absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 h-11 w-11 rounded-full grid place-items-center text-white/80 hover:text-white hover:border-nova-b/60 hover:shadow-[0_0_24px_rgba(0,212,255,.35)] cursor-pointer transition"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          </button>

          <button
            type="button"
            aria-label="Siguiente ponente"
            onClick={() => nudge(1)}
            onMouseEnter={() => { ctrl.current.hoverArrow = true }}
            onMouseLeave={() => { ctrl.current.hoverArrow = false; setHold(0) }}
            onPointerDown={() => setHold(1)}
            onPointerUp={() => setHold(0)}
            onPointerCancel={() => setHold(0)}
            className="glass absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 h-11 w-11 rounded-full grid place-items-center text-white/80 hover:text-white hover:border-nova-b/60 hover:shadow-[0_0_24px_rgba(0,212,255,.35)] cursor-pointer transition"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
          </button>

          <div
            ref={trackRef}
            className="sp-marquee py-2"
            onMouseEnter={() => { ctrl.current.hoverCard = true }}
            onMouseLeave={() => { ctrl.current.hoverCard = false }}
          >
            {row.map((member, idx) => (
              <article
                key={`${member.name}-${idx}`}
                className="group flex w-64 shrink-0 flex-col text-left"
              >
                <div className="relative h-[23rem] w-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] transition-all duration-300 group-hover:border-nova-b/50 group-hover:shadow-[0_20px_50px_rgba(0,212,255,.15)]">
                  <img
                    src={member.image}
                    alt={member.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-top grayscale transition-all duration-500 group-hover:grayscale-0 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-bg/80 backdrop-blur-md border-t border-white/10 p-3.5 transition-colors duration-300 group-hover:bg-bg/90">
                    <h3 className="font-display font-semibold text-white leading-tight">{member.name}</h3>
                    <p className="text-nova-b text-xs mt-0.5">{member.role}</p>
                    <p className="text-mut text-xs italic mt-1.5 line-clamp-1">“{member.talk}”</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Cita destacada inferior */}
        <div className="reveal mx-auto mt-16 max-w-3xl px-6 text-center">
          <p className="mb-7 font-display text-lg md:text-xl leading-relaxed text-white/90">
            “NOVA Tech Summit es el espacio donde la estrategia técnica se encuentra con decisiones reales. Cada sesión está diseñada para salir con ideas aplicables desde el día siguiente.”
          </p>
          <div className="flex flex-col items-center gap-3">
            <div className="h-14 w-14 overflow-hidden rounded-full ring-2 ring-nova-b/50">
              <img src={featured.image} alt={featured.name} loading="lazy" className="h-full w-full object-cover object-top" />
            </div>
            <div>
              <p className="font-display font-semibold text-white">{featured.name}</p>
              <p className="text-mut text-sm">{featured.role} · Keynote inaugural (demo)</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- Patrocinadores ---------- */
function Sponsors() {
  const shifted = [...sponsors.slice(6), ...sponsors.slice(0, 6)]

  const renderGroup = (items, tone, hidden = false) => (
    <div className="marquee-group" aria-hidden={hidden || undefined}>
      {items.map((name, i) => (
        <span key={`${name}-${i}`} className="inline-flex items-center">
          <span
            className={cx(
              'font-display font-bold uppercase tracking-[0.2em] text-base sm:text-xl md:text-2xl whitespace-nowrap transition-colors duration-300 px-5 sm:px-7',
              tone === 'front'
                ? 'text-white/95 hover:text-nova-b'
                : 'text-white/70 hover:text-white'
            )}
          >
            {name}
          </span>
          <span
            aria-hidden="true"
            className={cx(
              'text-xs sm:text-sm select-none',
              tone === 'front' ? 'text-nova-b/85' : 'text-nova-c/75'
            )}
          >
            ✦
          </span>
        </span>
      ))}
    </div>
  )

  return (
    <section id="patrocinadores" className="relative z-20 pt-0 pb-6 sm:pb-10 -mt-4 sm:-mt-8 overflow-x-clip" aria-label="Patrocinadores">
      <div className="sponsor-ribbons">
        {/* Resplandor suave detrás del cruce, sin recorte vertical */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-64 w-[min(820px,95vw)] rounded-full blur-3xl opacity-55"
          style={{ background: 'radial-gradient(ellipse at center, rgba(108,92,231,.26), rgba(0,212,255,.1) 45%, transparent 72%)' }}
        />

        {/* Listón trasero (inclinado hacia abajo-derecha, flujo inverso) */}
        <div className="sponsor-ribbon sponsor-ribbon-back" aria-hidden="true">
          <div className="marquee-reverse">
            {renderGroup(shifted, 'back', true)}
            {renderGroup(shifted, 'back', true)}
          </div>
        </div>

        {/* Listón frontal (inclinado hacia arriba-derecha, flujo principal) */}
        <div className="sponsor-ribbon sponsor-ribbon-front">
          <div className="marquee">
            {renderGroup(sponsors, 'front', false)}
            {renderGroup(sponsors, 'front', true)}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- Sede (mapa se carga al acercarse) ---------- */
function Sede() {
  const [load, setLoad] = useState(false)
  const box = useRef(null)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setLoad(true); io.disconnect() } }, { rootMargin: '300px' })
    io.observe(box.current); return () => io.disconnect()
  }, [])
  return (
    <section id="sede" className="relative z-10 py-28 px-[5vw]">
      <div className="max-w-[1150px] mx-auto">
        <Eyebrow>Lugar sede</Eyebrow><H2>Centro de Convenciones NOVA</H2>
        <p className="reveal text-mut mb-10">Paseo de la Reforma 222, Juárez, Ciudad de México. (Dirección de ejemplo.)</p>
        <div ref={box} className="reveal glass rounded-3xl overflow-hidden grid md:grid-cols-[2fr_1fr]">
          <div className="min-h-[380px] bg-black/30">
            {load && <iframe title="Mapa de la sede" className="map-frame w-full h-full min-h-[380px] border-0"
              src="https://www.openstreetmap.org/export/embed.html?bbox=-99.1720%2C19.4230%2C-99.1580%2C19.4310&layer=mapnik&marker=19.4270%2C-99.1650" />}
          </div>
          <div className="p-8 grid gap-4 content-center">
            <h4 className="font-display font-semibold text-lg">Cómo llegar</h4>
            <ul className="text-mut text-[.92rem] grid gap-2.5"><li>🚇 Metro Hidalgo / Balderas, 8 min caminando</li><li>🚗 Estacionamiento para 600 autos</li><li>✈️ 25 min desde el aeropuerto AICM</li></ul>
            <a className="btn text-center text-sm !py-2 !px-5" target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/?mlat=19.4270&mlon=-99.1650#map=16/19.4270/-99.1650">Abrir mapa grande</a>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- App ---------- */
export default function App() {
  const [opened, setOpened] = useState(reduceMotion())
  useGlobalFx()
  useReveal()
  const links = [['evento', 'Evento'], ['ponentes', 'Ponentes'], ['agenda', 'Itinerario'], ['hoteles', 'Hoteles'], ['sede', 'Sede']]
  return (
    <div className={opened ? '' : 'hold'}>
      <Intro onOpen={() => setOpened(true)} />
      <div id="progress" className="fixed top-0 left-0 h-[3px] w-full origin-left scale-x-0 z-[100] bg-[image:var(--grad)]" />
      <Particles />
      <div id="glow" className="fixed top-0 left-0 w-[500px] h-[500px] rounded-full pointer-events-none z-0" style={{ background: 'radial-gradient(circle,rgba(108,92,231,.18),transparent 60%)', willChange: 'transform' }} />
      <header id="nav" className="fixed top-0 inset-x-0 z-50 flex justify-between items-center px-[5vw] py-4 transition-all border-b border-transparent">
        <a href="#inicio" className="font-display font-bold tracking-[.12em]">NOVA<span className="text-nova-b">.</span>SUMMIT</a>
        <nav className="flex gap-6 items-center text-sm text-mut">
          {links.map(([id, l]) => <a key={id} href={`#${id}`} className="hidden md:inline hover:text-white transition">{l}</a>)}
          <a href="#registro" className="btn !py-2 !px-5 !text-sm">Registrarme</a>
        </nav>
      </header>
      <main>
        <Hero /><Manifesto /><Evento /><Sponsors /><Speakers /><Agenda /><Hoteles /><Registro /><Sede /><Gracias />
      </main>
      <footer className="relative z-10 text-center p-8 text-mut text-xs border-t border-white/10 space-y-2">
        <p>© 2027 NOVA Tech Summit · Sitio de demostración con información de prueba.</p>
        <p>
          Elaborado por{' '}
          <a
            href="https://celebremos.cloud"
            target="_blank"
            rel="noopener noreferrer"
            className="text-nova-b hover:text-white transition underline underline-offset-4 decoration-nova-b/40 hover:decoration-white/60"
          >
            celebremos.cloud
          </a>
        </p>
      </footer>
    </div>
  )
}
