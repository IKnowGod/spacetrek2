import * as THREE from 'three'
import type { FactionId, ShipClassId } from '../types/game'

const FACTION_SHIELD_HEX: Record<FactionId, number> = {
  federation: 0x38bdf8,
  klingon: 0xf97316,
  romulan: 0x10b981,
  cardassian: 0xeab308,
  dominion: 0x818cf8,
  borg: 0x4ade80,
}

let cachedHexTexture: THREE.CanvasTexture | null = null

function getHexShieldTexture(): THREE.CanvasTexture {
  if (cachedHexTexture) return cachedHexTexture
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, 256, 256)

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)'
  ctx.lineWidth = 2.2
  const r = 16
  const dx = r * 1.5
  const dy = r * Math.sqrt(3)

  for (let row = -1; row < 12; row++) {
    for (let col = -1; col < 14; col++) {
      const cx = col * dx
      const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5)
      ctx.beginPath()
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i
        const px = cx + r * Math.cos(a)
        const py = cy + r * Math.sin(a)
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.stroke()
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 2)
  cachedHexTexture = tex
  return tex
}

export interface BuiltShip3D {
  root: THREE.Group
  hullGroup: THREE.Group
  shieldMesh: THREE.Mesh
  shieldMat: THREE.MeshPhongMaterial
  glowMaterials: THREE.MeshStandardMaterial[]
  targetRing: THREE.Mesh
  isRotatingCube?: boolean
}

function makeHullMat(color: number, metalness = 0.62, roughness = 0.34): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness,
  })
}

function makeGlowMat(color: number, intensity = 2.2): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    metalness: 0.1,
    roughness: 0.2,
  })
}

/**
 * Helper to create a sleek Starfleet cylindrical warp nacelle with glowing Bussard dome & plasma grilles
 * Ship nose points along +X axis, +Y is UP, +Z is Starboard
 */
function buildFedNacelle(
  length: number,
  radius: number,
  bussardColor: number,
  hullLight: THREE.Material,
  hullDark: THREE.Material,
  warpGlow: THREE.MeshStandardMaterial,
  bussardGlow: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group()

  // Main nacelle body (cylinder along X)
  const bodyGeo = new THREE.CylinderGeometry(radius * 0.86, radius, length, 16)
  bodyGeo.rotateZ(Math.PI / 2)
  const body = new THREE.Mesh(bodyGeo, hullLight)
  g.add(body)

  // Glowing Bussard collector nose dome (+X front)
  const noseGeo = new THREE.SphereGeometry(radius * 0.92, 14, 12)
  noseGeo.scale(1.35, 0.95, 0.95)
  const nose = new THREE.Mesh(noseGeo, bussardGlow)
  nose.position.set(length * 0.5, 0, 0)
  g.add(nose)

  // Tapered dark aft cap (-X back)
  const tailGeo = new THREE.ConeGeometry(radius * 0.85, length * 0.24, 14)
  tailGeo.rotateZ(Math.PI / 2)
  const tail = new THREE.Mesh(tailGeo, hullDark)
  tail.position.set(-length * 0.5 - length * 0.11, 0, 0)
  g.add(tail)

  // Glowing blue warp plasma grilles on both flanks & dorsal top
  const grilleGeo = new THREE.BoxGeometry(length * 0.72, radius * 0.55, radius * 2.08)
  const grille = new THREE.Mesh(grilleGeo, warpGlow)
  grille.position.set(-length * 0.05, 0, 0)
  g.add(grille)

  const topVentGeo = new THREE.BoxGeometry(length * 0.65, radius * 0.25, radius * 0.45)
  const topVent = new THREE.Mesh(topVentGeo, warpGlow)
  topVent.position.set(-length * 0.05, radius * 0.94, 0)
  g.add(topVent)

  // Keep reference to bussard color via userData if needed
  g.userData.bussardColor = bussardColor
  return g
}

/**
 * Helper to create a beveled Federation saucer section with bridge dome, phaser ring, and impulse exhaust
 */
function buildFedSaucer(
  rx: number,
  rz: number,
  thickness: number,
  hullLight: THREE.Material,
  hullMid: THREE.Material,
  bridgeGlow: THREE.MeshStandardMaterial,
  impulseGlow: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group()

  // Upper beveled saucer dome
  const topGeo = new THREE.CylinderGeometry(0.45, 1.0, thickness * 0.65, 32)
  topGeo.scale(rx, 1, rz)
  const topMesh = new THREE.Mesh(topGeo, hullLight)
  topMesh.position.y = thickness * 0.3
  g.add(topMesh)

  // Lower saucer hull
  const botGeo = new THREE.CylinderGeometry(1.0, 0.52, thickness * 0.6, 32)
  botGeo.scale(rx, 1, rz)
  const botMesh = new THREE.Mesh(botGeo, hullMid)
  botMesh.position.y = -thickness * 0.28
  g.add(botMesh)

  // Stepped dorsal bridge superstructure
  const deckGeo = new THREE.CylinderGeometry(0.24, 0.44, thickness * 0.42, 24)
  deckGeo.scale(rx, 1, rz)
  const deck = new THREE.Mesh(deckGeo, hullMid)
  deck.position.set(-rx * 0.06, thickness * 0.72, 0)
  g.add(deck)

  const bridgeGeo = new THREE.SphereGeometry(Math.min(rx, rz) * 0.14, 16, 12)
  bridgeGeo.scale(1.2, 0.55, 1.0)
  const bridge = new THREE.Mesh(bridgeGeo, bridgeGlow)
  bridge.position.set(-rx * 0.06, thickness * 0.98, 0)
  g.add(bridge)

  // Dorsal phaser strip rim arc (metallic dark ring accent)
  const phaserGeo = new THREE.TorusGeometry(0.82, 0.028, 8, 36, Math.PI * 1.15)
  phaserGeo.rotateX(Math.PI / 2)
  phaserGeo.rotateY(-Math.PI * 0.575)
  phaserGeo.scale(rx, 1, rz)
  const phaserMat = makeHullMat(0x475569, 0.8, 0.25)
  const phaser = new THREE.Mesh(phaserGeo, phaserMat)
  phaser.position.y = thickness * 0.52
  g.add(phaser)

  // Twin glowing aft impulse exhaust vents (-X rear of saucer)
  for (const sign of [-1, 1]) {
    const impGeo = new THREE.BoxGeometry(rx * 0.12, thickness * 0.36, rz * 0.22)
    const imp = new THREE.Mesh(impGeo, impulseGlow)
    imp.position.set(-rx * 0.9, thickness * 0.12, sign * rz * 0.28)
    g.add(imp)
  }

  return g
}

/**
 * Helper to create a Federation secondary engineering hull + neck + glowing main deflector dish
 */
function buildFedEngineering(
  length: number,
  radius: number,
  hullMid: THREE.Material,
  hullDark: THREE.Material,
  deflectorGlow: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group()

  const engGeo = new THREE.CylinderGeometry(radius * 0.65, radius, length, 18)
  engGeo.rotateZ(Math.PI / 2)
  engGeo.scale(1, 0.85, 1.05)
  const eng = new THREE.Mesh(engGeo, hullMid)
  g.add(eng)

  // Glowing concave deflector dish on forward face (+X)
  const defRingGeo = new THREE.TorusGeometry(radius * 0.62, radius * 0.12, 10, 20)
  defRingGeo.rotateY(Math.PI / 2)
  const defRing = new THREE.Mesh(defRingGeo, hullDark)
  defRing.position.set(length * 0.48, 0, 0)
  g.add(defRing)

  const defGlowGeo = new THREE.SphereGeometry(radius * 0.56, 14, 12)
  defGlowGeo.scale(0.35, 0.85, 0.95)
  const defGlow = new THREE.Mesh(defGlowGeo, deflectorGlow)
  defGlow.position.set(length * 0.51, 0, 0)
  g.add(defGlow)

  return g
}

/**
 * Builds a complete, detailed, true-3D Three.js starship with PBR hulls, glowing warp nacelles,
 * deflector dish, translucent hexagonal 3D shield bubble, and target lock ring!
 */
export function buildStarship3D(classId: ShipClassId, faction: FactionId): BuiltShip3D {
  const root = new THREE.Group()
  const hullGroup = new THREE.Group()
  root.add(hullGroup)

  const glowMaterials: THREE.MeshStandardMaterial[] = []

  const hullLight = makeHullMat(0xe2e8f0, 0.58, 0.3)
  const hullMid = makeHullMat(0x94a3b8, 0.62, 0.36)
  const hullDark = makeHullMat(0x334155, 0.68, 0.42)

  const warpCyan = makeGlowMat(0x38bdf8, 2.3)
  const bussardRuby = makeGlowMat(0xef4444, 2.1)
  const bussardCyan = makeGlowMat(0x22d3ee, 2.3)
  const impulseOrange = makeGlowMat(0xf97316, 2.0)
  const bridgeLight = makeGlowMat(0xe0f2fe, 1.4)
  const deflectorCyan = makeGlowMat(0x22d3ee, 2.5)
  glowMaterials.push(warpCyan, bussardRuby, bussardCyan, impulseOrange, deflectorCyan)

  let isRotatingCube = false
  let shieldRx = 2.65
  let shieldRy = 1.25
  let shieldRz = 1.85

  if (classId === 'sovereign') {
    const saucer = buildFedSaucer(1.35, 1.08, 0.32, hullLight, hullMid, bridgeLight, impulseOrange)
    saucer.position.set(1.05, 0.28, 0)
    hullGroup.add(saucer)

    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.42), hullMid)
    neck.position.set(0.15, 0.02, 0)
    neck.rotation.z = 0.25
    hullGroup.add(neck)

    const eng = buildFedEngineering(1.7, 0.36, hullMid, hullDark, deflectorCyan)
    eng.position.set(-0.35, -0.22, 0)
    hullGroup.add(eng)

    for (const sign of [-1, 1]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 1.1), hullMid)
      pylon.position.set(-0.68, 0.16, sign * 0.62)
      pylon.rotation.x = sign * -0.52
      pylon.rotation.y = sign * 0.28
      hullGroup.add(pylon)

      const nac = buildFedNacelle(2.15, 0.145, 0xef4444, hullLight, hullDark, warpCyan, bussardRuby)
      nac.position.set(-0.88, 0.46, sign * 1.05)
      hullGroup.add(nac)
    }
  } else if (classId === 'odyssey') {
    shieldRx = 2.95
    shieldRz = 2.1
    const saucer = buildFedSaucer(1.55, 1.35, 0.38, hullLight, hullMid, bridgeLight, impulseOrange)
    saucer.position.set(1.1, 0.36, 0)
    hullGroup.add(saucer)

    // Twin split-chevron necks
    for (const sign of [-1, 1]) {
      const neck = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 0.22), hullMid)
      neck.position.set(0.15, 0.04, sign * 0.32)
      neck.rotation.z = 0.25
      hullGroup.add(neck)
    }

    const eng = buildFedEngineering(1.95, 0.44, hullMid, hullDark, deflectorCyan)
    eng.position.set(-0.38, -0.24, 0)
    hullGroup.add(eng)

    for (const sign of [-1, 1]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.13, 1.35), hullMid)
      pylon.position.set(-0.75, 0.18, sign * 0.78)
      pylon.rotation.x = sign * -0.48
      pylon.rotation.y = sign * 0.25
      hullGroup.add(pylon)

      const nac = buildFedNacelle(2.4, 0.175, 0xef4444, hullLight, hullDark, warpCyan, bussardRuby)
      nac.position.set(-0.98, 0.54, sign * 1.3)
      hullGroup.add(nac)
    }
  } else if (classId === 'defiant') {
    shieldRx = 2.15
    shieldRz = 1.65
    // Compact muscular armored arrowhead warship
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.12, 0.42, 24), hullLight)
    core.scale.set(1.38, 1, 1.02)
    hullGroup.add(core)

    const armorTop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.92, 0.22, 16), hullMid)
    armorTop.scale.set(1.35, 1, 0.85)
    armorTop.position.set(-0.08, 0.26, 0)
    hullGroup.add(armorTop)

    // Armored nose module with deflector & dual forward pulse cannon barrels
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.3, 0.64), hullMid)
    nose.position.set(1.22, -0.02, 0)
    hullGroup.add(nose)

    const defGlow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), deflectorCyan)
    defGlow.position.set(1.66, -0.02, 0)
    hullGroup.add(defGlow)

    for (const sign of [-1, 1]) {
      const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.55, 10), impulseOrange)
      cannon.rotation.z = Math.PI / 2
      cannon.position.set(1.42, 0.04, sign * 0.36)
      hullGroup.add(cannon)

      // Recessed heavy side nacelles
      const nac = buildFedNacelle(1.55, 0.19, 0x22d3ee, hullMid, hullDark, warpCyan, bussardCyan)
      nac.position.set(-0.22, -0.04, sign * 1.06)
      hullGroup.add(nac)

      const wingStrut = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.42), hullDark)
      wingStrut.position.set(-0.18, -0.04, sign * 0.82)
      hullGroup.add(wingStrut)
    }

    const tailImp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.72), warpCyan)
    tailImp.position.set(-1.35, 0.02, 0)
    hullGroup.add(tailImp)
  } else if (classId === 'intrepid') {
    shieldRx = 2.45
    shieldRz = 1.65
    const saucer = buildFedSaucer(1.48, 0.92, 0.3, hullLight, hullMid, bridgeLight, impulseOrange)
    saucer.position.set(0.88, 0.2, 0)
    hullGroup.add(saucer)

    const eng = buildFedEngineering(1.45, 0.32, hullMid, hullDark, deflectorCyan)
    eng.position.set(-0.32, -0.1, 0)
    hullGroup.add(eng)

    for (const sign of [-1, 1]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.95), hullMid)
      pylon.position.set(-0.66, 0.14, sign * 0.54)
      pylon.rotation.x = sign * -0.46
      hullGroup.add(pylon)

      const nac = buildFedNacelle(1.42, 0.135, 0x22d3ee, hullLight, hullDark, warpCyan, bussardCyan)
      nac.position.set(-0.92, 0.38, sign * 0.95)
      hullGroup.add(nac)
    }
  } else if (classId === 'akira') {
    shieldRx = 2.55
    shieldRz = 1.95
    const saucer = buildFedSaucer(1.22, 1.18, 0.3, hullLight, hullMid, bridgeLight, impulseOrange)
    saucer.position.set(0.82, 0.22, 0)
    hullGroup.add(saucer)

    // Twin catamaran booms + high dorsal rollbar torpedo pod + underslung nacelles
    for (const sign of [-1, 1]) {
      const boom = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.2, 0.28), hullMid)
      boom.position.set(-0.48, 0.18, sign * 0.88)
      boom.rotation.y = sign * -0.14
      hullGroup.add(boom)

      const rollPylon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.65, 0.12), hullDark)
      rollPylon.position.set(-0.98, 0.46, sign * 0.98)
      hullGroup.add(rollPylon)

      const nacPylon = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, 0.12), hullDark)
      nacPylon.position.set(-0.62, -0.12, sign * 0.98)
      hullGroup.add(nacPylon)

      const nac = buildFedNacelle(1.85, 0.145, 0xef4444, hullLight, hullDark, warpCyan, bussardRuby)
      nac.position.set(-0.82, -0.34, sign * 1.12)
      hullGroup.add(nac)
    }

    // Dorsal torpedo rollbar pod!
    const rollbar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 2.08), hullLight)
    rollbar.position.set(-0.98, 0.74, 0)
    hullGroup.add(rollbar)

    for (const zOff of [-0.35, 0, 0.35]) {
      const podTube = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), impulseOrange)
      podTube.position.set(-0.68, 0.74, zOff)
      hullGroup.add(podTube)
    }
  } else if (classId === 'prometheus') {
    shieldRx = 2.6
    shieldRz = 1.75
    // Angular multi-vector stealth wedge with 4 QUAD warp nacelles!
    const wedgeGeo = new THREE.ConeGeometry(1.12, 2.6, 4)
    wedgeGeo.rotateZ(-Math.PI / 2)
    wedgeGeo.rotateX(Math.PI / 4)
    wedgeGeo.scale(1, 0.34, 1.05)
    const wedge = new THREE.Mesh(wedgeGeo, hullLight)
    wedge.position.set(0.45, 0.16, 0)
    hullGroup.add(wedge)

    const eng = buildFedEngineering(1.5, 0.32, hullMid, hullDark, deflectorCyan)
    eng.position.set(-0.4, -0.05, 0)
    hullGroup.add(eng)

    // Quad Nacelles (upper & lower pairs!)
    for (const sign of [-1, 1]) {
      for (const ySign of [-1, 1]) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.95), hullDark)
        pylon.position.set(-0.72, ySign * 0.28, sign * 0.54)
        pylon.rotation.x = sign * ySign * -0.45
        hullGroup.add(pylon)

        const nac = buildFedNacelle(
          1.75,
          0.12,
          ySign > 0 ? 0x22d3ee : 0xef4444,
          hullLight,
          hullDark,
          warpCyan,
          ySign > 0 ? bussardCyan : bussardRuby
        )
        nac.position.set(-0.92, ySign * 0.52, sign * 0.96)
        hullGroup.add(nac)
      }
    }
  } else if (classId === 'klingon_bop') {
    shieldRx = 2.35
    shieldRz = 2.25
    const klingonMat = makeHullMat(0x4d7c0f, 0.52, 0.42)
    const klingonDark = makeHullMat(0x1a2e05, 0.6, 0.5)
    const disruptorGreen = makeGlowMat(0x4ade80, 2.5)
    const torpRed = makeGlowMat(0xef4444, 2.4)
    glowMaterials.push(disruptorGreen, torpRed)

    // Armored rear torso
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.46, 0.95), klingonDark)
    body.position.set(-0.55, 0.08, 0)
    hullGroup.add(body)

    // Long forward neck + bulbous torpedo head
    const neck = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 0.28), klingonMat)
    neck.position.set(0.55, 0.05, 0)
    hullGroup.add(neck)

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), klingonMat)
    head.scale.set(1.3, 0.65, 1.05)
    head.position.set(1.42, 0.04, 0)
    hullGroup.add(head)

    const noseTorp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), torpRed)
    noseTorp.position.set(1.94, 0.04, 0)
    hullGroup.add(noseTorp)

    // Iconic downward-angled Bird-of-Prey feathered wings + green wingtip cannons
    for (const sign of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 1.85), klingonMat)
      wing.position.set(-0.35, -0.18, sign * 1.25)
      wing.rotation.x = sign * 0.34
      wing.rotation.y = sign * -0.22
      hullGroup.add(wing)

      const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.72, 10), disruptorGreen)
      cannon.rotation.z = Math.PI / 2
      cannon.position.set(0.15, -0.46, sign * 2.08)
      hullGroup.add(cannon)
    }

    const imp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.56), impulseOrange)
    imp.position.set(-1.18, 0.1, 0)
    hullGroup.add(imp)
  } else if (classId === 'romulan_warbird') {
    shieldRx = 2.75
    shieldRz = 2.25
    const romMat = makeHullMat(0x059669, 0.55, 0.36)
    const romDark = makeHullMat(0x064e3b, 0.65, 0.44)
    const romGlow = makeGlowMat(0x34d399, 2.5)
    glowMaterials.push(romGlow)

    // Iconic double-hull hollow D'deridex Warbird wings!
    for (const yOff of [-0.36, 0.36]) {
      const wingArc = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.18, 12, 28, Math.PI * 1.45), romMat)
      wingArc.rotation.x = Math.PI / 2
      wingArc.rotation.z = -Math.PI * 0.725
      wingArc.scale.set(1.25, 1.05, 0.55)
      wingArc.position.set(-0.15, yOff, 0)
      hullGroup.add(wingArc)
    }

    // Forward sweeping avian beak + glowing green plasma launcher
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.45, 6), romMat)
    beak.rotation.z = -Math.PI / 2
    beak.scale.set(1, 0.7, 1.1)
    beak.position.set(1.55, 0.05, 0)
    hullGroup.add(beak)

    const beakGlow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), romGlow)
    beakGlow.position.set(2.24, 0.05, 0)
    hullGroup.add(beakGlow)

    // Glowing artificial quantum singularity core suspended inside the hollow wings!
    const singCore = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), deflectorCyan)
    singCore.position.set(0.1, 0, 0)
    hullGroup.add(singCore)

    // Outer warp pods connecting upper & lower crescent hulls
    for (const sign of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.75, 12), romDark)
      pod.rotation.z = Math.PI / 2
      pod.position.set(-0.55, 0, sign * 1.48)
      hullGroup.add(pod)

      const podGlow = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.38), romGlow)
      podGlow.position.set(-0.55, 0, sign * 1.48)
      hullGroup.add(podGlow)
    }
  } else if (classId === 'cardassian_galor') {
    shieldRx = 2.65
    shieldRz = 1.95
    const cardMat = makeHullMat(0xd97706, 0.58, 0.38)
    const cardDark = makeHullMat(0x78350f, 0.65, 0.45)
    const spiralGlow = makeGlowMat(0xfde047, 2.5)
    glowMaterials.push(spiralGlow)

    // Sweeping cobra-hood forward hull
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 0.32, 8), cardMat)
    hood.scale.set(1.45, 1, 1.45)
    hood.position.set(0.45, 0.05, 0)
    hullGroup.add(hood)

    const spine = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.36, 0.58), cardDark)
    spine.position.set(-0.35, 0.16, 0)
    hullGroup.add(spine)

    const noseSpiral = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), spiralGlow)
    noseSpiral.position.set(1.88, 0.08, 0)
    hullGroup.add(noseSpiral)

    for (const sign of [-1, 1]) {
      const flank = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.72), cardMat)
      flank.position.set(0.35, 0.05, sign * 1.38)
      flank.rotation.y = sign * -0.4
      hullGroup.add(flank)

      const node = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), impulseOrange)
      node.position.set(0.55, 0.08, sign * 1.65)
      hullGroup.add(node)
    }
  } else if (classId === 'dominion_bug') {
    shieldRx = 2.55
    shieldRz = 1.9
    const domMat = makeHullMat(0x64748b, 0.68, 0.32)
    const domDark = makeHullMat(0x312e81, 0.6, 0.38)
    const polaronGlow = makeGlowMat(0x818cf8, 2.6)
    glowMaterials.push(polaronGlow)

    // Armored scarab central hull
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.1, 18, 14), domMat)
    body.scale.set(1.55, 0.38, 1.05)
    hullGroup.add(body)

    const dorsal = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.36, 0.65), domDark)
    dorsal.position.set(-0.1, 0.24, 0)
    hullGroup.add(dorsal)

    // Twin forward pincer blades & polaron nose emitter
    for (const sign of [-1, 1]) {
      const pincer = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.16, 0.32), domMat)
      pincer.position.set(1.28, 0.02, sign * 0.42)
      pincer.rotation.y = sign * 0.26
      hullGroup.add(pincer)

      const wingEngine = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 1.35, 12), domDark)
      wingEngine.rotation.z = Math.PI / 2
      wingEngine.position.set(-0.75, 0.06, sign * 1.25)
      hullGroup.add(wingEngine)

      const wingGlow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), polaronGlow)
      wingGlow.position.set(-0.08, 0.06, sign * 1.25)
      hullGroup.add(wingGlow)
    }

    const noseCore = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), polaronGlow)
    noseCore.position.set(1.68, 0.04, 0)
    hullGroup.add(noseCore)
  } else if (classId === 'borg_cube') {
    isRotatingCube = true
    shieldRx = 2.45
    shieldRy = 2.45
    shieldRz = 2.45

    const borgHull = makeHullMat(0x1e293b, 0.72, 0.45)
    const borgGreen = makeGlowMat(0x4ade80, 2.8)
    glowMaterials.push(borgGreen)

    // Inner glowing emerald core visible through structural trenches
    const core = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.15, 2.15), borgGreen)
    hullGroup.add(core)

    // Outer armored cube shell subdivided with recessed grid blocks
    const outer = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.38, 2.38), borgHull)
    hullGroup.add(outer)

    // Glowing emerald wireframe cybernetic cage
    const cageGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.44, 2.44, 2.44))
    const cageMat = new THREE.LineBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.9 })
    hullGroup.add(new THREE.LineSegments(cageGeo, cageMat))

    // Cybernetic glowing green node clusters across all 6 faces
    const offsets = [-0.72, 0, 0.72]
    for (const a of offsets) {
      for (const b of offsets) {
        if ((a === 0 && b === 0) || Math.abs(a + b) > 1.2) {
          const node = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 2.46), borgGreen)
          node.position.set(a, b, 0)
          hullGroup.add(node)

          const node2 = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.22, 0.22), borgGreen)
          node2.position.set(0, a, b)
          hullGroup.add(node2)
        }
      }
    }
  } else if (classId === 'borg_sphere') {
    isRotatingCube = true
    shieldRx = 1.65
    shieldRy = 1.65
    shieldRz = 1.65

    const borgHull = makeHullMat(0x1e293b, 0.75, 0.4)
    const borgGreen = makeGlowMat(0x4ade80, 2.6)
    glowMaterials.push(borgGreen)

    const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(1.08, 1), borgHull)
    hullGroup.add(sphere)

    const lattice = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.13, 1),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, wireframe: true, transparent: true, opacity: 0.75 })
    )
    hullGroup.add(lattice)

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), borgGreen)
    core.position.set(0.85, 0, 0)
    hullGroup.add(core)
  }

  // ================= 3D TRANSLUCENT HEXAGONAL ENERGY SHIELD BUBBLE =================
  const shieldColor = FACTION_SHIELD_HEX[faction] ?? 0x38bdf8
  const shieldGeo = new THREE.SphereGeometry(1, 28, 20)
  shieldGeo.scale(shieldRx, shieldRy, shieldRz)
  const shieldMat = new THREE.MeshPhongMaterial({
    color: shieldColor,
    emissive: shieldColor,
    emissiveIntensity: 0.45,
    map: getHexShieldTexture(),
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat)
  root.add(shieldMesh)

  // ================= 3D TARGET LOCK RETICLE RING =================
  const ringGeo = new THREE.RingGeometry(Math.max(shieldRx, shieldRz) * 0.92, Math.max(shieldRx, shieldRz) * 1.03, 40)
  ringGeo.rotateX(-Math.PI / 2)
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const targetRing = new THREE.Mesh(ringGeo, ringMat)
  targetRing.position.y = -0.85
  targetRing.visible = false
  root.add(targetRing)

  return {
    root,
    hullGroup,
    shieldMesh,
    shieldMat,
    glowMaterials,
    targetRing,
    isRotatingCube,
  }
}
