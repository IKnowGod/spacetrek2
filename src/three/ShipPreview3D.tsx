import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { FactionId, ShipClassId } from '../types/game'
import { buildStarship3D } from './shipModels3D'

interface ShipPreview3DProps {
  classId: ShipClassId
  faction?: FactionId
  className?: string
  showShield?: boolean
}

export function ShipPreview3D({
  classId,
  faction = 'federation',
  className = '',
  showShield = true,
}: ShipPreview3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const width = Math.max(120, container.clientWidth)
    const height = Math.max(100, container.clientHeight)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100)
    camera.position.set(0, 2.35, 5.2)
    camera.lookAt(0, 0, 0)

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height)
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    // Cinematic 3-point Starfleet drydock lighting
    const ambient = new THREE.AmbientLight(0x94a3b8, 0.9)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0xf8fafc, 2.1)
    keyLight.position.set(5, 8, 6)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.45)
    rimLight.position.set(-6, 3, -5)
    scene.add(rimLight)

    const warmUnder = new THREE.DirectionalLight(0xf59e0b, 0.55)
    warmUnder.position.set(2, -5, 2)
    scene.add(warmUnder)

    const ship = buildStarship3D(classId, faction)
    ship.shieldMesh.visible = showShield
    ship.shieldMat.opacity = 0.22
    ship.root.rotation.y = 0.6
    scene.add(ship.root)

    // Interactive pointer drag rotation
    let isDragging = false
    let prevX = 0
    let userYaw = 0.65

    const onDown = (e: PointerEvent) => {
      isDragging = true
      prevX = e.clientX
    }
    const onMove = (e: PointerEvent) => {
      if (!isDragging) return
      const dx = e.clientX - prevX
      prevX = e.clientX
      userYaw += dx * 0.012
    }
    const onUp = () => {
      isDragging = false
    }

    const dom = renderer.domElement
    dom.style.cursor = 'grab'
    dom.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)

    const onResize = () => {
      if (!container) return
      const w = Math.max(120, container.clientWidth)
      const h = Math.max(100, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', onResize)

    let animId = 0
    const start = performance.now()
    const animate = (now: number) => {
      const t = (now - start) * 0.001
      if (!isDragging) userYaw += 0.0075
      ship.root.rotation.y = userYaw
      ship.root.position.y = Math.sin(t * 2.1) * 0.12
      ship.root.rotation.z = Math.sin(t * 1.4) * 0.05
      if (ship.isRotatingCube) {
        ship.hullGroup.rotation.x = Math.sin(t * 0.6) * 0.22
      }
      renderer.render(scene, camera)
      animId = requestAnimationFrame(animate)
    }
    animId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(animId)
      dom.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('resize', onResize)
      renderer.dispose()
    }
  }, [classId, faction, showShield])

  return <div ref={containerRef} className={`h-full w-full ${className}`} title="Drag to rotate 3D starship" />
}
