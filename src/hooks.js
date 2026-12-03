import { useEffect, useRef, useState } from 'react'

export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Añade la clase "in" a los elementos .reveal al entrar en pantalla */
export function useReveal(dep) {
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
      }),
      { threshold: 0.15 }
    )
    document.querySelectorAll('.reveal:not(.in)').forEach((el, i) => {
      el.style.transitionDelay = `${(i % 4) * 90}ms`
      io.observe(el)
    })
    return () => io.disconnect()
  }, [dep])
}

/** Progreso 0..1 de una sección alta con contenido sticky. Un solo rAF, sin re-render. */
export function useScene(onProgress) {
  const ref = useRef(null)
  const cb = useRef(onProgress)
  cb.current = onProgress
  useEffect(() => {
    const el = ref.current
    let raf = 0, visible = false
    const calc = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const total = r.height - innerHeight
      const p = Math.min(1, Math.max(0, -r.top / total))
      el.style.setProperty('--p', p.toFixed(4))
      cb.current && cb.current(p, el)
    }
    const req = () => { if (visible && !raf) raf = requestAnimationFrame(calc) }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; req() }, { rootMargin: '10% 0px' })
    io.observe(el)
    addEventListener('scroll', req, { passive: true })
    addEventListener('resize', req)
    calc()
    return () => { io.disconnect(); removeEventListener('scroll', req); removeEventListener('resize', req); cancelAnimationFrame(raf) }
  }, [])
  return ref
}

export function useCountdown(date) {
  const get = () => {
    const d = Math.max(0, date - new Date())
    return [Math.floor(d / 864e5), Math.floor(d / 36e5) % 24, Math.floor(d / 6e4) % 60, Math.floor(d / 1e3) % 60]
  }
  const [v, setV] = useState(get)
  useEffect(() => { const t = setInterval(() => setV(get()), 1000); return () => clearInterval(t) }, [])
  return v
}
