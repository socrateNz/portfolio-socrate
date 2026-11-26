"use client"

import { useEffect, useRef } from "react"
import type { ParticleMode } from "@/lib/festivals"

const FLAG_COLORS = ["0, 122, 94", "206, 17, 38", "252, 209, 22"]

type Particle = { x: number; y: number; r: number; vy: number; vx: number; life: number; maxLife: number; purple: boolean; color?: string }

/**
 * Particles rising from the bottom of the hero, denser near the centre so they
 * follow the purple glow. Pure canvas, paused when off-screen, disabled with
 * prefers-reduced-motion.
 */
export function HeroParticles({ mode = "default" }: { mode?: ParticleMode }) {
  const snow = mode === "snow"
  const stars = mode === "stars"
  const flag = mode === "flag"
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let width = 0
    let height = 0
    let raf = 0
    let visible = true
    const particles: Particle[] = []

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const count = () => Math.round(Math.min(snow ? 140 : stars ? 110 : 90, (width * height) / (snow ? 12000 : stars ? 14000 : 18000)))

    const spawn = (initial = false): Particle => {
      const maxLife = 400 + Math.random() * 500
      if (stars) {
        // Golden stars: scattered over the whole hero, drifting very slowly and twinkling
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.6 + Math.random() * 1.6,
          vy: 0.03 + Math.random() * 0.05,
          vx: (Math.random() - 0.5) * 0.05,
          life: initial ? Math.random() * maxLife : 0,
          maxLife: maxLife * 1.5,
          purple: false,
        }
      }
      if (snow) {
        // Snowflakes: spread across the whole width, fall from the top
        return {
          x: Math.random() * width,
          y: initial ? Math.random() * height : -10,
          r: 0.8 + Math.random() * 2.2,
          vy: -(0.3 + Math.random() * 0.7), // negative = falls (y -= vy)
          vx: (Math.random() - 0.5) * 0.3,
          life: initial ? Math.random() * maxLife : 0,
          maxLife: Infinity,
          purple: false,
        }
      }
      // Bias x toward the centre (average of two randoms -> triangular distribution)
      const x = ((Math.random() + Math.random()) / 2) * width
      return {
        x,
        y: initial ? Math.random() * height : height + 10,
        r: 0.6 + Math.random() * 1.8,
        vy: 0.25 + Math.random() * 0.6,
        vx: (Math.random() - 0.5) * 0.2,
        life: initial ? Math.random() * maxLife : 0,
        maxLife,
        purple: !flag && Math.random() < 0.6,
        // National Day: Cameroon flag colours (green, red, yellow)
        color: flag ? FLAG_COLORS[Math.floor(Math.random() * FLAG_COLORS.length)] : undefined,
      }
    }

    const tick = () => {
      ctx.clearRect(0, 0, width, height)
      while (particles.length < count()) particles.push(spawn(particles.length === 0 || particles.length < count() / 2))

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        p.life++
        p.y -= p.vy
        p.x += p.vx + (stars ? 0 : Math.sin((p.life + i * 40) / 60) * (snow ? 0.35 : 0.15))

        // Fade in, fade out with age, and fade as it climbs toward the top
        let alpha: number
        if (stars) {
          // Fade in/out over the star's life, with a twinkle on top
          const age = p.life / p.maxLife
          const lifeAlpha = Math.min(1, age / 0.15, (1 - age) / 0.15)
          const twinkle = 0.55 + 0.45 * Math.sin(p.life / 18 + i)
          alpha = Math.max(0, lifeAlpha * twinkle)
        } else if (snow) {
          // Fade in at the top, melt away just before the bottom edge
          const fadeIn = Math.min(1, (p.y + 10) / 60)
          const fadeOut = Math.min(1, (height - p.y) / 80)
          alpha = Math.max(0, Math.min(fadeIn, fadeOut)) * (0.45 + p.r / 6)
        } else {
          const age = p.life / p.maxLife
          const ageAlpha = age < 0.1 ? age / 0.1 : 1 - Math.max(0, (age - 0.6) / 0.4)
          const heightAlpha = Math.max(0, Math.min(1, p.y / height + 0.2))
          alpha = Math.max(0, ageAlpha * heightAlpha)
        }

        if (p.life >= p.maxLife || p.y < -10 || p.y > height + 10) {
          particles[i] = spawn()
          continue
        }

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        if (p.color) {
          ctx.fillStyle = `rgba(${p.color}, ${alpha})`
          ctx.shadowBlur = 8
          ctx.shadowColor = `rgba(${p.color}, 0.8)`
        } else if (stars) {
          ctx.fillStyle = `rgba(242, 193, 78, ${alpha})`
          ctx.shadowBlur = 10
          ctx.shadowColor = "rgba(242, 193, 78, 0.8)"
        } else {
          ctx.fillStyle = p.purple ? `rgba(160, 110, 230, ${alpha})` : `rgba(255, 255, 255, ${snow ? alpha : alpha * 0.7})`
          ctx.shadowBlur = p.purple ? 8 : 4
          ctx.shadowColor = p.purple ? "rgba(112, 58, 179, 0.9)" : "rgba(255, 255, 255, 0.6)"
        }
        ctx.fill()
      }
      if (particles.length > count()) particles.length = count()

      if (visible) raf = requestAnimationFrame(tick)
    }

    resize()
    raf = requestAnimationFrame(tick)

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    const io = new IntersectionObserver(([entry]) => {
      const wasVisible = visible
      visible = entry.isIntersecting
      if (visible && !wasVisible) raf = requestAnimationFrame(tick)
    })
    io.observe(canvas)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [snow, stars, flag])

  return <canvas ref={canvasRef} className="hero-particles" aria-hidden="true" />
}
