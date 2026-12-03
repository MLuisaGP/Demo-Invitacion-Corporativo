import { useEffect, useRef } from 'react'
import { reduceMotion } from './hooks'

/** Fondo de partículas ligero: pausa fuera de pestaña, limita cantidad y usa distancia al cuadrado */
export default function Particles() {
  const ref = useRef(null)
  useEffect(() => {
    if (reduceMotion()) return
    const cv = ref.current, cx = cv.getContext('2d')
    let W, H, pts = [], raf = 0, running = true
    const mouse = { x: -999, y: -999 }
    const dpr = Math.min(devicePixelRatio || 1, 1.5)
    const resize = () => {
      W = innerWidth; H = innerHeight
      cv.width = W * dpr; cv.height = H * dpr
      cx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.min(70, Math.floor((W * H) / 20000))
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, r: Math.random() * 1.5 + .5,
      }))
    }
    const move = (e) => { mouse.x = e.clientX; mouse.y = e.clientY }
    const loop = () => {
      if (!running) return
      cx.clearRect(0, 0, W, H)
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]
        p.x += p.vx; p.y += p.vy
        if (p.x < 0 || p.x > W) p.vx *= -1
        if (p.y < 0 || p.y > H) p.vy *= -1
        const dx = p.x - mouse.x, dy = p.y - mouse.y
        if (dx * dx + dy * dy < 19600) { p.x += dx * .01; p.y += dy * .01 }
        cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fillStyle = 'rgba(0,212,255,.7)'; cx.fill()
        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j], ex = p.x - q.x, ey = p.y - q.y, d2 = ex * ex + ey * ey
          if (d2 < 12100) {
            cx.strokeStyle = `rgba(108,92,231,${.25 * (1 - Math.sqrt(d2) / 110)})`
            cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(q.x, q.y); cx.stroke()
          }
        }
      }
      raf = requestAnimationFrame(loop)
    }
    const vis = () => { running = !document.hidden; if (running) { cancelAnimationFrame(raf); loop() } }
    resize(); loop()
    addEventListener('resize', resize); addEventListener('mousemove', move); document.addEventListener('visibilitychange', vis)
    return () => { running = false; cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('mousemove', move); document.removeEventListener('visibilitychange', vis) }
  }, [])
  return <canvas ref={ref} className="fixed inset-0 w-full h-full z-0 pointer-events-none" aria-hidden="true" />
}
