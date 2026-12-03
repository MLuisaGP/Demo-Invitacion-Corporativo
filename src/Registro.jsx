import { useMemo, useState } from 'react'
import LanyardBadge from './LanyardBadge'
import { reduceMotion } from './hooks'

const cx = (...a) => a.filter(Boolean).join(' ')

const TICKETS = [
  { value: 'General – Gratis (demo)', label: 'General', sub: 'Gratis', short: 'GENERAL', accent: '#00d4ff' },
  { value: 'VIP – Acceso a networking', label: 'VIP', sub: 'Networking', short: 'VIP PASS', accent: '#ff3ea5' },
  { value: 'Virtual – Transmisión en vivo', label: 'Virtual', sub: 'En vivo', short: 'VIRTUAL', accent: '#6c5ce7' },
]

const TRACKS = [
  { value: 'Inteligencia Artificial', label: 'IA' },
  { value: 'Nube e Infraestructura', label: 'Nube' },
  { value: 'Ciberseguridad', label: 'Seguridad' },
]

const INITIAL_FORM = {
  nombre: '',
  correo: '',
  empresa: '',
  cargo: '',
  boleto: 'General – Gratis (demo)',
  interes: 'Inteligencia Artificial',
  acepto: false,
}

function confetti() {
  if (reduceMotion()) return
  const c = document.createElement('canvas')
  Object.assign(c.style, { position: 'fixed', inset: 0, zIndex: 200, pointerEvents: 'none' })
  c.width = innerWidth
  c.height = innerHeight
  document.body.appendChild(c)
  const g = c.getContext('2d')
  const cols = ['#00d4ff', '#6c5ce7', '#ff3ea5', '#ffd166']
  const ps = Array.from({ length: 140 }, () => ({
    x: c.width / 2,
    y: c.height / 2,
    vx: (Math.random() - 0.5) * 18,
    vy: Math.random() * -16 - 4,
    s: Math.random() * 8 + 4,
    col: cols[(Math.random() * 4) | 0],
    rot: Math.random() * 6,
  }))
  let f = 0
  ;(function a() {
    g.clearRect(0, 0, c.width, c.height)
    ps.forEach((p) => {
      p.vy += 0.35
      p.x += p.vx
      p.y += p.vy
      p.rot += 0.15
      g.save()
      g.translate(p.x, p.y)
      g.rotate(p.rot)
      g.fillStyle = p.col
      g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6)
      g.restore()
    })
    if (++f < 160) requestAnimationFrame(a)
    else c.remove()
  })()
}

function makeFolio(seed) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const code = (h >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6)
  return `NOVA-27-${code}`
}

/** Calcula los módulos activos de la matriz QR determinista (25x25) */
function buildQrCells(value) {
  const size = 25
  const grid = Array.from({ length: size }, () => Array(size).fill(false))
  const reserved = Array.from({ length: size }, () => Array(size).fill(false))

  const placeFinder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r
        const cc = c0 + c
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue
        reserved[rr][cc] = true
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6
        const onBorder = r === 0 || r === 6 || c === 0 || c === 6
        const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4
        grid[rr][cc] = inOuter && (onBorder || inCenter)
      }
    }
  }

  placeFinder(0, 0)
  placeFinder(0, size - 7)
  placeFinder(size - 7, 0)

  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const rr = size - 7 + r
      const cc = size - 7 + c
      reserved[rr][cc] = true
      const border = Math.abs(r) === 2 || Math.abs(c) === 2
      grid[rr][cc] = border || (r === 0 && c === 0)
    }
  }

  for (let i = 8; i < size - 8; i++) {
    reserved[6][i] = true
    reserved[i][6] = true
    grid[6][i] = i % 2 === 0
    grid[i][6] = i % 2 === 0
  }

  for (let r = 10; r <= 14; r++) {
    for (let c = 10; c <= 14; c++) {
      reserved[r][c] = true
      grid[r][c] = false
    }
  }

  let s = 0x811c9dc5
  for (let i = 0; i < value.length; i++) {
    s ^= value.charCodeAt(i)
    s = Math.imul(s, 0x01000193)
  }
  const nextBit = () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return (s >>> 0) % 100 < 52
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!reserved[r][c]) grid[r][c] = nextBit()
    }
  }

  const rects = []
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c]) rects.push([c, r])
    }
  }
  return rects
}

/** Genera y descarga el pase digital en formato PNG */
function downloadPassPng(done, ticket) {
  const W = 720
  const H = 1040
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Fondo degradado NOVA
  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#0d122d')
  bg.addColorStop(0.55, '#060918')
  bg.addColorStop(1, '#0c0d24')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // Resplandor superior
  const glow = ctx.createRadialGradient(W / 2, 120, 20, W / 2, 120, 420)
  glow.addColorStop(0, `${ticket.accent}44`)
  glow.addColorStop(1, 'transparent')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // Franja superior
  const bar = ctx.createLinearGradient(0, 0, W, 0)
  bar.addColorStop(0, '#00d4ff')
  bar.addColorStop(0.5, '#6c5ce7')
  bar.addColorStop(1, '#ff3ea5')
  ctx.fillStyle = bar
  ctx.fillRect(0, 0, W, 10)

  // Título
  ctx.fillStyle = '#00d4ff'
  ctx.font = '600 18px monospace'
  ctx.fillText('PASE DE ACCESO OFICIAL', 56, 86)

  ctx.fillStyle = '#ffffff'
  ctx.font = '700 42px "Space Grotesk", sans-serif'
  ctx.fillText('NOVA.SUMMIT 2027', 56, 138)

  // Etiqueta del boleto
  ctx.fillStyle = ticket.accent
  ctx.font = '700 20px monospace'
  ctx.textAlign = 'right'
  ctx.fillText(ticket.short, W - 56, 134)
  ctx.textAlign = 'left'

  // Tarjeta blanca del QR
  const qrBox = 380
  const qrX = (W - qrBox) / 2
  const qrY = 195
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.roundRect(qrX, qrY, qrBox, qrBox, 28)
  ctx.fill()

  const cells = buildQrCells(`${done.folio}|${done.correo}|${done.boleto}`)
  const pad = 28
  const cell = (qrBox - pad * 2) / 25
  ctx.fillStyle = '#070a1c'
  for (const [x, y] of cells) {
    ctx.fillRect(qrX + pad + x * cell, qrY + pad + y * cell, cell * 0.96, cell * 0.96)
  }
  ctx.fillRect(qrX + pad + 10.2 * cell, qrY + pad + 10.2 * cell, 4.6 * cell, 4.6 * cell)
  ctx.fillStyle = ticket.accent
  ctx.beginPath()
  ctx.arc(qrX + pad + 12.5 * cell, qrY + pad + 12.5 * cell, 1.3 * cell, 0, Math.PI * 2)
  ctx.fill()

  // Folio
  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffffff'
  ctx.font = '700 28px monospace'
  ctx.fillText(done.folio, W / 2, qrY + qrBox + 58)

  // Tarjeta de datos del asistente
  ctx.textAlign = 'left'
  ctx.fillStyle = 'rgba(255,255,255,0.06)'
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(56, 685, W - 112, 235, 24)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.font = '700 34px "Space Grotesk", sans-serif'
  ctx.fillText(done.nombre.slice(0, 28), 88, 750)

  ctx.fillStyle = '#00d4ff'
  ctx.font = '500 22px Inter, sans-serif'
  ctx.fillText(`${done.cargo} · ${done.empresa}`.slice(0, 44), 88, 792)

  ctx.fillStyle = '#9aa0c3'
  ctx.font = '600 16px monospace'
  ctx.fillText('TRACK', 88, 850)
  ctx.fillText('FECHA Y SEDE', 390, 850)

  ctx.fillStyle = '#e8eaf6'
  ctx.font = '600 21px Inter, sans-serif'
  ctx.fillText(done.interes, 88, 884)
  ctx.fillText('12–13 Mar 2027 · CDMX', 390, 884)

  ctx.textAlign = 'center'
  ctx.fillStyle = '#9aa0c3'
  ctx.font = '500 17px Inter, sans-serif'
  ctx.fillText('Presenta este código QR en acreditación · Paseo de la Reforma 222, CDMX', W / 2, 982)

  const link = document.createElement('a')
  link.download = `pase-${done.folio}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}

function EventQrCode({ value, accent = '#00d4ff', locked = false }) {
  const cells = useMemo(() => buildQrCells(value), [value])

  return (
    <div
      className={cx(
        'relative p-3 rounded-2xl bg-white shadow-[0_12px_36px_rgba(0,0,0,0.45)] transition-all duration-300',
        locked && 'opacity-30 blur-[2px] scale-95'
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-1.5 -left-1.5 w-4 h-4 border-t-2 border-l-2 rounded-tl-md"
        style={{ borderColor: accent }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-1.5 -right-1.5 w-4 h-4 border-t-2 border-r-2 rounded-tr-md"
        style={{ borderColor: accent }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1.5 -left-1.5 w-4 h-4 border-b-2 border-l-2 rounded-bl-md"
        style={{ borderColor: accent }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1.5 -right-1.5 w-4 h-4 border-b-2 border-r-2 rounded-br-md"
        style={{ borderColor: accent }}
      />

      <svg
        viewBox="0 0 25 25"
        className="w-[146px] h-[146px] sm:w-[156px] sm:h-[156px] block"
        role="img"
        aria-label={locked ? 'Vista previa de código QR bloqueado' : `Código QR del pase ${value}`}
      >
        <rect width="25" height="25" fill="#ffffff" />
        {cells.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="0.96" height="0.96" rx="0.18" fill="#070a1c" />
        ))}
        <rect x="10.2" y="10.2" width="4.6" height="4.6" rx="1.1" fill="#070a1c" />
        <circle cx="12.5" cy="12.5" r="1.25" fill={accent} />
      </svg>
    </div>
  )
}

export default function Registro() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [done, setDone] = useState(null)
  const [flipped, setFlipped] = useState(false)
  const [copied, setCopied] = useState(false)
  const [downloaded, setDownloaded] = useState(false)

  const activeTicket =
    TICKETS.find((t) => t.value === (flipped && done ? done.boleto : form.boleto)) || TICKETS[0]

  const updateField = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }))
    if (errors[k]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[k]
        return next
      })
    }
  }

  const submit = (e) => {
    e.preventDefault()
    const err = {}
    ;['nombre', 'correo', 'empresa', 'cargo', 'boleto'].forEach((k) => {
      if (!String(form[k] || '').trim()) err[k] = 'Requerido'
    })
    if (!form.acepto) err.acepto = 'Debes aceptar el aviso'
    if (!err.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo.trim())) {
      err.correo = 'Correo no válido'
    }
    setErrors(err)
    if (Object.keys(err).length) return

    const folio = makeFolio(`${form.nombre}|${form.correo}|${form.boleto}|2027`)
    setDone({ ...form, folio })
    setFlipped(true)
    confetti()
  }

  const handleCopyFolio = async () => {
    if (!done?.folio) return
    try {
      await navigator.clipboard.writeText(done.folio)
    } catch {
      // Fallback silencioso si el navegador restringe clipboard
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownloadPass = () => {
    if (!done) return
    downloadPassPng(done, activeTicket)
    setDownloaded(true)
    setTimeout(() => setDownloaded(false), 2200)
  }

  const handleReset = () => {
    setForm(INITIAL_FORM)
    setErrors({})
    setDone(null)
    setCopied(false)
    setDownloaded(false)
    setFlipped(false)
  }

  const inputCls = (k) =>
    cx(
      'w-full rounded-xl border bg-[#050714]/80 px-3 py-2 text-[13px] text-white placeholder:text-mut/50 transition focus:outline-none focus:border-nova-b focus:ring-2 focus:ring-nova-b/20 select-text',
      errors[k] ? 'border-[#ff5d73]' : 'border-white/12 hover:border-white/25'
    )

  /* ---------- CARA FRONTAL: FORMULARIO DE REGISTRO ---------- */
  const frontFace = (
    <div
      className="relative h-full w-full flex flex-col justify-between p-5 pt-9 text-left"
      style={{
        background:
          'radial-gradient(120% 70% at 10% 0%, rgba(0,212,255,0.16), transparent 52%), radial-gradient(90% 60% at 95% 100%, rgba(255,62,165,0.14), transparent 55%), linear-gradient(170deg, #0d122b 0%, #070a1b 60%, #0b0d24 100%)',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[3px]"
        style={{ background: 'var(--grad)' }}
      />

      {/* Encabezado del carnet */}
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-white/10">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-nova-b">
            Acreditación oficial
          </p>
          <h3 className="font-display font-bold text-lg tracking-tight text-white leading-tight">
            NOVA<span className="text-nova-b">.</span>SUMMIT 2027
          </h3>
        </div>
        <span
          className="rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider font-semibold transition-colors"
          style={{
            borderColor: `${activeTicket.accent}66`,
            color: activeTicket.accent,
            background: `${activeTicket.accent}18`,
          }}
        >
          {activeTicket.short}
        </span>
      </div>

      {/* Formulario dentro del carnet */}
      <form
        onSubmit={submit}
        noValidate
        data-no-drag="true"
        className="flex-1 flex flex-col justify-between gap-2 pt-2.5"
      >
        <div className="grid gap-2">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="reg-nombre" className="text-[11px] font-medium text-mut">
                Nombre completo
              </label>
              {errors.nombre && <span className="text-[10px] text-[#ff5d73]">{errors.nombre}</span>}
            </div>
            <input
              id="reg-nombre"
              type="text"
              autoComplete="name"
              placeholder="Ej. Valeria Montes"
              value={form.nombre}
              onChange={(e) => updateField('nombre', e.target.value)}
              className={inputCls('nombre')}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="reg-correo" className="text-[11px] font-medium text-mut">
                Correo corporativo
              </label>
              {errors.correo && <span className="text-[10px] text-[#ff5d73]">{errors.correo}</span>}
            </div>
            <input
              id="reg-correo"
              type="email"
              autoComplete="email"
              placeholder="nombre@empresa.com"
              value={form.correo}
              onChange={(e) => updateField('correo', e.target.value)}
              className={inputCls('correo')}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="reg-empresa" className="text-[11px] font-medium text-mut">
                  Empresa
                </label>
                {errors.empresa && <span className="text-[10px] text-[#ff5d73]">{errors.empresa}</span>}
              </div>
              <input
                id="reg-empresa"
                type="text"
                autoComplete="organization"
                placeholder="Tu organización"
                value={form.empresa}
                onChange={(e) => updateField('empresa', e.target.value)}
                className={inputCls('empresa')}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="reg-cargo" className="text-[11px] font-medium text-mut">
                  Cargo
                </label>
                {errors.cargo && <span className="text-[10px] text-[#ff5d73]">{errors.cargo}</span>}
              </div>
              <input
                id="reg-cargo"
                type="text"
                autoComplete="organization-title"
                placeholder="Ej. CTO / Lead"
                value={form.cargo}
                onChange={(e) => updateField('cargo', e.target.value)}
                className={inputCls('cargo')}
              />
            </div>
          </div>

          {/* Selector de tipo de boleto con botones interactivos */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-medium text-mut">Tipo de boleto</span>
              {errors.boleto && <span className="text-[10px] text-[#ff5d73]">{errors.boleto}</span>}
            </div>
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Tipo de boleto">
              {TICKETS.map((t) => {
                const selected = form.boleto === t.value
                return (
                  <button
                    key={t.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => updateField('boleto', t.value)}
                    className="carnet-chip"
                    style={
                      selected
                        ? {
                            borderColor: `${t.accent}bb`,
                            background: `${t.accent}20`,
                            color: '#ffffff',
                            boxShadow: `0 0 18px ${t.accent}28`,
                          }
                        : undefined
                    }
                  >
                    <span className="text-[12px] font-display font-semibold leading-tight">
                      {t.label}
                    </span>
                    <span
                      className="text-[10px] leading-tight"
                      style={{ color: selected ? t.accent : 'rgba(154,160,195,0.75)' }}
                    >
                      {t.sub}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Selector de interés principal con botones interactivos */}
          <div>
            <span className="block text-[11px] font-medium text-mut mb-1">Interés principal</span>
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Interés principal">
              {TRACKS.map((tr) => {
                const selected = form.interes === tr.value
                return (
                  <button
                    key={tr.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => updateField('interes', tr.value)}
                    className="carnet-chip py-1.5"
                    style={
                      selected
                        ? {
                            borderColor: 'rgba(0, 212, 255, 0.75)',
                            background: 'rgba(0, 212, 255, 0.14)',
                            color: '#ffffff',
                          }
                        : undefined
                    }
                  >
                    <span className="text-[11px] font-medium">{tr.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Privacidad y botón principal */}
        <div className="grid gap-2 pt-1">
          <label className="flex items-start gap-2 text-[11px] text-mut cursor-pointer leading-snug">
            <input
              type="checkbox"
              checked={form.acepto}
              onChange={(e) => updateField('acepto', e.target.checked)}
              className="mt-0.5 accent-[#00d4ff] h-3.5 w-3.5 rounded cursor-pointer"
            />
            <span>
              Acepto el aviso de privacidad (demo).
              {errors.acepto && (
                <span className="block text-[#ff5d73] text-[10px]">{errors.acepto}</span>
              )}
            </span>
          </label>

          <button type="submit" className="carnet-btn-primary w-full">
            <span>{done ? 'Actualizar pase QR' : 'Confirmar registro'}</span>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </button>

          <p className="text-center font-mono text-[10px] uppercase tracking-[0.2em] text-mut/70">
            12 – 13 MAR 2027 · CIUDAD DE MÉXICO
          </p>
        </div>
      </form>
    </div>
  )

  /* ---------- CARA TRASERA: PASE DIGITAL CON QR ---------- */
  const passAccent = activeTicket.accent
  const backFace = (
    <div
      className="relative h-full w-full flex flex-col justify-between p-5 pt-9 text-center"
      style={{
        background: `radial-gradient(120% 65% at 50% 0%, ${passAccent}2b, transparent 58%), radial-gradient(90% 55% at 50% 100%, rgba(108,92,231,0.22), transparent 60%), linear-gradient(175deg, #0c112b 0%, #060918 58%, #0c0d24 100%)`,
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[3px]"
        style={{ background: 'var(--grad)' }}
      />

      {/* Encabezado del pase */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div className="text-left">
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-nova-b">
            Pase de acceso
          </p>
          <p className="font-display font-bold text-base text-white leading-tight">
            NOVA<span className="text-nova-b">.</span>SUMMIT 2027
          </p>
        </div>
        {done ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Confirmado
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-mut">
            Pendiente
          </span>
        )}
      </div>

      {done ? (
        <>
          {/* Centro: QR del evento + botón para copiar folio */}
          <div className="flex flex-col items-center justify-center gap-2.5 py-1" role="status">
            <EventQrCode value={`${done.folio}|${done.correo}|${done.boleto}`} accent={passAccent} />

            <button
              type="button"
              onClick={handleCopyFolio}
              data-no-drag="true"
              title="Copiar folio de registro"
              className="group inline-flex items-center gap-2 rounded-full border border-white/14 bg-white/[0.05] hover:border-nova-b/60 hover:bg-nova-b/10 px-3.5 py-1.5 transition cursor-pointer"
            >
              <span className="font-mono text-[11px] tracking-[0.16em] text-white font-semibold">
                {copied ? '✓ Folio copiado' : done.folio}
              </span>
              <span className="text-white/25">·</span>
              <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: passAccent }}>
                {activeTicket.short}
              </span>
              {!copied && (
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-mut group-hover:text-nova-b transition"
                  aria-hidden="true"
                >
                  <rect width="14" height="14" x="8" y="8" rx="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </svg>
              )}
            </button>
          </div>

          {/* Datos del asistente */}
          <div className="rounded-2xl border border-white/10 bg-black/35 p-3.5 text-left">
            <p className="font-display font-bold text-lg text-white leading-tight truncate">
              {done.nombre}
            </p>
            <p className="text-xs text-nova-b truncate mt-0.5">
              {done.cargo} · {done.empresa}
            </p>

            <div className="mt-2.5 pt-2.5 border-t border-white/10 grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <span className="block font-mono text-[9px] uppercase tracking-wider text-mut/75">
                  Track
                </span>
                <span className="text-white/90 truncate block">{done.interes}</span>
              </div>
              <div>
                <span className="block font-mono text-[9px] uppercase tracking-wider text-mut/75">
                  Fecha y sede
                </span>
                <span className="text-white/90 block">12–13 Mar · CDMX</span>
              </div>
            </div>
          </div>

          {/* Acciones del reverso */}
          <div className="pt-1.5 grid gap-2" data-no-drag="true">
            <button
              type="button"
              onClick={handleDownloadPass}
              className="carnet-btn-primary w-full py-2 text-xs"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" x2="12" y1="15" y2="3" />
              </svg>
              <span>{downloaded ? '¡Pase descargado!' : 'Descargar pase PNG'}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFlipped(false)}
                className="carnet-btn-secondary w-full py-1.5"
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                </svg>
                <span>Editar datos</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="carnet-btn-ghost w-full py-1.5"
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                <span>Nuevo registro</span>
              </button>
            </div>
          </div>
        </>
      ) : (
        /* Vista previa bloqueada si voltea antes de registrarse */
        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-3">
          <div className="relative flex items-center justify-center">
            <EventQrCode value="NOVA-27-LOCKED-PREVIEW" accent={passAccent} locked />
            <div className="absolute inset-0 grid place-items-center">
              <div className="h-12 w-12 rounded-2xl border border-nova-b/50 bg-[#070a1c]/90 grid place-items-center text-nova-b shadow-[0_0_28px_rgba(0,212,255,0.35)]">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-display font-bold text-lg text-white">
              Tu pase QR se activará aquí
            </h4>
            <p className="text-xs text-mut leading-relaxed max-w-[280px] mx-auto">
              Completa el formulario en el frente del carnet para generar tu folio y código QR de acceso al evento.
            </p>
          </div>

          <button
            type="button"
            data-no-drag="true"
            onClick={() => setFlipped(false)}
            className="carnet-btn-primary w-full max-w-[260px]"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m12 19-7-7 7-7" />
              <path d="M19 12H5" />
            </svg>
            <span>Ir al formulario</span>
          </button>
        </div>
      )}
    </div>
  )

  return (
    <section id="registro" className="relative z-10 py-24 sm:py-28 px-0 sm:px-[5vw] overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-[min(680px,92vw)] h-[520px] rounded-full blur-[110px] opacity-35"
        style={{
          background:
            'radial-gradient(circle at 35% 35%, rgba(0,212,255,0.45), transparent 55%), radial-gradient(circle at 68% 65%, rgba(108,92,231,0.5), transparent 60%)',
        }}
      />

      <div className="relative z-10 max-w-[920px] mx-auto text-center">
        <div className="px-[5vw] sm:px-0">
          <p className="reveal uppercase tracking-[.3em] text-xs text-nova-b mb-3">
            Registro · Pase oficial
          </p>
          <h2 className="reveal font-display font-bold leading-[1.08] text-[clamp(2rem,4.5vw,3.4rem)] mb-4">
            Asegura tu lugar
          </h2>
          <p className="reveal text-mut max-w-[600px] mx-auto mb-6">
            Completa tu acreditación directamente en el carnet del evento. Al confirmar, se volteará
            automáticamente con tu código QR de acceso.
          </p>

          {/* Barra de estado y botón de volteo del carnet */}
          <div className="reveal inline-flex flex-wrap items-center justify-center gap-2.5 mb-2">
            <span className="glass rounded-full px-4 py-2 text-xs text-mut inline-flex items-center gap-2">
              <span
                className={cx(
                  'h-2 w-2 rounded-full',
                  done ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-nova-b shadow-[0_0_10px_#00d4ff]'
                )}
              />
              {done
                ? `Registro confirmado · ${done.folio}`
                : 'Arrastra el borde del carnet para balancearlo'}
            </span>

            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              aria-pressed={flipped}
              className="carnet-btn-secondary"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="transition-transform duration-300"
                style={{ transform: flipped ? 'scaleX(-1)' : 'none' }}
              >
                <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
                <path d="M21 3v5h-5" />
                <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
                <path d="M3 21v-5h5" />
              </svg>
              <span>{flipped ? 'Ver formulario' : done ? 'Ver pase QR' : 'Ver reverso'}</span>
            </button>
          </div>
        </div>

        {/* Escena del carnet colgante */}
        <div className="reveal -mt-2">
          <LanyardBadge
            front={frontFace}
            back={backFace}
            flipped={flipped}
            canFlipOnTap={Boolean(done)}
            onFlipChange={setFlipped}
            strapText="NOVA TECH SUMMIT"
            strapLabel="CDMX 2027"
            strapColor="#0a0d22"
            inkColor="#00d4ff"
            cardWidth={430}
            cardHeight={610}
            height="820px"
          />
        </div>
      </div>
    </section>
  )
}
