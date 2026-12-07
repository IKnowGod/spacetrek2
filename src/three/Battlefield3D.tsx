import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { ActiveVfx3D, ExplosionEvent3D, ShipBattleState, SpaceBiomeId } from '../types/game'
import { buildStarship3D, type BuiltShip3D } from './shipModels3D'

export interface ShipScreenCoord {
  uid: string
  x: number
  y: number
  side: 'player' | 'enemy'
}

interface Battlefield3DProps {
  playerFleet: ShipBattleState[]
  enemyFleet: ShipBattleState[]
  lockedEnemyUid: string | null
  biome: SpaceBiomeId
  activeVfx: ActiveVfx3D | null
  explosions: ExplosionEvent3D[]
  shieldFlashMap: Record<string, number>
  shipAnimMap: Record<string, { type: 'hit' | 'lunge' | 'evade' | 'destroyed'; at: number }>
  onSelectEnemy: (uid: string) => void
  onUpdateScreenCoords: (coords: Record<string, ShipScreenCoord>) => void
}

interface Particle3D {
  mesh: THREE.Mesh
  vx: number
  vy: number
  vz: number
  rotX: number
  rotY: number
  life: number
  maxLife: number
  scaleStart: number
}

interface ExpandingRing3D {
  mesh: THREE.Mesh
  mat: THREE.MeshBasicMaterial
  life: number
  maxLife: number
  maxScale: number
}

interface Fireball3D {
  mesh: THREE.Mesh
  mat: THREE.MeshBasicMaterial
  life: number
  maxLife: number
  maxScale: number
}

const BIOME_LIGHT_COLOR: Record<SpaceBiomeId, number> = {
  frontier: 0xe0f2fe,
  nebula: 0xfda4af,
  planet: 0xbae6fd,
  binary_star: 0xfde68a,
  asteroid_belt: 0xfed7aa,
  borg_conduit: 0x86efac,
}

/** Staggered 3D isometric wedge coordinates for up to 3v3 Fleet Formations */
function getFormationPosition(side: 'player' | 'enemy', slotIndex: number, totalCount: number): THREE.Vector3 {
  if (side === 'player') {
    if (totalCount === 1 || slotIndex === 0) {
      return new THREE.Vector3(-4.0, -0.75, 1.9)
    }
    if (slotIndex === 1) {
      // Port escort flanking higher-left
      return new THREE.Vector3(-6.3, 0.45, -0.45)
    }
    // Starboard escort flanking lower-forward (well clear of bottom command deck)
    return new THREE.Vector3(-1.85, -1.15, 3.85)
  } else {
    if (totalCount === 1 || slotIndex === 0) {
      return new THREE.Vector3(4.1, 0.75, -1.85)
    }
    if (slotIndex === 1) {
      // Upper-left enemy escort (well clear of top HUD)
      return new THREE.Vector3(1.85, 1.25, -4.05)
    }
    // Lower-right enemy escort
    return new THREE.Vector3(6.5, -0.25, 0.75)
  }
}

export function Battlefield3D({
  playerFleet,
  enemyFleet,
  lockedEnemyUid,
  biome,
  activeVfx,
  explosions,
  shieldFlashMap,
  shipAnimMap,
  onSelectEnemy,
  onUpdateScreenCoords,
}: Battlefield3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  // Live refs read by 60fps Three.js loop without tearing down WebGL context
  const playerFleetRef = useRef(playerFleet)
  const enemyFleetRef = useRef(enemyFleet)
  const lockedEnemyRef = useRef(lockedEnemyUid)
  const activeVfxRef = useRef(activeVfx)
  const shieldFlashRef = useRef(shieldFlashMap)
  const shipAnimRef = useRef(shipAnimMap)
  const onSelectEnemyRef = useRef(onSelectEnemy)
  const onCoordsRef = useRef(onUpdateScreenCoords)
  const biomeRef = useRef(biome)

  const seenExplosionsRef = useRef<Set<string>>(new Set())
  const pendingExplosionsRef = useRef<ExplosionEvent3D[]>([])

  useEffect(() => {
    playerFleetRef.current = playerFleet
  }, [playerFleet])
  useEffect(() => {
    enemyFleetRef.current = enemyFleet
  }, [enemyFleet])
  useEffect(() => {
    lockedEnemyRef.current = lockedEnemyUid
  }, [lockedEnemyUid])
  useEffect(() => {
    activeVfxRef.current = activeVfx
  }, [activeVfx])
  useEffect(() => {
    shieldFlashRef.current = shieldFlashMap
  }, [shieldFlashMap])
  useEffect(() => {
    shipAnimRef.current = shipAnimMap
  }, [shipAnimMap])
  useEffect(() => {
    onSelectEnemyRef.current = onSelectEnemy
  }, [onSelectEnemy])
  useEffect(() => {
    onCoordsRef.current = onUpdateScreenCoords
  }, [onUpdateScreenCoords])
  useEffect(() => {
    biomeRef.current = biome
  }, [biome])

  useEffect(() => {
    for (const ex of explosions) {
      if (!seenExplosionsRef.current.has(ex.id)) {
        seenExplosionsRef.current.add(ex.id)
        pendingExplosionsRef.current.push(ex)
      }
    }
  }, [explosions])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const width = Math.max(300, container.clientWidth)
    const height = Math.max(200, container.clientHeight)

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 150)
    camera.position.set(-0.8, 9.4, 15.5)
    camera.lookAt(0, 0.05, 0)

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height)
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    // Lighting rig
    const ambient = new THREE.AmbientLight(0x94a3b8, 0.88)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(BIOME_LIGHT_COLOR[biomeRef.current], 2.2)
    keyLight.position.set(10, 16, 12)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35)
    rimLight.position.set(-14, 6, -10)
    scene.add(rimLight)

    // Dynamic explosion / weapon flash point light
    const flashLight = new THREE.PointLight(0xfb923c, 0, 22)
    scene.add(flashLight)

    // Ship registry keyed by uid
    const shipsMap = new Map<
      string,
      {
        built: BuiltShip3D
        classId: string
        basePos: THREE.Vector3
        lastShieldFlashCount: number
        shieldFlareTimer: number
      }
    >()

    // Dynamic VFX groups
    const vfxGroup = new THREE.Group()
    scene.add(vfxGroup)

    const particles: Particle3D[] = []
    const rings: ExpandingRing3D[] = []
    const fireballs: Fireball3D[] = []

    const shardGeo = new THREE.TetrahedronGeometry(0.16, 0)
    const sparkGeo = new THREE.SphereGeometry(0.1, 6, 6)
    const fireballGeo = new THREE.IcosahedronGeometry(1, 2)
    const praxisRingGeo = new THREE.TorusGeometry(1, 0.08, 10, 42)
    praxisRingGeo.rotateX(Math.PI / 2)

    let cameraTrauma = 0

    const spawnCinemaExplosion = (
      pos: THREE.Vector3,
      intensity: 'hit' | 'heavy' | 'destroy',
      primaryColorHex: string
    ) => {
      const hexNum = parseInt(primaryColorHex.replace('#', ''), 16) || 0xf97316

      // Dynamic flash point light
      flashLight.color.setHex(intensity === 'destroy' ? 0xfef08a : hexNum)
      flashLight.position.copy(pos)
      flashLight.intensity = intensity === 'destroy' ? 18 : intensity === 'heavy' ? 11 : 6

      if (intensity === 'destroy') cameraTrauma = Math.min(1, cameraTrauma + 0.95)
      else if (intensity === 'heavy') cameraTrauma = Math.min(1, cameraTrauma + 0.52)
      else cameraTrauma = Math.min(1, cameraTrauma + 0.2)

      // 1. Overlapping volumetric fireball spheres (white-hot core -> yellow -> roaring orange -> crimson)
      const fbCount = intensity === 'destroy' ? 5 : intensity === 'heavy' ? 3 : 1
      const fbColors = [0xffffff, 0xfef08a, 0xf97316, 0xef4444, hexNum]
      for (let i = 0; i < fbCount; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: fbColors[i % fbColors.length],
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
        const mesh = new THREE.Mesh(fireballGeo, mat)
        mesh.position.set(
          pos.x + (Math.random() - 0.5) * (intensity === 'destroy' ? 1.4 : 0.4),
          pos.y + (Math.random() - 0.5) * (intensity === 'destroy' ? 1.0 : 0.3),
          pos.z + (Math.random() - 0.5) * (intensity === 'destroy' ? 1.2 : 0.4)
        )
        mesh.scale.setScalar(0.15)
        scene.add(mesh)
        fireballs.push({
          mesh,
          mat,
          life: -i * 45,
          maxLife: intensity === 'destroy' ? 760 + i * 110 : intensity === 'heavy' ? 460 : 280,
          maxScale: intensity === 'destroy' ? 2.6 - i * 0.22 : intensity === 'heavy' ? 1.45 : 0.85,
        })
      }

      // 2. Iconic Star Trek Praxis Equatorial Shockwave Rings!
      const ringCount = intensity === 'destroy' ? 2 : 1
      for (let r = 0; r < ringCount; r++) {
        const mat = new THREE.MeshBasicMaterial({
          color: r === 0 ? hexNum : 0x38bdf8,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
        const ringMesh = new THREE.Mesh(praxisRingGeo, mat)
        ringMesh.position.copy(pos)
        ringMesh.rotation.set((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4)
        ringMesh.scale.setScalar(0.2)
        scene.add(ringMesh)
        rings.push({
          mesh: ringMesh,
          mat,
          life: -r * 80,
          maxLife: intensity === 'destroy' ? 980 : intensity === 'heavy' ? 580 : 380,
          maxScale: intensity === 'destroy' ? 6.2 - r * 1.1 : intensity === 'heavy' ? 3.4 : 2.0,
        })
      }

      // 3. Tumbling 3D metallic debris shards & plasma sparks!
      const sparkCount = intensity === 'destroy' ? 75 : intensity === 'heavy' ? 34 : 16
      const sparkPalette = [0xffffff, 0xfef08a, 0xfb923c, 0xef4444, hexNum]
      for (let i = 0; i < sparkCount; i++) {
        const isShard = i % 3 === 0
        const mat = new THREE.MeshBasicMaterial({
          color: isShard ? 0xcbd5e1 : sparkPalette[i % sparkPalette.length],
          transparent: true,
          opacity: 1,
          blending: isShard ? THREE.NormalBlending : THREE.AdditiveBlending,
        })
        const mesh = new THREE.Mesh(isShard ? shardGeo : sparkGeo, mat)
        mesh.position.copy(pos)
        const theta = Math.random() * Math.PI * 2
        const phi = Math.acos(2 * Math.random() - 1)
        const speed = (intensity === 'destroy' ? 0.08 : 0.045) + Math.random() * (intensity === 'destroy' ? 0.22 : 0.12)
        const scaleStart = isShard ? 0.7 + Math.random() * 1.1 : 0.6 + Math.random() * 1.0
        mesh.scale.setScalar(scaleStart)
        scene.add(mesh)
        particles.push({
          mesh,
          vx: Math.sin(phi) * Math.cos(theta) * speed,
          vy: Math.cos(phi) * speed,
          vz: Math.sin(phi) * Math.sin(theta) * speed,
          rotX: (Math.random() - 0.5) * 0.25,
          rotY: (Math.random() - 0.5) * 0.25,
          life: 0,
          maxLife: (intensity === 'destroy' ? 750 : 420) + Math.random() * 620,
          scaleStart,
        })
      }
    }

    // Raycaster so clicking/tapping ANY 3D enemy ship targets it immediately!
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)

      const enemyTargets: THREE.Object3D[] = []
      for (const es of enemyFleetRef.current) {
        if (es.hull <= 0) continue
        const entry = shipsMap.get(es.uid)
        if (entry) {
          entry.built.root.userData.enemyUid = es.uid
          enemyTargets.push(entry.built.root)
        }
      }
      const hits = raycaster.intersectObjects(enemyTargets, true)
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object
        while (obj && !obj.userData.enemyUid) {
          obj = obj.parent
        }
        if (obj?.userData.enemyUid) {
          onSelectEnemyRef.current(obj.userData.enemyUid)
        }
      }
    }
    renderer.domElement.addEventListener('pointerdown', onPointerDown)

    const onResize = () => {
      if (!container) return
      const w = Math.max(300, container.clientWidth)
      const h = Math.max(200, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', onResize)

    // Reusable 3D Beam & Torpedo geometries
    const beamUnitGeo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true)
    beamUnitGeo.rotateX(Math.PI / 2)
    const torpOrbGeo = new THREE.SphereGeometry(0.28, 12, 12)
    const fighterGeo = new THREE.ConeGeometry(0.18, 0.55, 3)
    fighterGeo.rotateX(Math.PI / 2)

    const add3DBeam = (
      from: THREE.Vector3,
      to: THREE.Vector3,
      outerHex: number,
      innerHex: number,
      radius: number,
      opacity = 0.95
    ) => {
      const dist = from.distanceTo(to)
      if (dist < 0.05) return
      const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5)

      const outerMat = new THREE.MeshBasicMaterial({
        color: outerHex,
        transparent: true,
        opacity: opacity * 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      const outer = new THREE.Mesh(beamUnitGeo, outerMat)
      outer.position.copy(mid)
      outer.lookAt(to)
      outer.scale.set(radius, radius, dist)
      vfxGroup.add(outer)

      const innerMat = new THREE.MeshBasicMaterial({
        color: innerHex,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      const inner = new THREE.Mesh(beamUnitGeo, innerMat)
      inner.position.copy(mid)
      inner.lookAt(to)
      inner.scale.set(radius * 0.42, radius * 0.42, dist)
      vfxGroup.add(inner)
    }

    const add3DTorpedo = (pos: THREE.Vector3, coreHex: number, haloHex: number, scale = 1) => {
      const core = new THREE.Mesh(
        torpOrbGeo,
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      )
      core.position.copy(pos)
      core.scale.setScalar(scale * 0.65)
      vfxGroup.add(core)

      const halo = new THREE.Mesh(
        torpOrbGeo,
        new THREE.MeshBasicMaterial({
          color: haloHex,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
      halo.position.copy(pos)
      halo.scale.setScalar(scale * 1.45)
      vfxGroup.add(halo)

      // Trailing spark
      if (Math.random() < 0.7) {
        const pMat = new THREE.MeshBasicMaterial({
          color: coreHex,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
        })
        const p = new THREE.Mesh(sparkGeo, pMat)
        p.position.copy(pos)
        p.scale.setScalar(0.65)
        scene.add(p)
        particles.push({
          mesh: p,
          vx: (Math.random() - 0.5) * 0.03,
          vy: (Math.random() - 0.5) * 0.03,
          vz: (Math.random() - 0.5) * 0.03,
          rotX: 0,
          rotY: 0,
          life: 0,
          maxLife: 240,
          scaleStart: 0.65,
        })
      }
    }

    let animId = 0
    let lastTime = performance.now()
    let coordFrameSkip = 0
    const projVec = new THREE.Vector3()

    const animate = (now: number) => {
      const dt = Math.min(40, now - lastTime)
      lastTime = now
      const tSec = now * 0.001

      keyLight.color.setHex(BIOME_LIGHT_COLOR[biomeRef.current] ?? 0xe0f2fe)

      // Sync 3D ship fleet meshes cleanly with React fleet state
      const allShips = [...playerFleetRef.current, ...enemyFleetRef.current]
      const activeUids = new Set(allShips.map((s) => s.uid))

      // Remove stale ships no longer in current encounter
      for (const [uid, entry] of shipsMap.entries()) {
        if (!activeUids.has(uid)) {
          scene.remove(entry.built.root)
          shipsMap.delete(uid)
        }
      }

      for (const ship of allShips) {
        const fleetCount =
          ship.side === 'player' ? playerFleetRef.current.length : enemyFleetRef.current.length
        const basePos = getFormationPosition(ship.side, ship.slotIndex, fleetCount)

        let entry = shipsMap.get(ship.uid)
        if (!entry || entry.classId !== ship.classId) {
          if (entry) scene.remove(entry.built.root)
          const built = buildStarship3D(ship.classId, ship.faction)
          const scale = ship.isFlagship ? 1.0 : ship.isBoss ? 1.25 : 0.72
          built.root.scale.setScalar(scale)
          // Player ships face up-right toward enemy (+X, -Z); Enemy ships face down-left toward player (-X, +Z)
          built.root.rotation.y = ship.side === 'player' ? 0.52 : -Math.PI + 0.52
          built.root.position.copy(basePos)
          scene.add(built.root)
          entry = {
            built,
            classId: ship.classId,
            basePos: basePos.clone(),
            lastShieldFlashCount: 0,
            shieldFlareTimer: 0,
          }
          shipsMap.set(ship.uid, entry)
        } else {
          entry.basePos.lerp(basePos, 0.12)
        }

        const { built } = entry

        // Hide fully destroyed ships after explosion breakup finishes
        const animInfo = shipAnimRef.current[ship.uid]
        if (ship.hull <= 0) {
          const sinceDead = animInfo ? now - animInfo.at : 9999
          if (sinceDead > 700) {
            built.root.visible = false
          } else {
            built.root.visible = true
            const f = sinceDead / 700
            built.root.scale.setScalar((ship.isFlagship ? 1 : ship.isBoss ? 1.25 : 0.72) * (1 - f * 0.4))
            built.hullGroup.rotation.z = f * 0.8
            built.hullGroup.rotation.x = f * 0.5
          }
          built.targetRing.visible = false
          continue
        }

        built.root.visible = true
        const targetScale = ship.isFlagship ? 1.0 : ship.isBoss ? 1.25 : 0.72
        built.root.scale.setScalar(targetScale)

        // Idle 3D floating bob & gentle banking roll
        const phaseOff = ship.slotIndex * 1.9 + (ship.side === 'enemy' ? 2.4 : 0)
        let ox = 0
        let oy = Math.sin(tSec * 1.85 + phaseOff) * 0.16
        let oz = 0
        let roll = Math.sin(tSec * 1.3 + phaseOff) * 0.065
        let pitch = 0

        // Action animations (lunge, hit recoil, evasive barrel-roll!)
        if (animInfo) {
          const elapsed = now - animInfo.at
          if (animInfo.type === 'hit' && elapsed < 480) {
            const k = Math.sin((elapsed / 480) * Math.PI)
            const push = ship.side === 'player' ? -1 : 1
            ox += push * k * 0.55
            roll += push * k * 0.25
          } else if (animInfo.type === 'lunge' && elapsed < 420) {
            const k = Math.sin((elapsed / 420) * Math.PI)
            const push = ship.side === 'player' ? 1 : -1
            ox += push * k * 0.5
            pitch -= k * 0.1
          } else if (animInfo.type === 'evade' && elapsed < 580) {
            const p = elapsed / 580
            oy += Math.sin(p * Math.PI) * 0.75
            roll += p * Math.PI * 2
          }
        }

        built.root.position.set(entry.basePos.x + ox, entry.basePos.y + oy, entry.basePos.z + oz)
        built.hullGroup.rotation.set(roll, 0, pitch)

        if (built.isRotatingCube) {
          built.hullGroup.rotation.y = tSec * 0.35 + ship.slotIndex
          built.hullGroup.rotation.x = Math.sin(tSec * 0.5) * 0.22
        }

        // Cloak transparency shimmer
        const cloaked = ship.statuses.some((s) => s.id === 'cloakAmbush')
        built.hullGroup.traverse((child) => {
          if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
            child.material.transparent = cloaked
            child.material.opacity = cloaked ? 0.42 + 0.16 * Math.sin(tSec * 6) : 1
          }
        })

        // Shield bubble opacity + bright impact flare
        const flashCount = shieldFlashRef.current[ship.uid] ?? 0
        if (flashCount > entry.lastShieldFlashCount) {
          entry.lastShieldFlashCount = flashCount
          entry.shieldFlareTimer = 520
        }
        if (entry.shieldFlareTimer > 0) {
          entry.shieldFlareTimer = Math.max(0, entry.shieldFlareTimer - dt)
        }

        const shieldRatio = ship.maxShields > 0 ? ship.shields / ship.maxShields : 0
        const flareBoost = entry.shieldFlareTimer / 520
        if (shieldRatio <= 0 && flareBoost <= 0) {
          built.shieldMesh.visible = false
        } else {
          built.shieldMesh.visible = true
          built.shieldMat.opacity = Math.min(0.92, 0.1 + shieldRatio * 0.24 + flareBoost * 0.65)
          built.shieldMat.emissiveIntensity = 0.45 + flareBoost * 2.4
          built.shieldMesh.rotation.y = tSec * 0.18
        }

        // Rotating target lock ring on selected enemy ship
        built.targetRing.visible = ship.side === 'enemy' && ship.uid === lockedEnemyRef.current
        if (built.targetRing.visible) {
          built.targetRing.rotation.z = tSec * 1.4
          const pulse = 1 + Math.sin(tSec * 5) * 0.05
          built.targetRing.scale.set(pulse, pulse, 1)
        }
      }

      // Process newly triggered Cinema Explosions
      while (pendingExplosionsRef.current.length > 0) {
        const ex = pendingExplosionsRef.current.shift()!
        const entry = shipsMap.get(ex.shipUid)
        if (entry) {
          spawnCinemaExplosion(entry.built.root.position.clone(), ex.intensity, ex.color)
          if (ex.intensity === 'destroy') {
            // Schedule 2 extra staggered hull chain-detonations!
            const p = entry.built.root.position.clone()
            setTimeout(() => {
              spawnCinemaExplosion(
                p.clone().add(new THREE.Vector3(0.65, 0.25, -0.4)),
                'heavy',
                '#f97316'
              )
            }, 190)
            setTimeout(() => {
              spawnCinemaExplosion(
                p.clone().add(new THREE.Vector3(-0.6, -0.2, 0.55)),
                'destroy',
                '#38bdf8'
              )
            }, 380)
          }
        }
      }

      // Render active 3D weapon VFX (clear previous frame's ephemeral beam/torpedo meshes)
      while (vfxGroup.children.length > 0) {
        const ch = vfxGroup.children.pop()!
        if (ch instanceof THREE.Mesh && ch.material instanceof THREE.Material) {
          ch.material.dispose()
        }
      }

      const vfx = activeVfxRef.current
      if (vfx) {
        const elapsed = now - vfx.startedAt
        const progress = Math.max(0, Math.min(1, elapsed / vfx.durationMs))
        const attackerEntry = shipsMap.get(vfx.attackerUid)
        if (progress < 1 && attackerEntry) {
          const origin = attackerEntry.built.root.position.clone()
          const targetEntries = vfx.targetUids
            .map((uid) => shipsMap.get(uid))
            .filter((e): e is NonNullable<typeof e> => Boolean(e))

          if (targetEntries.length > 0) {
            const primaryTarget = targetEntries[0].built.root.position.clone()
            if (!vfx.hit) primaryTarget.add(new THREE.Vector3(0, 1.8, -1.6))

            // BEAM WEAPONS
            if (
              vfx.vfx === 'phaser_array' ||
              vfx.vfx === 'wide_phaser' ||
              vfx.vfx === 'precision_lance' ||
              vfx.vfx === 'dual_phaser' ||
              vfx.vfx === 'regen_phaser' ||
              vfx.vfx === 'tachyon_drain' ||
              vfx.vfx === 'spiral_disruptor' ||
              vfx.vfx === 'polaron_beam' ||
              vfx.vfx === 'borg_cutting_beam' ||
              vfx.vfx === 'borg_assimilation' ||
              vfx.vfx === 'sensor_lock' ||
              vfx.vfx === 'ult_picard_maneuver' ||
              vfx.vfx === 'ult_omega_barrage' ||
              vfx.vfx === 'ult_temporal_rift'
            ) {
              const reach = Math.min(1, progress / 0.16)
              const alpha = progress > 0.8 ? (1 - progress) / 0.2 : 1
              const beamHex =
                vfx.vfx === 'borg_cutting_beam' || vfx.vfx === 'borg_assimilation'
                  ? 0x22c55e
                  : vfx.vfx === 'polaron_beam'
                    ? 0x818cf8
                    : vfx.vfx === 'spiral_disruptor'
                      ? 0xfacc15
                      : vfx.vfx === 'precision_lance' ||
                          vfx.vfx === 'tachyon_drain' ||
                          vfx.vfx === 'ult_picard_maneuver' ||
                          vfx.vfx === 'ult_temporal_rift'
                        ? 0x38bdf8
                        : vfx.vfx === 'regen_phaser'
                          ? 0x2dd4bf
                          : 0xf59e0b
              const radius =
                vfx.vfx.startsWith('ult_') || vfx.vfx === 'borg_cutting_beam' ? 0.16 : 0.1

              targetEntries.forEach((te, idx) => {
                const dest = te.built.root.position.clone()
                if (!vfx.hit && idx === 0) dest.add(new THREE.Vector3(0, 1.8, -1.5))
                const sweep = (progress - 0.5) * 0.9
                dest.x += sweep * 0.6
                dest.y += sweep * 0.35
                const tip = new THREE.Vector3().lerpVectors(origin, dest, reach)
                add3DBeam(origin, tip, beamHex, 0xffffff, idx === 0 ? radius : radius * 0.72, alpha)

                if (vfx.vfx === 'ult_picard_maneuver' && idx === 0) {
                  const warpGhost = origin.clone().add(new THREE.Vector3(2.2, 1.4, -1.8))
                  add3DBeam(warpGhost, tip, 0x38bdf8, 0xffffff, 0.15, alpha)
                }
              })
            }
            // PULSE BOLTS & DISRUPTORS & ALPHA OVERLOAD
            else if (
              vfx.vfx === 'pulse_phaser' ||
              vfx.vfx === 'disruptor_bolts' ||
              vfx.vfx === 'ult_alpha_overload'
            ) {
              const bolts = vfx.vfx === 'ult_alpha_overload' ? 9 : 5
              const boltHex = vfx.vfx === 'disruptor_bolts' ? 0x22c55e : 0xf97316
              for (let i = 0; i < bolts; i++) {
                const lp = (progress - i * 0.08) / 0.38
                if (lp < 0 || lp > 1) continue
                const te = targetEntries[i % targetEntries.length]
                const dest = te.built.root.position.clone()
                if (!vfx.hit) dest.y += 1.8
                const startPt = origin.clone().add(new THREE.Vector3(0, (i % 2 === 0 ? 1 : -1) * 0.2, (i % 2 === 0 ? -1 : 1) * 0.35))
                const head = new THREE.Vector3().lerpVectors(startPt, dest, lp)
                const tail = new THREE.Vector3().lerpVectors(startPt, dest, Math.max(0, lp - 0.25))
                add3DBeam(tail, head, boltHex, 0xffffff, 0.11, 0.98)
              }
              if (vfx.vfx === 'ult_alpha_overload') {
                for (let q = 0; q < 3; q++) {
                  const lp = (progress - 0.18 - q * 0.1) / 0.5
                  if (lp < 0 || lp > 1) continue
                  const pos = new THREE.Vector3().lerpVectors(origin, primaryTarget, lp)
                  pos.y += Math.sin(lp * Math.PI) * (1.2 + q * 0.4)
                  add3DTorpedo(pos, 0x67e8f9, 0x0ea5e9, 1.35)
                }
              }
            }
            // FIGHTER WING & FULL WING SCRAMBLE (Animated 3D Delta Fighters!)
            else if (vfx.vfx === 'fighter_strike' || vfx.vfx === 'ult_wing_scramble') {
              const count = vfx.vfx === 'ult_wing_scramble' ? 6 : 3
              for (let i = 0; i < count; i++) {
                const lp = (progress - i * 0.04) / 0.85
                if (lp < 0 || lp > 1) continue
                const te = targetEntries[i % targetEntries.length]
                const dest = te.built.root.position.clone()
                const spread = (i - (count - 1) * 0.5) * 1.15
                const pos = new THREE.Vector3().lerpVectors(origin, dest.clone().add(new THREE.Vector3(2.2, 0.8, -1.8)), lp)
                pos.y += Math.sin(lp * Math.PI) * 2.1 + spread * 0.3
                pos.z += spread

                const fMesh = new THREE.Mesh(
                  fighterGeo,
                  new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x38bdf8, emissiveIntensity: 0.7 })
                )
                fMesh.position.copy(pos)
                fMesh.lookAt(dest)
                vfxGroup.add(fMesh)

                if (lp > 0.3 && lp < 0.72) {
                  add3DBeam(pos, dest, 0xfb923c, 0xfef9c3, 0.06, 0.95)
                }
              }
            }
            // MULTI-VECTOR ASSAULT & TRI-VECTOR WARP
            else if (vfx.vfx === 'multi_vector_assault' || vfx.vfx === 'ult_trivector_warp') {
              const alpha = progress > 0.82 ? (1 - progress) / 0.18 : 1
              const flank1 = new THREE.Vector3(0, 2.8, -2.5)
              const flank2 = new THREE.Vector3(0, -1.8, 3.2)
              if (progress > 0.12 && progress < 0.88) {
                targetEntries.forEach((te, idx) => {
                  const dest = te.built.root.position.clone()
                  add3DBeam(origin, dest, 0xf43f5e, 0xffffff, idx === 0 ? 0.14 : 0.09, alpha)
                  add3DBeam(flank1, dest, 0x38bdf8, 0xffffff, 0.1, alpha)
                  add3DBeam(flank2, dest, 0x38bdf8, 0xffffff, 0.1, alpha)
                })
              }
            }
            // TORPEDO SALVOS (Curved 3D Trajectories!)
            else if (
              vfx.vfx === 'photon_torpedo' ||
              vfx.vfx === 'quantum_torpedo' ||
              vfx.vfx === 'tricobalt_torpedo' ||
              vfx.vfx === 'transphasic_torpedo' ||
              vfx.vfx === 'plasma_torpedo' ||
              vfx.vfx === 'micro_torpedo_swarm'
            ) {
              const count =
                vfx.vfx === 'micro_torpedo_swarm'
                  ? 6
                  : vfx.vfx === 'quantum_torpedo'
                    ? 3
                    : vfx.vfx === 'photon_torpedo'
                      ? 2
                      : 1
              const palette =
                vfx.vfx === 'quantum_torpedo'
                  ? { core: 0x67e8f9, halo: 0x0ea5e9, scale: 1.05 }
                  : vfx.vfx === 'tricobalt_torpedo'
                    ? { core: 0xccfbf1, halo: 0x14b8a6, scale: 1.75 }
                    : vfx.vfx === 'transphasic_torpedo'
                      ? { core: 0xe0f2fe, halo: 0x38bdf8, scale: 1.3 }
                      : vfx.vfx === 'plasma_torpedo'
                        ? { core: 0xfda4af, halo: 0xf43f5e, scale: 1.35 }
                        : { core: 0xfde047, halo: 0xf97316, scale: vfx.vfx === 'micro_torpedo_swarm' ? 0.78 : 1.15 }

              for (let i = 0; i < count; i++) {
                const stagger = count === 1 ? 0 : i * 0.08
                const lp = (progress - stagger) / (count === 1 ? 0.72 : 0.56)
                if (lp < 0 || lp > 1) continue
                const te = targetEntries[i % targetEntries.length]
                const dest = te.built.root.position.clone()
                if (!vfx.hit && i === 0) dest.y += 1.9
                const pos = new THREE.Vector3().lerpVectors(origin, dest, lp)
                const arc = Math.sin(lp * Math.PI)
                pos.y += arc * (1.1 + (i % 3) * 0.45)
                pos.z += arc * (i % 2 === 0 ? 1 : -1) * (0.55 + i * 0.18)
                add3DTorpedo(pos, palette.core, palette.halo, palette.scale)
              }
            }
          }
        }
      }

      // Decay dynamic explosion point light
      if (flashLight.intensity > 0.05) {
        flashLight.intensity *= 0.88
      } else {
        flashLight.intensity = 0
      }

      // Update Volumetric 3D Fireballs
      for (let i = fireballs.length - 1; i >= 0; i--) {
        const fb = fireballs[i]
        fb.life += dt
        if (fb.life < 0) continue
        if (fb.life >= fb.maxLife) {
          scene.remove(fb.mesh)
          fb.mat.dispose()
          fireballs.splice(i, 1)
          continue
        }
        const p = fb.life / fb.maxLife
        const eased = 1 - Math.pow(1 - p, 3)
        fb.mesh.scale.setScalar(0.2 + eased * fb.maxScale)
        fb.mesh.rotation.y += 0.04
        fb.mat.opacity = Math.max(0, 1 - p * p)
      }

      // Update Praxis Equatorial Shockwave Rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i]
        r.life += dt
        if (r.life < 0) continue
        if (r.life >= r.maxLife) {
          scene.remove(r.mesh)
          r.mat.dispose()
          rings.splice(i, 1)
          continue
        }
        const p = r.life / r.maxLife
        const eased = 1 - Math.pow(1 - p, 2.5)
        r.mesh.scale.setScalar(0.25 + eased * r.maxScale)
        r.mat.opacity = Math.max(0, (1 - p) * 0.92)
      }

      // Update 3D Debris Shards & Sparks
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i]
        pt.life += dt
        if (pt.life >= pt.maxLife) {
          scene.remove(pt.mesh)
          if (pt.mesh.material instanceof THREE.Material) pt.mesh.material.dispose()
          particles.splice(i, 1)
          continue
        }
        const step = dt / 16.67
        pt.mesh.position.x += pt.vx * step
        pt.mesh.position.y += pt.vy * step
        pt.mesh.position.z += pt.vz * step
        pt.vx *= 0.97
        pt.vy *= 0.97
        pt.vz *= 0.97
        pt.mesh.rotation.x += pt.rotX
        pt.mesh.rotation.y += pt.rotY
        const p = pt.life / pt.maxLife
        pt.mesh.scale.setScalar(pt.scaleStart * (1 - p * 0.65))
        if (pt.mesh.material instanceof THREE.MeshBasicMaterial) {
          pt.mesh.material.opacity = Math.max(0, 1 - p)
        }
      }

      // Smooth 3D Camera Trauma Shake
      if (cameraTrauma > 0.005) {
        const shake = cameraTrauma * cameraTrauma * 0.55
        camera.position.set(
          -0.8 + (Math.random() - 0.5) * shake,
          9.4 + (Math.random() - 0.5) * shake,
          15.5 + (Math.random() - 0.5) * shake
        )
        cameraTrauma = Math.max(0, cameraTrauma - dt * 0.0022)
      } else {
        camera.position.set(-0.8, 9.4, 15.5)
      }
      camera.lookAt(0, 0.05, 0)

      renderer.render(scene, camera)

      // Project live 3D ship centers to 2D screen pixels every 3rd frame for HUD overlays & floating damage
      coordFrameSkip = (coordFrameSkip + 1) % 3
      if (coordFrameSkip === 0) {
        const cw = container.clientWidth
        const ch = container.clientHeight
        const coords: Record<string, ShipScreenCoord> = {}
        for (const s of allShips) {
          const entry = shipsMap.get(s.uid)
          if (!entry) continue
          projVec.copy(entry.built.root.position)
          projVec.project(camera)
          coords[s.uid] = {
            uid: s.uid,
            x: (projVec.x * 0.5 + 0.5) * cw,
            y: (-projVec.y * 0.5 + 0.5) * ch,
            side: s.side,
          }
        }
        onCoordsRef.current(coords)
      }

      animId = requestAnimationFrame(animate)
    }

    animId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(animId)
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('resize', onResize)
      renderer.dispose()
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-10 h-full w-full cursor-crosshair"
      aria-label="3D Tactical Fleet Battlefield"
    />
  )
}
