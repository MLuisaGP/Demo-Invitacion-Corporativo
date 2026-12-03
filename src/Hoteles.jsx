import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { hotels } from './data'

const cx = (...a) => a.filter(Boolean).join(' ')

function DemoReservationNotice({ hotel, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 5000)
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      removeEventListener('keydown', onKey)
    }
  }, [hotel, onClose])

  return createPortal(
    <div
      className="sp-backdrop fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="alertdialog"
      aria-modal="true"
      aria-label="Reservación hecha demo"
      onClick={onClose}
    >
      <div
        className="sp-sheet relative w-full max-w-md rounded-3xl border border-nova-b/45 bg-[#090c1d]/98 p-6 sm:p-7 text-center shadow-[0_30px_90px_rgba(0,0,0,.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar aviso"
          className="absolute top-4 right-4 h-8 w-8 rounded-full border border-white/15 bg-white/[0.04] text-mut hover:text-white hover:border-white/30 grid place-items-center cursor-pointer transition"
        >
          ✕
        </button>

        <div className="pop w-14 h-14 mx-auto mb-4 rounded-full grid place-items-center text-2xl bg-[image:var(--grad)] text-white shadow-[0_0_28px_rgba(0,212,255,.45)]">
          ✓
        </div>

        <span className="inline-block font-mono text-[10px] uppercase tracking-[.24em] text-nova-b mb-1">
          Enlace oficial · Modo demo
        </span>
        <h3 className="font-display font-bold text-2xl text-white mb-2">
          Reservación hecha (demo)
        </h3>
        <p className="text-sm text-white/90 font-medium mb-2">{hotel.name}</p>
        <p className="text-xs sm:text-sm text-mut leading-relaxed mb-5">
          En la versión final, este botón abrirá el enlace oficial de reservaciones del hotel con el código <strong className="font-mono text-nova-b">NOVA27</strong> aplicado.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="btn !py-2.5 !px-7 text-sm"
        >
          Entendido
        </button>
      </div>
    </div>,
    document.body
  )
}

function HotelCard({ hotel, isFlipped, onToggleFlip, onReserveDemo }) {
  const [photoIdx, setPhotoIdx] = useState(0)
  const [mapLoaded, setMapLoaded] = useState(false)

  useEffect(() => {
    if (isFlipped && !mapLoaded) setMapLoaded(true)
  }, [isFlipped, mapLoaded])

  const currentPhoto = hotel.gallery[photoIdx] || hotel.gallery[0]
  const mapEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${hotel.coords.bbox}&layer=mapnik&marker=${hotel.coords.lat}%2C${hotel.coords.lon}`
  const mapLinkUrl = `https://www.openstreetmap.org/?mlat=${hotel.coords.lat}&mlon=${hotel.coords.lon}#map=16/${hotel.coords.lat}/${hotel.coords.lon}`

  return (
    <div className="reveal h-full">
      <div className={cx('hotel-flip h-full', isFlipped && 'flipped')}>
        <div className="hotel-flip-inner">
        {/* CARA FRONTAL */}
        <article
          className="hotel-face hotel-face-front h-full group flex flex-col justify-between"
          aria-hidden={isFlipped}
        >
          <div>
            {/* Imagen previa con selector rápido de fotos */}
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-black/40">
              <img
                src={currentPhoto.src}
                alt={`${hotel.name} — ${currentPhoto.caption}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070917] via-[#070917]/20 to-black/30" />

              {/* Etiqueta superior y calificación */}
              <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
                <span
                  className="rounded-full border px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md"
                  style={{ borderColor: `${hotel.accent}66`, background: 'rgba(5, 6, 15, 0.72)' }}
                >
                  {hotel.badge}
                </span>
                <span className="rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-[11px] text-white/90 backdrop-blur-md">
                  ★ {hotel.rating}
                </span>
              </div>

              {/* Flechas sutiles para recorrer las fotos en la propia tarjeta */}
              <button
                type="button"
                onClick={() => setPhotoIdx((i) => (i - 1 + hotel.gallery.length) % hotel.gallery.length)}
                aria-label={`Foto anterior de ${hotel.name}`}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full border border-white/15 bg-black/55 text-white/80 hover:text-white hover:border-nova-b/60 backdrop-blur-md grid place-items-center cursor-pointer transition opacity-80 sm:opacity-0 sm:group-hover:opacity-100"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
              </button>
              <button
                type="button"
                onClick={() => setPhotoIdx((i) => (i + 1) % hotel.gallery.length)}
                aria-label={`Siguiente foto de ${hotel.name}`}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full border border-white/15 bg-black/55 text-white/80 hover:text-white hover:border-nova-b/60 backdrop-blur-md grid place-items-center cursor-pointer transition opacity-80 sm:opacity-0 sm:group-hover:opacity-100"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
              </button>

              {/* Pie de imagen: distancia + puntos de galería */}
              <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2 text-[11px]">
                <span className="rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-white/90 backdrop-blur-md">
                  📍 {hotel.distance}
                </span>
                <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-2.5 py-1.5 backdrop-blur-md">
                  {hotel.gallery.map((photo, idx) => (
                    <button
                      key={photo.src}
                      type="button"
                      onClick={() => setPhotoIdx(idx)}
                      aria-label={`Ver foto ${idx + 1} de ${hotel.name}`}
                      className={cx(
                        'h-1.5 rounded-full transition-all cursor-pointer',
                        idx === photoIdx ? 'w-4 bg-nova-b' : 'w-1.5 bg-white/40 hover:bg-white/75'
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Cuerpo de la tarjeta */}
            <div className="p-6 pb-4">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[#ffd166] tracking-[.2em] text-xs">{hotel.stars}</span>
                <span className="font-mono text-[10px] tracking-[.18em] text-mut">{hotel.code}</span>
              </div>

              <h3 className="font-display font-bold text-xl text-white">
                {hotel.name}
              </h3>
              <p className="text-xs text-nova-b/85 mb-3">{hotel.zone}</p>
              <p className="text-mut text-sm leading-relaxed mb-4">{hotel.short}</p>

              {/* Amenidades clave */}
              <div className="flex flex-wrap gap-1.5">
                {hotel.highlights.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/85"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Precio y botones */}
          <div className="px-6 pb-6 pt-4 mt-2 border-t border-white/10 space-y-4">
            <div>
              <span className="block text-[11px] text-mut line-through">{hotel.originalPrice} MXN</span>
              <div className="font-display font-bold text-xl text-white leading-none mt-0.5">
                Desde {hotel.price} <small className="text-xs text-mut font-normal">MXN / noche</small>
              </div>
            </div>

            <div className="grid grid-cols-[1fr_auto] gap-2.5">
              <a
                href="#hoteles"
                onClick={(e) => {
                  e.preventDefault()
                  onReserveDemo(hotel)
                }}
                className="btn !py-2.5 !px-4 text-xs sm:text-sm text-center w-full inline-flex items-center justify-center gap-1.5"
              >
                <span>Hacer reservación</span>
                <span aria-hidden="true">↗</span>
              </a>
              <button
                type="button"
                onClick={onToggleFlip}
                aria-label={`Ver mapa y ubicación de ${hotel.name}`}
                className="btn ghost !py-2.5 !px-3.5 text-xs text-white/90 hover:text-white inline-flex items-center gap-1"
              >
                <span>Ver mapa</span>
              </button>
            </div>
          </div>
        </article>

        {/* CARA TRASERA: UBICACIÓN Y MAPA */}
        <article
          className="hotel-face hotel-face-back p-5 flex flex-col justify-between bg-[#090c1d] border-nova-b/35"
          aria-hidden={!isFlipped}
        >
          <div className="flex flex-col flex-1 min-h-0">
            {/* Encabezado trasero */}
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[.2em] text-nova-b">
                  Ubicación · {hotel.code}
                </span>
                <h3 className="font-display font-bold text-lg text-white leading-tight mt-0.5">
                  {hotel.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={onToggleFlip}
                className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs text-white/90 hover:border-nova-b/60 hover:text-white cursor-pointer transition shrink-0"
              >
                ← Volver
              </button>
            </div>

            {/* Mapa interactivo */}
            <div className="relative flex-1 min-h-[200px] overflow-hidden rounded-2xl border border-white/12 bg-black/40 mb-3.5">
              {mapLoaded && (
                <iframe
                  title={`Mapa de ubicación de ${hotel.name}`}
                  className="map-frame w-full h-full min-h-[200px] border-0"
                  loading="lazy"
                  src={mapEmbedUrl}
                />
              )}
            </div>

            {/* Dirección y distancia */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs space-y-1.5 mb-4">
              <p className="text-white/90 font-medium leading-snug">📍 {hotel.address}</p>
              <p className="text-mut leading-snug">🚶 {hotel.distanceDetail}</p>
              <p className="text-mut leading-snug">🕒 Check-in {hotel.checkIn} · Check-out {hotel.checkOut}</p>
            </div>
          </div>

          {/* Botones traseros */}
          <div className="grid grid-cols-[1fr_auto] gap-2.5 pt-3 border-t border-white/10">
            <a
              href="#hoteles"
              onClick={(e) => {
                e.preventDefault()
                onReserveDemo(hotel)
              }}
              className="btn !py-2.5 !px-4 text-xs sm:text-sm text-center w-full inline-flex items-center justify-center gap-1.5"
            >
              <span>Hacer reservación</span>
              <span aria-hidden="true">↗</span>
            </a>
            <a
              href={mapLinkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn ghost !py-2.5 !px-3.5 text-xs text-white/90 hover:text-white inline-flex items-center"
            >
              Abrir ↗
            </a>
          </div>
        </article>
        </div>
      </div>
    </div>
  )
}

export default function Hoteles() {
  const [flippedIds, setFlippedIds] = useState({})
  const [demoNoticeHotel, setDemoNoticeHotel] = useState(null)
  const [copied, setCopied] = useState(false)
  const [carousel, setCarousel] = useState({ active: 0, prev: null, dir: 1, step: 0 })
  const touchStartRef = useRef(null)

  const totalHotels = hotels.length

  const toggleFlip = (id) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const navigateCarousel = (nextIdx, dir) => {
    const normalized = ((nextIdx % totalHotels) + totalHotels) % totalHotels
    if (normalized === carousel.active) return
    const currentId = hotels[carousel.active].id
    setFlippedIds((prev) => (prev[currentId] ? { ...prev, [currentId]: false } : prev))
    setCarousel((c) => ({
      active: normalized,
      prev: c.active,
      dir,
      step: c.step + 1,
    }))
  }

  const handlePrevHotel = () => navigateCarousel(carousel.active - 1, -1)
  const handleNextHotel = () => navigateCarousel(carousel.active + 1, 1)

  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    }
  }

  const handleTouchEnd = (e) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y
    touchStartRef.current = null
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) handleNextHotel()
      else handlePrevHotel()
    }
  }

  const copyCode = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText('NOVA27').catch(() => {})
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const parity = carousel.step % 2 === 0 ? 'a' : 'b'
  const dirKey = carousel.dir === 1 ? 'next' : 'prev'

  return (
    <section id="hoteles" className="relative z-10 py-28 px-[5vw] overflow-x-clip">
      {/* Halos ambientales sutiles */}
      <div
        className="pointer-events-none absolute -top-10 left-[-8%] w-[380px] h-[380px] rounded-full -z-10 blur-[120px] opacity-20"
        style={{ background: 'radial-gradient(circle, #00d4ff, transparent 70%)' }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-0 right-[-8%] w-[400px] h-[400px] rounded-full -z-10 blur-[120px] opacity-20"
        style={{ background: 'radial-gradient(circle, #ff3ea5, transparent 70%)' }}
        aria-hidden="true"
      />

      <div className="max-w-[1180px] mx-auto">
        {/* Encabezado con código promocional interactivo */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div>
            <p className="reveal uppercase tracking-[.3em] text-xs text-nova-b mb-3">Hospedaje oficial</p>
            <h2 className="reveal font-display font-bold leading-[1.08] text-[clamp(2rem,4.5vw,3.4rem)] mb-3">
              Hoteles <span className="grad-text">sede</span>
            </h2>
            <p className="reveal text-mut max-w-[600px]">
              Tarifas preferenciales para asistentes. Pulsa <strong className="text-white">Ver mapa</strong> para voltear la tarjeta y ver la ubicación, o reserva directamente con el código <strong className="text-white">NOVA27</strong>.
            </p>
          </div>

          <div className="reveal glass inline-flex items-center gap-3 rounded-2xl px-4 py-3 self-start lg:self-auto">
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-[.2em] text-mut">Código preferencial</span>
              <strong className="font-mono text-base tracking-[.15em] text-white">NOVA27</strong>
            </div>
            <button
              type="button"
              onClick={copyCode}
              className="rounded-xl border border-nova-b/40 bg-nova-b/10 px-3.5 py-2 text-xs font-semibold text-nova-b hover:bg-nova-b/20 transition cursor-pointer"
            >
              {copied ? 'Copiado ✓' : 'Copiar'}
            </button>
          </div>
        </div>

        {/* Tarjetas volteables de hoteles (cuadrícula en escritorio, carrusel infinito en móvil y tableta vertical) */}
        <div className="hotels-carousel-shell" role="region" aria-roledescription="carrusel" aria-label="Hoteles sede">
          {/* Contador superior derecho en modo carrusel */}
          <div className="hotels-carousel-counter">
            <span className="font-mono text-xs tracking-[.18em] text-mut">
              <strong className="text-white">{String(carousel.active + 1).padStart(2, '0')}</strong> / {String(totalHotels).padStart(2, '0')}
            </span>
          </div>

          <div className="hotels-stage-wrap">
            <button
              type="button"
              onClick={handlePrevHotel}
              aria-label="Hotel anterior"
              className="hotels-side-arrow hotels-side-arrow-prev"
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>

            <div
              className="hotels-stage"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {hotels.map((hotel, idx) => {
                const isActive = idx === carousel.active
                const isExiting = carousel.step > 0 && idx === carousel.prev
                const state = isActive ? 'active' : isExiting ? 'exiting' : 'idle'
                const animClass =
                  carousel.step > 0
                    ? isActive
                      ? `hotel-in-${dirKey}-${parity}`
                      : isExiting
                        ? `hotel-out-${dirKey}-${parity}`
                        : ''
                    : ''

                return (
                  <div
                    key={hotel.id}
                    data-state={state}
                    className={cx('hotel-slot', animClass)}
                  >
                    <HotelCard
                      hotel={hotel}
                      isFlipped={!!flippedIds[hotel.id]}
                      onToggleFlip={() => toggleFlip(hotel.id)}
                      onReserveDemo={(h) => setDemoNoticeHotel(h)}
                    />
                  </div>
                )
              })}
            </div>

            <button
              type="button"
              onClick={handleNextHotel}
              aria-label="Siguiente hotel"
              className="hotels-side-arrow hotels-side-arrow-next"
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>

          {/* Indicadores inferiores del carrusel */}
          <div className="hotels-carousel-dots">
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 backdrop-blur-md">
              {hotels.map((hotel, idx) => {
                const active = idx === carousel.active
                return (
                  <button
                    key={hotel.id}
                    type="button"
                    onClick={() => navigateCarousel(idx, idx > carousel.active ? 1 : -1)}
                    aria-label={`Ver ${hotel.name}`}
                    aria-current={active ? 'true' : undefined}
                    className={cx(
                      'h-2 rounded-full transition-all duration-300 cursor-pointer',
                      active
                        ? 'w-7 bg-[image:var(--grad)] shadow-[0_0_12px_rgba(0,212,255,.55)]'
                        : 'w-2 bg-white/30 hover:bg-white/60'
                    )}
                  />
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Letrero desplegable de prueba para reservación en página oficial */}
      {demoNoticeHotel && (
        <DemoReservationNotice
          hotel={demoNoticeHotel}
          onClose={() => setDemoNoticeHotel(null)}
        />
      )}
    </section>
  )
}
