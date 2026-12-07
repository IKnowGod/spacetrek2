import { useId, useMemo } from 'react'
import type { ShipClassId } from '../types/game'

interface StarshipSvgProps {
  classId: ShipClassId
  facing: 'up-right' | 'down-left'
  className?: string
  hullRatio?: number
  overcharged?: boolean
  reinforced?: boolean
  saucerSeparated?: boolean
}

type Pt3 = [number, number, number]
type Pt2 = [number, number]

function createProjector(facing: 'up-right' | 'down-left') {
  const cx = 170
  const cy = 122
  const dir = facing === 'up-right' ? 1 : -1

  return (u: number, v: number, z: number): Pt2 => [
    cx + dir * (u * 0.88 + v * 0.72),
    cy + dir * (-u * 0.44 + v * 0.36) - z * 0.92,
  ]
}

function ptsToPath(pts: Pt2[], closed = true): string {
  if (pts.length === 0) return ''
  const head = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  const body = pts
    .slice(1)
    .map((p) => `L ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join(' ')
  return closed ? `${head} ${body} Z` : `${head} ${body}`
}

function ellipse3D(
  proj: (u: number, v: number, z: number) => Pt2,
  u0: number,
  v0: number,
  ru: number,
  rv: number,
  z: number,
  segments = 28
): Pt2[] {
  const pts: Pt2[] = []
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2
    pts.push(proj(u0 + Math.cos(a) * ru, v0 + Math.sin(a) * rv, z))
  }
  return pts
}

function arc3D(
  proj: (u: number, v: number, z: number) => Pt2,
  u0: number,
  v0: number,
  ru: number,
  rv: number,
  z: number,
  startAngle: number,
  endAngle: number,
  segments = 16
): Pt2[] {
  const pts: Pt2[] = []
  for (let i = 0; i <= segments; i++) {
    const a = startAngle + (i / segments) * (endAngle - startAngle)
    pts.push(proj(u0 + Math.cos(a) * ru, v0 + Math.sin(a) * rv, z))
  }
  return pts
}

function poly3D(proj: (u: number, v: number, z: number) => Pt2, coords: Pt3[]): string {
  return ptsToPath(coords.map(([u, v, z]) => proj(u, v, z)))
}

interface NacelleSpec {
  uFront: number
  uBack: number
  v: number
  z: number
  width: number
  height: number
  bussardTone?: 'cyan' | 'ruby'
}

export function StarshipSvg({
  classId,
  facing,
  className = '',
  hullRatio = 1,
  overcharged = false,
  reinforced = false,
  saucerSeparated = false,
}: StarshipSvgProps) {
  const uid = useId().replace(/:/g, '')
  const isPlayerView = facing === 'up-right'

  // ================= SPECIAL ALIEN & BOSS 2.5D ISOMETRIC RENDERERS =================
  const alienRender = useMemo(() => {
    const proj = createProjector(facing)

    if (classId === 'borg_cube') {
      // Iconic 2.5D Isometric Borg Tactical Cube with glowing emerald conduits
      const s = 54
      const topFace = poly3D(proj, [
        [s, -s, s],
        [s, s, s],
        [-s, s, s],
        [-s, -s, s],
      ])
      const frontFace = poly3D(proj, [
        [s, -s, s],
        [s, s, s],
        [s, s, -s],
        [s, -s, -s],
      ])
      const sideSign = isPlayerView ? 1 : -1
      const sideFace = poly3D(proj, [
        [s, sideSign * s, s],
        [-s, sideSign * s, s],
        [-s, sideSign * s, -s],
        [s, sideSign * s, -s],
      ])

      // Cybernetic conduit lines across all 3 visible faces
      const gridLines: string[] = []
      const steps = [-36, -18, 0, 18, 36]
      for (const k of steps) {
        gridLines.push(ptsToPath([proj(k, -s, s), proj(k, s, s)], false))
        gridLines.push(ptsToPath([proj(-s, k, s), proj(s, k, s)], false))
        gridLines.push(ptsToPath([proj(s, k, -s), proj(s, k, s)], false))
        gridLines.push(ptsToPath([proj(s, -s, k), proj(s, s, k)], false))
        gridLines.push(ptsToPath([proj(k, sideSign * s, -s), proj(k, sideSign * s, s)], false))
        gridLines.push(ptsToPath([proj(-s, sideSign * s, k), proj(s, sideSign * s, k)], false))
      }

      const greenNodes: Pt2[] = [
        proj(24, -18, s + 1),
        proj(-18, 22, s + 1),
        proj(0, 0, s + 1),
        proj(s + 1, -22, 16),
        proj(s + 1, 18, -14),
        proj(s + 1, 0, 2),
        proj(18, sideSign * (s + 1), 20),
        proj(-22, sideSign * (s + 1), -12),
      ]
      return { kind: 'borg' as const, topFace, frontFace, sideFace, gridLines, greenNodes }
    }

    if (classId === 'klingon_bop') {
      // Klingon B'rel Bird-of-Prey: Swept feathered green wings, armored neck, bulbous torpedo head
      const bodyTop = poly3D(proj, [
        [18, -16, 12],
        [18, 16, 12],
        [-44, 24, 15],
        [-58, 0, 14],
        [-44, -24, 15],
      ])
      const neck = poly3D(proj, [
        [68, -6, 10],
        [68, 6, 10],
        [16, 10, 12],
        [16, -10, 12],
      ])
      const head = ptsToPath(ellipse3D(proj, 78, 0, 16, 14, 10, 18))
      const wingL = poly3D(proj, [
        [6, -14, 12],
        [-10, -86, -4],
        [-38, -76, -2],
        [-42, -18, 14],
      ])
      const wingR = poly3D(proj, [
        [6, 14, 12],
        [-10, 86, -4],
        [-38, 76, -2],
        [-42, 18, 14],
      ])
      const cannonL = proj(-10, -88, -4)
      const cannonR = proj(-10, 88, -4)
      const torpedoNose = proj(92, 0, 10)
      const impulse = proj(-58, 0, 13)
      return {
        kind: 'klingon' as const,
        bodyTop,
        neck,
        head,
        wingL,
        wingR,
        cannonL,
        cannonR,
        torpedoNose,
        impulse,
      }
    }

    if (classId === 'romulan_warbird') {
      // Romulan D'deridex Warbird: Iconic twin-hull emerald crescent with hollow core
      const lowerHull = poly3D(proj, [
        [82, 0, -4],
        [24, 62, -6],
        [-54, 72, -4],
        [-72, 26, -4],
        [-38, 0, -4],
        [-72, -26, -4],
        [-54, -72, -4],
        [24, -62, -6],
      ])
      const upperHull = poly3D(proj, [
        [86, 0, 18],
        [26, 66, 20],
        [-56, 76, 18],
        [-74, 28, 16],
        [-32, 0, 18],
        [-74, -28, 16],
        [-56, -76, 18],
        [26, -66, 20],
      ])
      const hollowCut = poly3D(proj, [
        [36, 0, 19],
        [-4, 34, 19],
        [-44, 26, 18],
        [-24, 0, 18],
        [-44, -26, 18],
        [-4, -34, 19],
      ])
      const beakGlow = proj(88, 0, 11)
      const coreGlow = proj(10, 0, 7)
      const nacelleL = proj(-52, -74, 8)
      const nacelleR = proj(-52, 74, 8)
      return {
        kind: 'romulan' as const,
        lowerHull,
        upperHull,
        hollowCut,
        beakGlow,
        coreGlow,
        nacelleL,
        nacelleR,
      }
    }

    if (classId === 'cardassian_galor') {
      // Cardassian Galor Cruiser: Golden-ochre cobra hood & swept compressor nose
      const hood = poly3D(proj, [
        [84, 0, 10],
        [54, 22, 12],
        [22, 68, 10],
        [-10, 56, 12],
        [-22, 24, 14],
        [-76, 14, 10],
        [-84, 0, 10],
        [-76, -14, 10],
        [-22, -24, 14],
        [-10, -56, 12],
        [22, -68, 10],
        [54, -22, 12],
      ])
      const ridge = poly3D(proj, [
        [68, 0, 16],
        [26, 26, 17],
        [-16, 16, 18],
        [-64, 7, 14],
        [-64, -7, 14],
        [-16, -16, 18],
        [26, -26, 17],
      ])
      const emitterNose = proj(85, 0, 11)
      const wingNodeL = proj(14, -56, 12)
      const wingNodeR = proj(14, 56, 12)
      return { kind: 'cardassian' as const, hood, ridge, emitterNose, wingNodeL, wingNodeR }
    }

    if (classId === 'dominion_bug') {
      // Dominion Jem'Hadar Battleship: Armored gunmetal violet scarab warship
      const hull = poly3D(proj, [
        [88, 0, 12],
        [52, 26, 14],
        [10, 62, 10],
        [-48, 56, 14],
        [-72, 24, 12],
        [-60, 0, 10],
        [-72, -24, 12],
        [-48, -56, 14],
        [10, -62, 10],
        [52, -26, 14],
      ])
      const spine = poly3D(proj, [
        [72, 0, 18],
        [18, 22, 20],
        [-42, 18, 19],
        [-58, 0, 16],
        [-42, -18, 19],
        [18, -22, 20],
      ])
      const noseEmitter = proj(88, 0, 12)
      const wingPodL = proj(-36, -54, 14)
      const wingPodR = proj(-36, 54, 14)
      return { kind: 'dominion' as const, hull, spine, noseEmitter, wingPodL, wingPodR }
    }

    return null
  }, [classId, facing, isPlayerView])

  // ================= PLAYABLE FEDERATION STARSHIP GEOMETRY =================
  const geometry = useMemo(() => {
    if (alienRender) return null
    const proj = createProjector(facing)

    const buildNacelle = (n: NacelleSpec, key: string) => {
      const hw = n.width * 0.5
      const hh = n.height * 0.5
      const uTip = n.uFront + 9
      const uTail = n.uBack - 5

      const topPoly = poly3D(proj, [
        [n.uFront, n.v - hw, n.z + hh],
        [n.uFront, n.v + hw, n.z + hh],
        [n.uBack, n.v + hw * 0.85, n.z + hh * 0.9],
        [uTail, n.v, n.z + hh * 0.6],
        [n.uBack, n.v - hw * 0.85, n.z + hh * 0.9],
      ])

      const sideSign = isPlayerView ? 1 : -1
      const sideV = n.v + sideSign * hw
      const sidePoly = poly3D(proj, [
        [n.uFront, sideV, n.z + hh],
        [n.uBack, n.v + sideSign * hw * 0.85, n.z + hh * 0.9],
        [uTail, n.v, n.z - hh * 0.3],
        [n.uBack, n.v + sideSign * hw * 0.85, n.z - hh],
        [n.uFront, sideV, n.z - hh],
      ])

      const grilleStart = n.uFront - 12
      const grilleEnd = n.uBack + 9
      const grillePoly = poly3D(proj, [
        [grilleStart, sideV + sideSign * 0.5, n.z + hh * 0.45],
        [grilleEnd, n.v + sideSign * hw * 0.88, n.z + hh * 0.35],
        [grilleEnd, n.v + sideSign * hw * 0.88, n.z - hh * 0.35],
        [grilleStart, sideV + sideSign * 0.5, n.z - hh * 0.45],
      ])

      const topVent = poly3D(proj, [
        [grilleStart, n.v - hw * 0.25, n.z + hh + 0.5],
        [grilleStart, n.v + hw * 0.25, n.z + hh + 0.5],
        [grilleEnd, n.v + hw * 0.2, n.z + hh * 0.95],
        [grilleEnd, n.v - hw * 0.2, n.z + hh * 0.95],
      ])

      const bussardCenter = proj(uTip - 4, n.v, n.z)
      const bussardCap = poly3D(proj, [
        [n.uFront + 1, n.v - hw * 0.92, n.z + hh * 0.88],
        [uTip, n.v, n.z + hh * 0.3],
        [n.uFront + 1, n.v + hw * 0.92, n.z + hh * 0.88],
        [n.uFront + 1, n.v + hw * 0.92, n.z - hh * 0.75],
        [uTip, n.v, n.z - hh * 0.4],
        [n.uFront + 1, n.v - hw * 0.92, n.z - hh * 0.75],
      ])

      const exhaustPt = proj(uTail - 2, n.v, n.z)

      return {
        key,
        topPoly,
        sidePoly,
        grillePoly,
        topVent,
        bussardCap,
        bussardCenter,
        exhaustPt,
        bussardTone: n.bussardTone ?? 'cyan',
      }
    }

    const buildSaucer = (
      u0: number,
      ru: number,
      rv: number,
      z: number,
      thickness: number,
      style: 'circle' | 'oval' | 'arrowhead' | 'wedge'
    ) => {
      let topPts: Pt2[]
      let botPts: Pt2[]

      if (style === 'arrowhead') {
        const shape = (zz: number) =>
          [
            [u0 + ru * 1.15, 0, zz],
            [u0 + ru * 0.68, rv * 0.62, zz],
            [u0 + ru * 0.05, rv * 1.0, zz],
            [u0 - ru * 0.55, rv * 0.88, zz],
            [u0 - ru * 0.95, rv * 0.42, zz],
            [u0 - ru * 0.95, -rv * 0.42, zz],
            [u0 - ru * 0.55, -rv * 0.88, zz],
            [u0 + ru * 0.05, -rv * 1.0, zz],
            [u0 + ru * 0.68, -rv * 0.62, zz],
          ].map(([u, v, zVal]) => proj(u, v, zVal))
        topPts = shape(z)
        botPts = shape(z - thickness)
      } else if (style === 'wedge') {
        const shape = (zz: number) =>
          [
            [u0 + ru * 1.25, 0, zz],
            [u0 + ru * 0.55, rv * 0.48, zz],
            [u0 - ru * 0.35, rv * 0.98, zz],
            [u0 - ru * 0.92, rv * 0.72, zz],
            [u0 - ru * 0.75, 0, zz],
            [u0 - ru * 0.92, -rv * 0.72, zz],
            [u0 - ru * 0.35, -rv * 0.98, zz],
            [u0 + ru * 0.55, -rv * 0.48, zz],
          ].map(([u, v, zVal]) => proj(u, v, zVal))
        topPts = shape(z)
        botPts = shape(z - thickness)
      } else {
        topPts = ellipse3D(proj, u0, 0, ru, rv, z, 30)
        botPts = ellipse3D(proj, u0, 0, ru * 1.01, rv * 1.01, z - thickness, 30)
      }

      const innerRing = ellipse3D(proj, u0 - ru * 0.05, 0, ru * 0.58, rv * 0.58, z + 1.5, 22)
      const bridgeRing = ellipse3D(proj, u0 - ru * 0.06, 0, ru * 0.24, rv * 0.24, z + 4.5, 16)
      const phaserArc = arc3D(proj, u0, 0, ru * 0.82, rv * 0.82, z + 1, -1.15, 1.15, 18)
      const impulseL = proj(u0 - ru * 0.88, -rv * 0.28, z - 0.5)
      const impulseR = proj(u0 - ru * 0.88, rv * 0.28, z - 0.5)
      const bridgePt = proj(u0 - ru * 0.06, 0, z + 6.5)

      return {
        topPath: ptsToPath(topPts),
        botPath: ptsToPath(botPts),
        innerRingPath: ptsToPath(innerRing),
        bridgeRingPath: ptsToPath(bridgeRing),
        phaserPath: ptsToPath(phaserArc, false),
        impulseL,
        impulseR,
        bridgePt,
      }
    }

    const buildEngineering = (
      uFront: number,
      uBack: number,
      halfW: number,
      zTop: number,
      zBot: number
    ) => {
      const top = poly3D(proj, [
        [uFront, -halfW * 0.78, zTop],
        [uFront, halfW * 0.78, zTop],
        [uBack + 12, halfW * 0.62, zTop - 2],
        [uBack, 0, zTop - 5],
        [uBack + 12, -halfW * 0.62, zTop - 2],
      ])
      const sideSign = isPlayerView ? 1 : -1
      const flank = poly3D(proj, [
        [uFront, sideSign * halfW * 0.78, zTop],
        [uBack + 12, sideSign * halfW * 0.62, zTop - 2],
        [uBack, 0, zTop - 5],
        [uBack + 12, sideSign * halfW * 0.48, zBot],
        [uFront, sideSign * halfW * 0.68, zBot],
      ])
      const neck = poly3D(proj, [
        [uFront + 18, -halfW * 0.42, zTop + 13],
        [uFront + 18, halfW * 0.42, zTop + 13],
        [uFront - 10, halfW * 0.36, zTop + 1],
        [uFront - 10, -halfW * 0.36, zTop + 1],
      ])
      const deflectorPt = proj(uFront + 2, 0, (zTop + zBot) * 0.5)
      const aftShuttlePt = proj(uBack - 1, 0, zTop - 3)
      return { top, flank, neck, deflectorPt, aftShuttlePt }
    }

    const buildPylon = (u1: number, v1: number, z1: number, u2: number, v2: number, z2: number, thick = 11) =>
      poly3D(proj, [
        [u1 + thick * 0.5, v1, z1],
        [u2 + thick * 0.45, v2, z2],
        [u2 - thick * 0.55, v2, z2 - 2],
        [u1 - thick * 0.5, v1, z1 - 2],
      ])

    if (classId === 'defiant') {
      const saucer = buildSaucer(16, 62, 54, 10, 9, 'arrowhead')
      const nacelles = [
        buildNacelle({ uFront: 24, uBack: -46, v: -46, z: 7, width: 15, height: 11, bussardTone: 'cyan' }, 'port'),
        buildNacelle({ uFront: 24, uBack: -46, v: 46, z: 7, width: 15, height: 11, bussardTone: 'cyan' }, 'stbd'),
      ]
      const noseCannonL = proj(76, -11, 10)
      const noseCannonR = proj(76, 11, 10)
      const deflectorPt = proj(84, 0, 7)
      return {
        saucer,
        engineering: null,
        nacelles,
        pylons: [
          buildPylon(-6, -28, 8, -12, -44, 7, 26),
          buildPylon(-6, 28, 8, -12, 44, 7, 26),
        ],
        extras: { noseCannonL, noseCannonR, deflectorPt },
      }
    }

    if (classId === 'odyssey') {
      const uShift = saucerSeparated ? 14 : 0
      const saucer = buildSaucer(46 + uShift, 58, 56, 20, 8, 'oval')
      const engineering = buildEngineering(16, -68, 22, 5, -9)
      const nacelles = [
        buildNacelle({ uFront: 8, uBack: -96, v: -56, z: 24, width: 14, height: 12, bussardTone: 'ruby' }, 'port'),
        buildNacelle({ uFront: 8, uBack: -96, v: 56, z: 24, width: 14, height: 12, bussardTone: 'ruby' }, 'stbd'),
      ]
      const pylons = [
        buildPylon(-26, -15, 2, -48, -54, 21, 15),
        buildPylon(-26, 15, 2, -48, 54, 21, 15),
      ]
      return { saucer, engineering, nacelles, pylons, extras: {} }
    }

    if (classId === 'intrepid') {
      const saucer = buildSaucer(38, 58, 44, 15, 7, 'arrowhead')
      const engineering = buildEngineering(6, -54, 16, 5, -6)
      const nacelles = [
        buildNacelle({ uFront: -14, uBack: -76, v: -46, z: 18, width: 11, height: 9, bussardTone: 'cyan' }, 'port'),
        buildNacelle({ uFront: -14, uBack: -76, v: 46, z: 18, width: 11, height: 9, bussardTone: 'cyan' }, 'stbd'),
      ]
      const pylons = [
        buildPylon(-24, -12, 3, -44, -44, 16, 11),
        buildPylon(-24, 12, 3, -44, 44, 16, 11),
      ]
      return { saucer, engineering, nacelles, pylons, extras: {} }
    }

    if (classId === 'akira') {
      const saucer = buildSaucer(34, 48, 48, 16, 7, 'circle')
      const nacelles = [
        buildNacelle({ uFront: -4, uBack: -82, v: -50, z: -2, width: 13, height: 10, bussardTone: 'ruby' }, 'port'),
        buildNacelle({ uFront: -4, uBack: -82, v: 50, z: -2, width: 13, height: 10, bussardTone: 'ruby' }, 'stbd'),
      ]
      const boomL = poly3D(proj, [
        [8, -32, 13],
        [-58, -44, 13],
        [-64, -34, 10],
        [4, -22, 10],
      ])
      const boomR = poly3D(proj, [
        [8, 32, 13],
        [-58, 44, 13],
        [-64, 34, 10],
        [4, 22, 10],
      ])
      const rollbar = poly3D(proj, [
        [-42, -44, 26],
        [-42, 44, 26],
        [-58, 44, 26],
        [-58, -44, 26],
      ])
      const podCenter = proj(-50, 0, 27)
      const pylons = [
        buildPylon(-26, -38, 11, -36, -48, 0, 12),
        buildPylon(-26, 38, 11, -36, 48, 0, 12),
        buildPylon(-48, -40, 13, -48, -42, 26, 9),
        buildPylon(-48, 40, 13, -48, 42, 26, 9),
      ]
      return {
        saucer,
        engineering: null,
        nacelles,
        pylons,
        extras: { boomL, boomR, rollbar, podCenter },
      }
    }

    if (classId === 'prometheus') {
      const saucer = buildSaucer(32, 62, 44, 15, 8, 'wedge')
      const engineering = buildEngineering(10, -56, 18, 6, -5)
      const nacelles = [
        buildNacelle({ uFront: -10, uBack: -84, v: -44, z: 24, width: 10, height: 8, bussardTone: 'cyan' }, 'port-up'),
        buildNacelle({ uFront: -10, uBack: -84, v: 44, z: 24, width: 10, height: 8, bussardTone: 'cyan' }, 'stbd-up'),
        buildNacelle({ uFront: -14, uBack: -80, v: -42, z: -8, width: 10, height: 8, bussardTone: 'ruby' }, 'port-lo'),
        buildNacelle({ uFront: -14, uBack: -80, v: 42, z: -8, width: 10, height: 8, bussardTone: 'ruby' }, 'stbd-lo'),
      ]
      const pylons = [
        buildPylon(-28, -14, 7, -46, -42, 22, 10),
        buildPylon(-28, 14, 7, -46, 42, 22, 10),
        buildPylon(-28, -14, 1, -46, -40, -7, 10),
        buildPylon(-28, 14, 1, -46, 40, -7, 10),
      ]
      return { saucer, engineering, nacelles, pylons, extras: {} }
    }

    // Default: Sovereign
    const saucer = buildSaucer(44, 54, 48, 17, 7, 'oval')
    const engineering = buildEngineering(14, -62, 18, 4, -8)
    const nacelles = [
      buildNacelle({ uFront: 2, uBack: -90, v: -48, z: 22, width: 12, height: 10, bussardTone: 'ruby' }, 'port'),
      buildNacelle({ uFront: 2, uBack: -90, v: 48, z: 22, width: 12, height: 10, bussardTone: 'ruby' }, 'stbd'),
    ]
    const pylons = [
      buildPylon(-26, -13, 1, -48, -46, 20, 12),
      buildPylon(-26, 13, 1, -48, 46, 20, 12),
    ]
    return { saucer, engineering, nacelles, pylons, extras: {} }
  }, [alienRender, classId, facing, isPlayerView, saucerSeparated])

  // Render Alien / Boss Warship SVG
  if (alienRender) {
    return (
      <svg
        viewBox="0 0 340 240"
        className={`h-full w-full overflow-visible drop-shadow-[0_14px_24px_rgba(0,0,0,0.8)] ${className}`}
        role="img"
        aria-label={`${classId} hostile warship`}
      >
        <defs>
          <filter id={`glow-alien-${uid}`} x="-45%" y="-45%" width="190%" height="190%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id={`klingon-hull-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#65a30d" />
            <stop offset="55%" stopColor="#3f6212" />
            <stop offset="100%" stopColor="#1a2e05" />
          </linearGradient>
          <linearGradient id={`romulan-hull-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="50%" stopColor="#047857" />
            <stop offset="100%" stopColor="#064e3b" />
          </linearGradient>
          <linearGradient id={`cardassian-hull-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="55%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#451a03" />
          </linearGradient>
          <linearGradient id={`dominion-hull-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="55%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e1b4b" />
          </linearGradient>
        </defs>

        <ellipse
          cx="170"
          cy="158"
          rx="86"
          ry="34"
          transform="rotate(-14 170 158)"
          fill="rgba(2, 6, 23, 0.5)"
        />

        {alienRender.kind === 'borg' && (
          <g>
            <path d={alienRender.sideFace} fill="#0f172a" stroke="#22c55e" strokeWidth="1.2" />
            <path d={alienRender.frontFace} fill="#1e293b" stroke="#4ade80" strokeWidth="1.3" />
            <path d={alienRender.topFace} fill="#334155" stroke="#86efac" strokeWidth="1.4" />
            {alienRender.gridLines.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="none"
                stroke="#22c55e"
                strokeWidth="0.9"
                strokeOpacity={idx % 2 === 0 ? 0.55 : 0.3}
              />
            ))}
            {alienRender.greenNodes.map((pt, idx) => (
              <circle
                key={idx}
                cx={pt[0]}
                cy={pt[1]}
                r={idx % 3 === 0 ? 5.2 : 3.2}
                fill="#4ade80"
                filter={`url(#glow-alien-${uid})`}
                className="animate-nacelle"
              />
            ))}
          </g>
        )}

        {alienRender.kind === 'klingon' && (
          <g>
            <path d={alienRender.wingL} fill={`url(#klingon-hull-${uid})`} stroke="#a3e635" strokeWidth="0.9" />
            <path d={alienRender.wingR} fill={`url(#klingon-hull-${uid})`} stroke="#a3e635" strokeWidth="0.9" />
            <path d={alienRender.bodyTop} fill="#365314" stroke="#84cc16" strokeWidth="1" />
            <path d={alienRender.neck} fill="#4d7c0f" stroke="#a3e635" strokeWidth="0.9" />
            <path d={alienRender.head} fill={`url(#klingon-hull-${uid})`} stroke="#bef264" strokeWidth="1" />
            <circle cx={alienRender.cannonL[0]} cy={alienRender.cannonL[1]} r="4.5" fill="#4ade80" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            <circle cx={alienRender.cannonR[0]} cy={alienRender.cannonR[1]} r="4.5" fill="#4ade80" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            <circle cx={alienRender.torpedoNose[0]} cy={alienRender.torpedoNose[1]} r={overcharged ? 6 : 4.2} fill="#ef4444" filter={`url(#glow-alien-${uid})`} />
            <circle cx={alienRender.impulse[0]} cy={alienRender.impulse[1]} r="4.2" fill="#f97316" filter={`url(#glow-alien-${uid})`} />
          </g>
        )}

        {alienRender.kind === 'romulan' && (
          <g>
            <path d={alienRender.lowerHull} fill="#064e3b" stroke="#10b981" strokeWidth="1" />
            <path d={alienRender.upperHull} fill={`url(#romulan-hull-${uid})`} stroke="#6ee7b7" strokeWidth="1.1" />
            <path d={alienRender.hollowCut} fill="#020617" fillOpacity="0.72" stroke="#10b981" strokeWidth="0.8" />
            <circle cx={alienRender.beakGlow[0]} cy={alienRender.beakGlow[1]} r={overcharged ? 7.5 : 5} fill="#4ade80" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            <circle cx={alienRender.coreGlow[0]} cy={alienRender.coreGlow[1]} r="5.5" fill="#22d3ee" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            <circle cx={alienRender.nacelleL[0]} cy={alienRender.nacelleL[1]} r="4.5" fill="#34d399" filter={`url(#glow-alien-${uid})`} />
            <circle cx={alienRender.nacelleR[0]} cy={alienRender.nacelleR[1]} r="4.5" fill="#34d399" filter={`url(#glow-alien-${uid})`} />
          </g>
        )}

        {alienRender.kind === 'cardassian' && (
          <g>
            <path d={alienRender.hood} fill={`url(#cardassian-hull-${uid})`} stroke="#fcd34d" strokeWidth="1" />
            <path d={alienRender.ridge} fill="#92400e" stroke="#fde68a" strokeWidth="0.9" />
            <circle cx={alienRender.emitterNose[0]} cy={alienRender.emitterNose[1]} r={overcharged ? 7.5 : 5.2} fill="#fde047" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            <circle cx={alienRender.wingNodeL[0]} cy={alienRender.wingNodeL[1]} r="3.8" fill="#fb923c" filter={`url(#glow-alien-${uid})`} />
            <circle cx={alienRender.wingNodeR[0]} cy={alienRender.wingNodeR[1]} r="3.8" fill="#fb923c" filter={`url(#glow-alien-${uid})`} />
          </g>
        )}

        {alienRender.kind === 'dominion' && (
          <g>
            <path d={alienRender.hull} fill={`url(#dominion-hull-${uid})`} stroke="#a5b4fc" strokeWidth="1" />
            <path d={alienRender.spine} fill="#312e81" stroke="#c7d2fe" strokeWidth="0.9" />
            <circle cx={alienRender.noseEmitter[0]} cy={alienRender.noseEmitter[1]} r={overcharged ? 7.5 : 5.5} fill="#818cf8" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            <circle cx={alienRender.wingPodL[0]} cy={alienRender.wingPodL[1]} r="4.8" fill="#a78bfa" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            <circle cx={alienRender.wingPodR[0]} cy={alienRender.wingPodR[1]} r="4.8" fill="#a78bfa" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
          </g>
        )}

        {hullRatio > 0 && hullRatio < 0.35 && (
          <g className="animate-pulse">
            <circle cx="176" cy="116" r="6" fill="#ef4444" opacity="0.9" filter={`url(#glow-alien-${uid})`} />
            <circle cx="154" cy="128" r="4" fill="#fbbf24" opacity="0.95" filter={`url(#glow-alien-${uid})`} />
          </g>
        )}
      </svg>
    )
  }

  if (!geometry) return null

  const farNacelles = geometry.nacelles.filter((n) =>
    isPlayerView ? n.key.startsWith('port') : n.key.startsWith('stbd')
  )
  const nearNacelles = geometry.nacelles.filter((n) =>
    isPlayerView ? n.key.startsWith('stbd') : n.key.startsWith('port')
  )

  const renderNacelle = (n: (typeof geometry.nacelles)[number]) => (
    <g key={n.key}>
      <path d={n.sidePoly} fill={`url(#hull-dark-${uid})`} stroke="#334155" strokeWidth="0.8" />
      <path d={n.topPoly} fill={`url(#hull-light-${uid})`} stroke="#94a3b8" strokeWidth="0.7" />
      <path
        d={n.grillePoly}
        fill={`url(#warp-glow-${uid})`}
        filter={`url(#glow-cyan-${uid})`}
        className="animate-nacelle"
      />
      <path d={n.topVent} fill="#38bdf8" opacity="0.65" className="animate-nacelle" />
      <path
        d={n.bussardCap}
        fill={n.bussardTone === 'ruby' ? `url(#bussard-ruby-${uid})` : `url(#bussard-cyan-${uid})`}
        filter={`url(#glow-bussard-${uid})`}
      />
      <circle
        cx={n.bussardCenter[0]}
        cy={n.bussardCenter[1]}
        r="3.2"
        fill={n.bussardTone === 'ruby' ? '#fca5a5' : '#bae6fd'}
        opacity="0.85"
      />
      {isPlayerView && (
        <circle
          cx={n.exhaustPt[0]}
          cy={n.exhaustPt[1]}
          r="5"
          fill="#38bdf8"
          opacity="0.72"
          filter={`url(#glow-cyan-${uid})`}
          className="animate-nacelle"
        />
      )}
    </g>
  )

  const renderSaucerGroup = () => (
    <g>
      <path d={geometry.saucer.botPath} fill={`url(#hull-dark-${uid})`} stroke="#1e293b" strokeWidth="1" />
      <path
        d={geometry.saucer.topPath}
        fill={`url(#hull-light-${uid})`}
        stroke={reinforced ? '#fbbf24' : '#cbd5e1'}
        strokeWidth={reinforced ? '1.6' : '0.9'}
      />
      <path
        d={geometry.saucer.innerRingPath}
        fill="none"
        stroke="#64748b"
        strokeWidth="0.85"
        strokeOpacity="0.65"
      />
      {reinforced && (
        <path
          d={geometry.saucer.topPath}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2.4"
          strokeDasharray="6 4"
          opacity="0.75"
          filter={`url(#glow-amber-${uid})`}
        />
      )}
      <path
        d={geometry.saucer.phaserPath}
        fill="none"
        stroke={overcharged ? '#fb923c' : '#475569'}
        strokeWidth={overcharged ? '3.2' : '1.9'}
        strokeLinecap="round"
        filter={overcharged ? `url(#glow-amber-${uid})` : undefined}
      />
      <path
        d={geometry.saucer.bridgeRingPath}
        fill={`url(#hull-mid-${uid})`}
        stroke="#e2e8f0"
        strokeWidth="0.8"
      />
      <circle
        cx={geometry.saucer.bridgePt[0]}
        cy={geometry.saucer.bridgePt[1]}
        r="3.2"
        fill="#e0f2fe"
        opacity="0.92"
      />
      <circle
        cx={geometry.saucer.impulseL[0]}
        cy={geometry.saucer.impulseL[1]}
        r={isPlayerView ? 4.4 : 2.6}
        fill={classId === 'defiant' || classId === 'prometheus' ? '#38bdf8' : '#f97316'}
        filter={`url(#glow-amber-${uid})`}
        className="animate-nacelle"
      />
      <circle
        cx={geometry.saucer.impulseR[0]}
        cy={geometry.saucer.impulseR[1]}
        r={isPlayerView ? 4.4 : 2.6}
        fill={classId === 'defiant' || classId === 'prometheus' ? '#38bdf8' : '#f97316'}
        filter={`url(#glow-amber-${uid})`}
        className="animate-nacelle"
      />
    </g>
  )

  const renderEngineeringGroup = () => {
    if (!geometry.engineering) return null
    const eng = geometry.engineering
    return (
      <g>
        <path d={eng.flank} fill={`url(#hull-dark-${uid})`} stroke="#334155" strokeWidth="0.85" />
        <path d={eng.top} fill={`url(#hull-mid-${uid})`} stroke="#94a3b8" strokeWidth="0.8" />
        <path d={eng.neck} fill={`url(#hull-mid-${uid})`} stroke="#64748b" strokeWidth="0.8" />
        <ellipse
          cx={eng.deflectorPt[0]}
          cy={eng.deflectorPt[1]}
          rx={isPlayerView ? 3.5 : 8.5}
          ry={isPlayerView ? 2.5 : 5.4}
          fill={`url(#deflector-${uid})`}
          filter={`url(#glow-cyan-${uid})`}
          opacity={isPlayerView ? 0.55 : 0.96}
          className="animate-nacelle"
        />
        {isPlayerView && (
          <circle cx={eng.aftShuttlePt[0]} cy={eng.aftShuttlePt[1]} r="3" fill="#fbbf24" opacity="0.8" />
        )}
      </g>
    )
  }

  return (
    <svg
      viewBox="0 0 340 240"
      className={`h-full w-full overflow-visible drop-shadow-[0_14px_24px_rgba(0,0,0,0.75)] ${className}`}
      role="img"
      aria-label={`${classId} class starship`}
    >
      <defs>
        <linearGradient id={`hull-light-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="48%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
        <linearGradient id={`hull-mid-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="60%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id={`hull-dark-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={`warp-glow-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="45%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <radialGradient id={`bussard-cyan-${uid}`} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0369a1" />
        </radialGradient>
        <radialGradient id={`bussard-ruby-${uid}`} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#991b1b" />
        </radialGradient>
        <radialGradient id={`deflector-${uid}`} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#0369a1" />
        </radialGradient>
        <filter id={`glow-cyan-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`glow-bussard-${uid}`} x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`glow-amber-${uid}`} x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur stdDeviation="2.8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse
        cx="170"
        cy="152"
        rx="88"
        ry="34"
        transform="rotate(-14 170 152)"
        fill="rgba(2, 6, 23, 0.45)"
      />

      {farNacelles.map(renderNacelle)}

      <g>
        {geometry.pylons.map((d, idx) => (
          <path key={idx} d={d} fill={`url(#hull-mid-${uid})`} stroke="#475569" strokeWidth="0.8" />
        ))}
      </g>

      {geometry.extras.boomL && (
        <g>
          <path d={geometry.extras.boomL} fill={`url(#hull-mid-${uid})`} stroke="#64748b" strokeWidth="0.8" />
          <path d={geometry.extras.boomR} fill={`url(#hull-mid-${uid})`} stroke="#64748b" strokeWidth="0.8" />
        </g>
      )}

      {isPlayerView ? (
        <>
          {renderSaucerGroup()}
          {renderEngineeringGroup()}
        </>
      ) : (
        <>
          {renderEngineeringGroup()}
          {renderSaucerGroup()}
        </>
      )}

      {geometry.extras.rollbar && (
        <g>
          <path d={geometry.extras.rollbar} fill={`url(#hull-light-${uid})`} stroke="#94a3b8" strokeWidth="0.9" />
          {geometry.extras.podCenter && (
            <circle
              cx={geometry.extras.podCenter[0]}
              cy={geometry.extras.podCenter[1]}
              r="5"
              fill="#f97316"
              filter={`url(#glow-amber-${uid})`}
              opacity="0.9"
            />
          )}
        </g>
      )}

      {geometry.extras.noseCannonL && geometry.extras.noseCannonR && (
        <g>
          <circle
            cx={geometry.extras.noseCannonL[0]}
            cy={geometry.extras.noseCannonL[1]}
            r={overcharged ? 4.2 : 2.6}
            fill="#fb923c"
            filter={`url(#glow-amber-${uid})`}
          />
          <circle
            cx={geometry.extras.noseCannonR[0]}
            cy={geometry.extras.noseCannonR[1]}
            r={overcharged ? 4.2 : 2.6}
            fill="#fb923c"
            filter={`url(#glow-amber-${uid})`}
          />
          {geometry.extras.deflectorPt && (
            <circle
              cx={geometry.extras.deflectorPt[0]}
              cy={geometry.extras.deflectorPt[1]}
              r="3.8"
              fill="#38bdf8"
              filter={`url(#glow-cyan-${uid})`}
            />
          )}
        </g>
      )}

      {nearNacelles.map(renderNacelle)}

      {hullRatio > 0 && hullRatio < 0.35 && (
        <g className="animate-pulse">
          <circle
            cx={geometry.saucer.bridgePt[0] + 12}
            cy={geometry.saucer.bridgePt[1] + 8}
            r="5"
            fill="#ef4444"
            opacity="0.85"
            filter={`url(#glow-amber-${uid})`}
          />
          <circle
            cx={geometry.saucer.bridgePt[0] - 18}
            cy={geometry.saucer.bridgePt[1] + 14}
            r="3.5"
            fill="#fbbf24"
            opacity="0.9"
            filter={`url(#glow-amber-${uid})`}
          />
        </g>
      )}
    </svg>
  )
}
