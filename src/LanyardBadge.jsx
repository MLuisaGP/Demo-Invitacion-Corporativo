import { useEffect, useRef, useState } from 'react'

/**
 * LanyardBadge — Carnet interactivo colgando de un lanyard con física Verlet 2D
 * y rotación 3D en CSS. Adaptado para NOVA TECH SUMMIT 2027.
 *
 * - Dos tiras bajan desde la parte superior hasta una hebilla metálica,
 *   seguidas de una cinta corta y una argolla que sostiene el carnet.
 * - Permite arrastrar el carnet por sus bordes/encabezado sin interferir con
 *   inputs, selects o botones dentro del formulario.
 * - Soporta volteo controlado (`flipped`) para girar automáticamente al QR
 *   cuando se confirma el registro.
 */

// #region physics
function integrate(pts, dt, gravity, damping) {
  for (const p of pts) {
    if (!p.w) continue
    const vx = (p.x - p.px) * damping
    const vy = (p.y - p.py) * damping
    p.px = p.x
    p.py = p.y
    p.x += vx
    p.y += vy + gravity * dt * dt
  }
}

function solve(pts, links, iterations) {
  for (let k = 0; k < iterations; k++) {
    for (const [i, j, rest] of links) {
      const a = pts[i]
      const b = pts[j]
      const ws = a.w + b.w
      if (!ws) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const d = Math.hypot(dx, dy) || 1e-6
      const f = (d - rest) / (d * ws)
      a.x += dx * f * a.w
      a.y += dy * f * a.w
      b.x -= dx * f * b.w
      b.y -= dy * f * b.w
    }
  }
}

function spinStep(s, target, dt, drive) {
  s.v += (-(s.a - target) * 18 - s.v * 3.4 + drive) * dt
  s.a += s.v * dt
}

function swingAngle(top, bottom) {
  return Math.atan2(bottom.x - top.x, bottom.y - top.y)
}
// #endregion

const DISPLAY_FONT = '"Space Grotesk", "Inter", system-ui, sans-serif'
const MONO_FONT = '"Space Grotesk", ui-monospace, SFMono-Regular, monospace'

/** Emblema orbital tech para el estampado de la cinta NOVA */
function drawNovaEmblem(ctx, cx, cy, r) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.lineWidth = Math.max(0.9, r * 0.055)
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2)
  ctx.stroke()

  ctx.beginPath()
  ctx.ellipse(0, 0, r, r * 0.38, Math.PI / 5, 0, Math.PI * 2)
  ctx.stroke()

  ctx.beginPath()
  ctx.ellipse(0, 0, r, r * 0.38, -Math.PI / 5, 0, Math.PI * 2)
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/**
 * Genera la textura de la cinta impresa en un canvas fuera de pantalla.
 */
function makeStrap(length, width, dpr, opts) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(width * dpr))
  c.height = Math.max(1, Math.round(length * dpr))
  const ctx = c.getContext('2d')
  // espacio de la cinta: x corre a lo largo, y a lo ancho
  ctx.setTransform(0, dpr, -dpr, 0, c.width, 0)

  // Fondo base oscuro con degradado sutil NOVA
  const bg = ctx.createLinearGradient(0, 0, length, width)
  bg.addColorStop(0, opts.color)
  bg.addColorStop(0.5, '#131636')
  bg.addColorStop(1, opts.color)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, length, width)

  if (!opts.plain) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, length, width)
    ctx.clip()
    ctx.textBaseline = 'middle'

    const titleFont = `700 ${Math.round(width * 0.42)}px ${DISPLAY_FONT}`
    const labelFont = `600 ${Math.round(width * 0.3)}px ${MONO_FONT}`

    ctx.font = titleFont
    const titleW = ctx.measureText(opts.text).width
    ctx.font = labelFont
    const labelW = ctx.measureText(opts.label).width
    const gap = width * 0.85

    let x = width * 0.5
    let alt = false
    while (x < length) {
      ctx.strokeStyle = alt ? '#ff3ea5' : opts.ink
      ctx.fillStyle = alt ? '#ff3ea5' : opts.ink
      ctx.globalAlpha = 0.72
      drawNovaEmblem(ctx, x + width * 0.55, width * 0.5, width * 0.34)
      x += width * 1.45

      ctx.globalAlpha = 0.95
      ctx.fillStyle = '#e8eaf6'
      ctx.font = titleFont
      ctx.fillText(opts.text, x, width * 0.52)
      x += titleW + gap

      if (opts.label) {
        ctx.fillStyle = opts.ink
        ctx.globalAlpha = 0.9
        ctx.font = labelFont
        ctx.fillText(`✦  ${opts.label}  ✦`, x, width * 0.52)
        x += labelW + ctx.measureText('✦    ✦').width + gap
      }
      alt = !alt
    }
    ctx.restore()
  }

  // Bordes tejidos con brillo cian/violeta
  const edgeGrad = ctx.createLinearGradient(0, 0, length, 0)
  edgeGrad.addColorStop(0, 'rgba(0, 212, 255, 0.55)')
  edgeGrad.addColorStop(0.5, 'rgba(108, 92, 231, 0.65)')
  edgeGrad.addColorStop(1, 'rgba(255, 62, 165, 0.55)')
  ctx.strokeStyle = edgeGrad
  ctx.globalAlpha = 0.75
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(0, 1.5)
  ctx.lineTo(length, 1.5)
  ctx.moveTo(0, width - 1.5)
  ctx.lineTo(length, width - 1.5)
  ctx.stroke()

  return c
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const h = (e) => setReduced(e.matches)
    mq.addEventListener('change', h)
    return () => mq.removeEventListener('change', h)
  }, [])
  return reduced
}

const INTERACTIVE_SELECTOR = 'input, select, textarea, button, label, a, [data-no-drag]'

export default function LanyardBadge({
  front,
  back,
  flipped = false,
  canFlipOnTap = false,
  onFlipChange,
  strapText = 'NOVA TECH SUMMIT',
  strapLabel = 'CDMX 2027',
  strapColor = '#0a0d22',
  inkColor = '#00d4ff',
  cardWidth = 420,
  cardHeight = 596,
  height = '820px',
  className = '',
}) {
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const cardRef = useRef(null)
  const innerRef = useRef(null)
  const reduced = usePrefersReducedMotion()

  const flippedRef = useRef(flipped)
  const canFlipRef = useRef(canFlipOnTap)
  const onFlipChangeRef = useRef(onFlipChange)
  const spinTargetRef = useRef(flipped ? Math.PI : 0)
  const spinKickRef = useRef(0)

  canFlipRef.current = canFlipOnTap
  onFlipChangeRef.current = onFlipChange

  // Sincroniza cambios externos de `flipped` con un impulso suave de giro
  useEffect(() => {
    const prev = flippedRef.current
    flippedRef.current = flipped
    spinTargetRef.current = flipped ? Math.PI : 0
    if (prev !== flipped) {
      spinKickRef.current = flipped ? 8.5 : -8.5
    }
  }, [flipped])

  // Responsivo: ajusta el ancho del carnet al contenedor si la pantalla es pequeña
  const [dims, setDims] = useState({ cw: cardWidth, ch: cardHeight })
  useEffect(() => {
    const update = () => {
      const rootW = rootRef.current?.clientWidth || window.innerWidth
      const maxW = Math.max(296, Math.min(cardWidth, rootW - 24))
      const ch = maxW < 360 ? cardHeight + 36 : cardHeight
      setDims((prev) => (prev.cw === maxW && prev.ch === ch ? prev : { cw: maxW, ch }))
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [cardWidth, cardHeight])

  const { cw, ch } = dims
  const ringR = Math.max(8, Math.round(cw * 0.026))
  const clipH = Math.round(Math.min(34, cw * 0.08))

  const look = useRef({ strapText, strapLabel, strapColor, inkColor })
  look.current = { strapText, strapLabel, strapColor, inkColor }
  const lookKey = [strapText, strapLabel, strapColor, inkColor].join('|')

  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    const card = cardRef.current
    const inner = innerRef.current
    const ctx = canvas?.getContext('2d')
    if (!root || !canvas || !card || !inner || !ctx) return

    const sw = Math.max(20, Math.min(30, Math.round(cw * 0.068)))
    const lowLen = sw * 1.9
    const arm = ringR * 2 + clipH + ch * 0.52
    const N = 14

    let pts = []
    let links = []
    let left = []
    let right = []
    let low = []
    let iB = 0
    let iT = 0
    let iC = 0
    let strandRest = 1
    let dpr = 1
    let W = 1
    let H = 1
    let strapTex = null
    let plainTex = null

    const spin = { a: spinTargetRef.current, v: 0 }

    const add = (x, y, w) => {
      pts.push({ x, y, px: x, py: y, w })
      return pts.length - 1
    }
    const strand = (from, to, n, slack) => {
      const a = pts[from]
      const b = pts[to]
      const rest = (Math.hypot(b.x - a.x, b.y - a.y) * slack) / n
      const ids = [from]
      for (let i = 1; i < n; i++) {
        ids.push(add(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, 1))
      }
      ids.push(to)
      for (let i = 0; i < n; i++) links.push([ids[i], ids[i + 1], rest])
      return { ids, rest }
    }

    const STEP = 1 / 120
    const GRAVITY = 2400
    const ITER = 18

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = Math.max(1, root.clientWidth)
      H = Math.max(1, root.clientHeight)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)

      pts = []
      links = []
      const cx = W / 2
      const spread = Math.min(W * 0.2, cw * 0.42)
      const top = -sw * 2
      const bY = Math.max(72, Math.min(H * 0.2, H - (lowLen + ringR * 2 + clipH + ch) - 24))

      const aL = add(cx - spread, top, 0)
      iB = add(cx, bY, 1.4)
      const l = strand(aL, iB, N, 1.02)
      const aR = add(cx + spread, top, 0)
      const r = strand(aR, iB, N, 1.02)
      iT = add(cx, bY + lowLen, 0.8)
      const lo = strand(iB, iT, 3, 1)
      iC = add(cx, bY + lowLen + arm, 0.22)
      links.push([iT, iC, arm])
      left = l.ids
      right = r.ids
      low = lo.ids
      strandRest = l.rest

      const c = look.current
      const opts = { color: c.strapColor, ink: c.inkColor, text: c.strapText, label: c.strapLabel }
      strapTex = makeStrap(strandRest * N + 6, sw, dpr, opts)
      plainTex = makeStrap(lowLen + 6, sw * 0.78, dpr, { ...opts, plain: true })

      // Estabilizar postura inicial
      for (let i = 0; i < 400; i++) {
        integrate(pts, STEP, GRAVITY, 0.98)
        solve(pts, links, ITER)
      }
      if (!reduced) {
        pts[iC].x += cw * 0.14
        pts[iC].px = pts[iC].x - 1.1
        spin.v = 1.6
      }
    }

    const ribbon = (ids, tex, rest, light) => {
      const Wt = tex.width
      for (let i = 0; i < ids.length - 1; i++) {
        const a = pts[ids[i]]
        const b = pts[ids[i + 1]]
        const dx = (b.x - a.x) * dpr
        const dy = (b.y - a.y) * dpr
        const len = Math.hypot(dx, dy) || 1e-6
        const tx = dx / len
        const ty = dy / len
        const nx = ty
        const ny = -tx
        const v0 = i * rest * dpr
        const dv = rest * dpr
        const k = len / dv
        ctx.setTransform(
          nx,
          ny,
          tx * k,
          ty * k,
          a.x * dpr - (nx * Wt) / 2 - tx * k * v0,
          a.y * dpr - (ny * Wt) / 2 - ty * k * v0
        )
        const src = Math.min(dv + 1.5, tex.height - v0)
        if (src > 0) ctx.drawImage(tex, 0, v0, Wt, src, 0, v0, Wt, src)
        const shade = 0.24 * (1 - Math.max(0, nx * light))
        ctx.fillStyle = `rgba(0,0,0,${shade.toFixed(3)})`
        ctx.fillRect(0, v0, Wt, dv + 1)
      }
    }

    const metal = (x0, y0, x1, y1) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1)
      g.addColorStop(0, '#eef4ff')
      g.addColorStop(0.42, '#8b95b5')
      g.addColorStop(0.56, '#56607d')
      g.addColorStop(1, '#dce7ff')
      return g
    }

    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (!strapTex || !plainTex) return
      ctx.imageSmoothingEnabled = true
      ribbon(left, strapTex, strandRest, -1)
      ribbon(right, strapTex, strandRest, 1)
      ribbon(low, plainTex, lowLen / 3, 0)

      // Hebilla metálica
      const B = pts[iB]
      const T = pts[iT]
      const ang = Math.atan2(T.x - B.x, T.y - B.y)
      const u = sw / 20
      ctx.setTransform(dpr, 0, 0, dpr, B.x * dpr, B.y * dpr)
      ctx.rotate(-ang)
      ctx.shadowColor = 'rgba(0, 212, 255, 0.22)'
      ctx.shadowBlur = 10 * dpr
      ctx.shadowOffsetY = 2 * dpr
      ctx.fillStyle = metal(-16 * u, 0, 16 * u, 0)
      ctx.beginPath()
      ctx.roundRect(-15 * u, -14 * u, 30 * u, 17 * u, 3 * u)
      ctx.fill()
      ctx.beginPath()
      ctx.roundRect(-11 * u, 1 * u, 22 * u, 15 * u, [2 * u, 2 * u, 6 * u, 6 * u])
      ctx.fill()
      ctx.shadowColor = 'transparent'
      ctx.fillStyle = 'rgba(10, 14, 34, 0.72)'
      ctx.fillRect(-10 * u, -9 * u, 20 * u, 2.2 * u)
      ctx.fillRect(-5 * u, 6 * u, 10 * u, 3 * u)
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.65)'
      ctx.lineWidth = 0.9 * u
      ctx.beginPath()
      ctx.moveTo(-13 * u, -12.5 * u)
      ctx.lineTo(13 * u, -12.5 * u)
      ctx.stroke()

      // Argolla metálica
      ctx.setTransform(dpr, 0, 0, dpr, T.x * dpr, (T.y + ringR * 0.8) * dpr)
      ctx.lineWidth = Math.max(2.6, ringR * 0.36)
      ctx.strokeStyle = metal(-ringR, -ringR, ringR, ringR)
      ctx.beginPath()
      ctx.arc(0, 0, ringR, 0, Math.PI * 2)
      ctx.stroke()
    }

    const place = () => {
      const T = pts[iT]
      const C = pts[iC]
      const swing = swingAngle(T, C)
      card.style.transform = `translate3d(${(T.x - cw / 2).toFixed(2)}px,${(T.y + ringR).toFixed(2)}px,0) rotate(${(-swing).toFixed(4)}rad)`
      inner.style.transform = `perspective(1300px) rotateY(${spin.a.toFixed(4)}rad)`
      const edge = 1 - Math.abs(Math.cos(spin.a))
      inner.style.setProperty('--lyd-dim', (edge * 0.42).toFixed(3))
      inner.style.setProperty('--lyd-shine', `${(50 + Math.sin(spin.a) * 65 + swing * 80).toFixed(1)}%`)
    }

    // ---- Interacción (arrastre suave sin bloquear controles del formulario) ----
    let drag = null
    let hoveringInteractive = false
    const local = (e) => {
      const r = root.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }

    const onPointerOver = (e) => {
      hoveringInteractive = Boolean(e.target && e.target.closest && e.target.closest(INTERACTIVE_SELECTOR))
    }
    const onPointerLeaveCard = () => {
      hoveringInteractive = false
    }

    const onDown = (e) => {
      if (e.button > 0) return
      if (e.target && e.target.closest && e.target.closest(INTERACTIVE_SELECTOR)) return
      const [x, y] = local(e)
      const T = pts[iT]
      drag = { id: e.pointerId, ox: T.x - x, oy: T.y - y, tx: T.x, ty: T.y, sx: x, sy: y, moved: false }
      pts[iT].w = 0
      card.setPointerCapture(e.pointerId)
      card.style.cursor = 'grabbing'
    }

    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      const [x, y] = local(e)
      drag.tx = x + drag.ox
      drag.ty = y + drag.oy
      if (Math.hypot(x - drag.sx, y - drag.sy) > 6) drag.moved = true
    }

    const onUp = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      if (!drag.moved && canFlipRef.current && onFlipChangeRef.current) {
        onFlipChangeRef.current(!flippedRef.current)
      }
      drag = null
      pts[iT].w = 0.8
      card.style.cursor = 'grab'
    }

    card.addEventListener('pointerover', onPointerOver)
    card.addEventListener('pointerleave', onPointerLeaveCard)
    card.addEventListener('pointerdown', onDown)
    card.addEventListener('pointermove', onMove)
    card.addEventListener('pointerup', onUp)
    card.addEventListener('pointercancel', onUp)

    // ---- Loop de física con pausa automática cuando sale de pantalla ----
    let raf = 0
    let acc = 0
    let last = performance.now()
    let t = 0
    let visible = true

    const tick = (now) => {
      raf = 0
      if (!visible) return
      acc += Math.min(0.05, (now - last) / 1000)
      last = now

      if (spinKickRef.current !== 0) {
        if (reduced) {
          spin.a = spinTargetRef.current
          spin.v = 0
        } else {
          spin.v += spinKickRef.current
          // Pequeño impulso lateral en el carnet al voltear
          if (pts[iC]) pts[iC].x += Math.sign(spinKickRef.current) * 6
        }
        spinKickRef.current = 0
      }

      const isInteracting =
        hoveringInteractive ||
        (document.activeElement &&
          card.contains(document.activeElement) &&
          ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(document.activeElement.tagName))

      let steps = 0
      while (acc >= STEP && steps < 8) {
        acc -= STEP
        steps++
        t += STEP
        if (drag) {
          const T = pts[iT]
          T.px = T.x
          T.py = T.y
          T.x += (drag.tx - T.x) * 0.35
          T.y += (drag.ty - T.y) * 0.35
        }
        const C = pts[iC]
        if (!reduced && !drag && !isInteracting) {
          // Brisa sutil para que el carnet se sienta vivo
          C.x += (16 * Math.sin(t * 0.7) + 8 * Math.sin(t * 1.7)) * STEP * STEP
        }
        integrate(pts, STEP, GRAVITY, isInteracting ? 0.94 : 0.992)
        solve(pts, links, ITER)
        const vx = (C.x - C.px) / STEP
        if (reduced) {
          spin.a = spinTargetRef.current
          spin.v = 0
        } else {
          const swayDrive = isInteracting ? 0 : 0.35 * Math.sin(t * 0.5)
          spinStep(spin, spinTargetRef.current, STEP, vx * 0.025 + swayDrive)
        }
      }
      draw()
      place()
      raf = requestAnimationFrame(tick)
    }

    build()
    draw()
    place()

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible && !raf) {
          last = performance.now()
          raf = requestAnimationFrame(tick)
        }
      },
      { rootMargin: '200px 0px' }
    )
    io.observe(root)

    const ro = new ResizeObserver(() => {
      if (Math.abs(root.clientWidth - W) < 1 && Math.abs(root.clientHeight - H) < 1) return
      build()
      draw()
      place()
    })
    ro.observe(root)

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      card.removeEventListener('pointerover', onPointerOver)
      card.removeEventListener('pointerleave', onPointerLeaveCard)
      card.removeEventListener('pointerdown', onDown)
      card.removeEventListener('pointermove', onMove)
      card.removeEventListener('pointerup', onUp)
      card.removeEventListener('pointercancel', onUp)
    }
  }, [reduced, cw, ch, ringR, clipH, lookKey])

  const faceBase = {
    position: 'absolute',
    inset: 0,
    borderRadius: 24,
    overflow: 'hidden',
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
    boxShadow: '0 24px 60px -12px rgba(0,0,0,0.72), 0 0 0 1px rgba(255,255,255,0.12)',
  }

  const shade = (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 20,
        background:
          'linear-gradient(105deg, transparent 36%, rgba(0,212,255,0.12) 50%, transparent 64%) var(--lyd-shine, 50%) 0 / 260% 100% no-repeat, rgba(0,0,0,var(--lyd-dim, 0))',
      }}
    />
  )

  const slot = (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        top: 12,
        left: '50%',
        width: 58,
        height: 10,
        transform: 'translateX(-50%)',
        borderRadius: 999,
        background: 'rgba(2, 3, 10, 0.85)',
        border: '1px solid rgba(255,255,255,0.14)',
        boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.75)',
        pointerEvents: 'none',
        zIndex: 15,
      }}
    />
  )

  return (
    <div
      ref={rootRef}
      className={`relative w-full overflow-hidden ${className}`}
      style={{ height }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          maxWidth: 'none',
          display: 'block',
          pointerEvents: 'none',
        }}
      />

      <div
        ref={cardRef}
        className="absolute left-0 top-0 select-none"
        style={{
          width: cw,
          height: ch + ringR + clipH,
          transformOrigin: '50% 0',
          cursor: 'grab',
          touchAction: 'pan-y',
          willChange: 'transform',
        }}
      >
        {/* Pinza metálica del carnet */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '50%',
            top: 0,
            width: 24,
            height: clipH + 14,
            transform: 'translateX(-50%)',
            borderRadius: 6,
            background: 'linear-gradient(90deg, #e8f0ff, #7c87a8 48%, #545d78 55%, #dce7ff)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.65)',
            pointerEvents: 'none',
            zIndex: 30,
          }}
        />

        {/* Cuerpo del carnet 3D */}
        <div
          ref={innerRef}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: ringR + clipH * 0.62,
            height: ch,
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Cara frontal */}
          <div
            aria-hidden={flipped}
            style={{
              ...faceBase,
              zIndex: flipped ? 1 : 2,
              transform: 'rotateY(0deg) translateZ(1px)',
              pointerEvents: flipped ? 'none' : 'auto',
            }}
          >
            {front}
            {slot}
            {shade}
          </div>

          {/* Cara trasera */}
          <div
            aria-hidden={!flipped}
            style={{
              ...faceBase,
              zIndex: flipped ? 2 : 1,
              transform: 'rotateY(180deg) translateZ(1px)',
              pointerEvents: flipped ? 'auto' : 'none',
            }}
          >
            {back}
            {slot}
            {shade}
          </div>
        </div>
      </div>
    </div>
  )
}
