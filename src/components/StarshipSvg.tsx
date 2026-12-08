import { useId, useMemo } from 'react'
import type { ShipClassId, SubsystemHealthMap } from '../types/game'

interface StarshipSvgProps {
  classId: ShipClassId
  facing: 'up-right' | 'down-left'
  className?: string
  hullRatio?: number
  subsystems?: SubsystemHealthMap
  overcharged?: boolean
  reinforced?: boolean
  corvetteDetached?: boolean
}

function ShipDamageOverlay({
  hullRatio,
  subsystems,
  facing,
}: {
  hullRatio: number
  subsystems?: SubsystemHealthMap
  facing: 'up-right' | 'down-left'
}) {
  const dir = facing === 'up-right' ? 1 : -1
  const wepBad = subsystems && subsystems.weapons < 50
  const shdBad = subsystems && subsystems.shields < 50
  const engBad = subsystems && subsystems.engines < 50
  const coreBad = subsystems && subsystems.reactor < 50
  const hasAnyDamage = hullRatio < 0.8 || wepBad || shdBad || engBad || coreBad
  if (!hasAnyDamage || hullRatio <= 0) return null

  return (
    <g pointerEvents="none">
      {/* Stage 1 (<80% Hull): Charred blast scorches & hull armor fractures */}
      {hullRatio < 0.8 && (
        <g opacity="0.85">
          <ellipse cx={210 + dir * 22} cy={132 - dir * 10} rx="14" ry="7" fill="#090d16" opacity="0.78" />
          <path
            d={`M ${202 + dir * 20} ${128 - dir * 10} L ${215 + dir * 24} ${135 - dir * 8} L ${224 + dir * 26} ${131 - dir * 11}`}
            fill="none"
            stroke="#fb923c"
            strokeWidth="1.6"
            opacity="0.7"
          />
          <ellipse cx={210 - dir * 18} cy={156 + dir * 8} rx="11" ry="6" fill="#090d16" opacity="0.72" />
        </g>
      )}

      {/* Stage 2 (<55% Hull): Molten glowing hull breaches + rising plasma fire plumes */}
      {hullRatio < 0.55 && (
        <g>
          <ellipse cx={210 + dir * 24} cy={130 - dir * 11} rx="11" ry="6.5" fill="#ea580c" opacity="0.88" className="animate-damage-fire" />
          <ellipse cx={210 + dir * 24} cy={130 - dir * 11} rx="5.5" ry="3.5" fill="#fef08a" opacity="0.96" className="animate-damage-fire" />
          {/* Rising dark smoke & orange embers */}
          <path
            d={`M ${210 + dir * 24} ${126 - dir * 11} Q ${218 + dir * 20} ${108 - dir * 11} ${204 + dir * 18} ${92 - dir * 11}`}
            fill="none"
            stroke="#f97316"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.55"
            className="animate-damage-fire"
          />
          <path
            d={`M ${210 - dir * 16} ${154 + dir * 8} L ${216 - dir * 10} ${145 + dir * 6} L ${204 - dir * 22} ${150 + dir * 10}`}
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2"
            className="animate-damage-spark"
          />
        </g>
      )}

      {/* Stage 3 (<30% Hull): Critical deck fires, emergency red glow & venting warp plasma */}
      {hullRatio < 0.3 && (
        <g>
          <ellipse cx={210 - dir * 18} cy={154 + dir * 8} rx="15" ry="9" fill="#dc2626" opacity="0.82" className="animate-damage-fire" />
          <ellipse cx={210 - dir * 18} cy={154 + dir * 8} rx="7.5" ry="4.5" fill="#fef08a" opacity="0.98" className="animate-damage-fire" />
          <ellipse cx={210 + dir * 4} cy={142} rx="10" ry="6" fill="#f97316" opacity="0.86" className="animate-damage-fire" />
          <circle cx={210 + dir * 4} cy={142} r="4.5" fill="#ffffff" opacity="0.95" className="animate-damage-fire" />
        </g>
      )}

      {/* SUBSYSTEM FAULT: WEAPONS DAMAGED / OFFLINE — Crimson electric arcs on forward array */}
      {wepBad && (
        <g className="animate-damage-spark">
          <path
            d={`M ${210 + dir * 44} ${126 - dir * 16} L ${210 + dir * 56} ${116 - dir * 22} L ${210 + dir * 48} ${134 - dir * 12} L ${210 + dir * 62} ${126 - dir * 18}`}
            fill="none"
            stroke="#fb7185"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx={210 + dir * 52} cy={124 - dir * 17} r="5.5" fill="#f43f5e" opacity="0.9" />
        </g>
      )}

      {/* SUBSYSTEM FAULT: ENGINES DAMAGED / OFFLINE — Venting blue-white warp plasma trail from nacelle */}
      {engBad && (
        <g>
          <path
            d={`M ${210 - dir * 46} ${160 + dir * 16} Q ${210 - dir * 78} ${172 + dir * 20} ${210 - dir * 102} ${164 + dir * 26}`}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity="0.65"
            className="animate-damage-fire"
          />
          <path
            d={`M ${210 - dir * 48} ${160 + dir * 16} Q ${210 - dir * 72} ${168 + dir * 19} ${210 - dir * 92} ${164 + dir * 24}`}
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.92"
            className="animate-damage-fire"
          />
          <circle cx={210 - dir * 46} cy={160 + dir * 16} r="6" fill="#fbbf24" opacity="0.9" className="animate-damage-spark" />
        </g>
      )}

      {/* SUBSYSTEM FAULT: SHIELDS DAMAGED / OFFLINE — Fractured cyan short-circuit arcs */}
      {shdBad && (
        <g className="animate-damage-spark">
          <path
            d={`M ${210 + dir * 12} ${112} L ${210 + dir * 22} ${102} L ${210 + dir * 14} ${118} L ${210 + dir * 28} ${109}`}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.2"
          />
        </g>
      )}

      {/* SUBSYSTEM FAULT: WARP CORE LEAK — Pulsing unstable purple-orange core hazard */}
      {coreBad && (
        <g className="animate-damage-fire">
          <circle cx={210 - dir * 12} cy={148 + dir * 6} r="10" fill="#a855f7" opacity="0.58" />
          <circle cx={210 - dir * 12} cy={148 + dir * 6} r="4.8" fill="#f97316" opacity="0.95" />
        </g>
      )}
    </g>
  )
}

type Pt3 = [number, number, number]
type Pt2 = [number, number]

function createProjector(facing: 'up-right' | 'down-left', cx = 210, cy = 148) {
  const dir = facing === 'up-right' ? 1 : -1
  return (u: number, v: number, z: number): Pt2 => [
    cx + dir * (u * 1.05 + v * 0.86),
    cy + dir * (-u * 0.52 + v * 0.43) - z * 1.05,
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
  segments = 36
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
  segments = 20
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
  subsystems,
  overcharged = false,
  reinforced = false,
  corvetteDetached = false,
}: StarshipSvgProps) {
  const uid = useId().replace(/:/g, '')
  const isPlayerView = facing === 'up-right'

  // ================= 3-CRAFT SQUADRON RENDERERS (FIGHTERS, BOMBERS, DRONES) =================
  const squadronRender = useMemo(() => {
    if (
      classId !== 'peregrine_fighters' &&
      classId !== 'photon_bombers' &&
      classId !== 'klingon_fighters' &&
      classId !== 'borg_drones'
    ) {
      return null
    }
    const proj = createProjector(facing)
    // 3 hovering craft arranged in crisp 2.5D isometric V-formation!
    const offsets: Array<[number, number, number]> = [
      [34, 0, 18],
      [-26, -42, 6],
      [-22, 44, 12],
    ]

    return {
      kind: classId,
      craft: offsets.map(([ou, ov, oz], idx) => {
        if (classId === 'borg_drones') {
          const core = proj(ou, ov, oz)
          const oct = ptsToPath(ellipse3D(proj, ou, ov, 19, 19, oz, 8))
          const top = ptsToPath(ellipse3D(proj, ou, ov, 12, 12, oz + 8, 6))
          return { idx, core, body: oct, accent: top, engine: proj(ou - 14, ov, oz) }
        }
        if (classId === 'photon_bombers') {
          // Broad armored twin-engine heavy bomber with orange payload pods
          const body = poly3D(proj, [
            [ou + 32, ov, oz + 4],
            [ou + 12, ov + 18, oz + 4],
            [ou - 8, ov + 34, oz],
            [ou - 26, ov + 24, oz + 2],
            [ou - 20, ov, oz + 5],
            [ou - 26, ov - 24, oz + 2],
            [ou - 8, ov - 34, oz],
            [ou + 12, ov - 18, oz + 4],
          ])
          const cockpit = poly3D(proj, [
            [ou + 22, ov, oz + 7],
            [ou + 4, ov + 7, oz + 7],
            [ou - 4, ov, oz + 8],
            [ou + 4, ov - 7, oz + 7],
          ])
          return {
            idx,
            core: proj(ou + 10, ov, oz + 6),
            body,
            accent: cockpit,
            podL: proj(ou + 2, ov - 18, oz + 2),
            podR: proj(ou + 2, ov + 18, oz + 2),
            engine: proj(ou - 24, ov, oz + 3),
          }
        }
        // Delta-wing Peregrine / Klingon attack fighters
        const body = poly3D(proj, [
          [ou + 34, ov, oz + 3],
          [ou - 6, ov + 28, oz],
          [ou - 24, ov + 18, oz + 2],
          [ou - 16, ov, oz + 4],
          [ou - 24, ov - 18, oz + 2],
          [ou - 6, ov - 28, oz],
        ])
        const cockpit = poly3D(proj, [
          [ou + 18, ov, oz + 6],
          [ou - 2, ov + 6, oz + 6],
          [ou - 10, ov, oz + 6],
          [ou - 2, ov - 6, oz + 6],
        ])
        return {
          idx,
          core: proj(ou + 12, ov, oz + 5),
          body,
          accent: cockpit,
          engine: proj(ou - 22, ov, oz + 3),
        }
      }),
    }
  }, [classId, facing])

  // ================= UP-REZZED ALIEN WARSHIPS & BORG CUBE/SPHERE =================
  const alienRender = useMemo(() => {
    if (squadronRender) return null
    const proj = createProjector(facing)

    if (classId === 'borg_cube') {
      const s = 60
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

      const gridLines: string[] = []
      const steps = [-45, -30, -15, 0, 15, 30, 45]
      for (const k of steps) {
        gridLines.push(ptsToPath([proj(k, -s, s), proj(k, s, s)], false))
        gridLines.push(ptsToPath([proj(-s, k, s), proj(s, k, s)], false))
        gridLines.push(ptsToPath([proj(s, k, -s), proj(s, k, s)], false))
        gridLines.push(ptsToPath([proj(s, -s, k), proj(s, s, k)], false))
        gridLines.push(ptsToPath([proj(k, sideSign * s, -s), proj(k, sideSign * s, s)], false))
        gridLines.push(ptsToPath([proj(-s, sideSign * s, k), proj(s, sideSign * s, k)], false))
      }

      // Recessed dark structural armor plates for true 3D depth
      const armorBlocks = [
        poly3D(proj, [[44, -44, s + 2], [44, -12, s + 2], [12, -12, s + 2], [12, -44, s + 2]]),
        poly3D(proj, [[-10, 10, s + 2], [-10, 46, s + 2], [-44, 46, s + 2], [-44, 10, s + 2]]),
        poly3D(proj, [[s + 2, -42, 42], [s + 2, -8, 42], [s + 2, -8, 6], [s + 2, -42, 6]]),
        poly3D(proj, [[s + 2, 12, -6], [s + 2, 46, -6], [s + 2, 46, -42], [s + 2, 12, -42]]),
      ]

      const greenNodes: Pt2[] = [
        proj(26, -24, s + 3),
        proj(-22, 26, s + 3),
        proj(0, 0, s + 3),
        proj(s + 3, -24, 22),
        proj(s + 3, 24, -22),
        proj(s + 3, 0, 0),
        proj(22, sideSign * (s + 3), 24),
        proj(-24, sideSign * (s + 3), -18),
        proj(0, sideSign * (s + 3), 4),
      ]
      return { kind: 'borg_cube' as const, topFace, frontFace, sideFace, gridLines, armorBlocks, greenNodes }
    }

    if (classId === 'borg_sphere') {
      const center = proj(0, 0, 8)
      const rings = [
        ptsToPath(ellipse3D(proj, 0, 0, 52, 52, 8, 24)),
        ptsToPath(ellipse3D(proj, 0, 0, 44, 44, 24, 20)),
        ptsToPath(ellipse3D(proj, 0, 0, 44, 44, -8, 20)),
        ptsToPath(ellipse3D(proj, 0, 0, 26, 26, 40, 16)),
      ]
      const nodes: Pt2[] = [
        proj(36, 0, 14),
        proj(18, -32, 16),
        proj(18, 32, 16),
        proj(-22, -26, 24),
        proj(-22, 26, 24),
        proj(0, 0, 44),
      ]
      return { kind: 'borg_sphere' as const, center, rings, nodes }
    }

    if (classId === 'klingon_bop') {
      const bodyTop = poly3D(proj, [
        [22, -20, 14],
        [22, 20, 14],
        [-48, 28, 17],
        [-64, 0, 15],
        [-48, -28, 17],
      ])
      const bodyRibs = poly3D(proj, [
        [10, -12, 18],
        [10, 12, 18],
        [-38, 16, 21],
        [-38, -16, 21],
      ])
      const neck = poly3D(proj, [
        [74, -7, 11],
        [74, 7, 11],
        [18, 12, 14],
        [18, -12, 14],
      ])
      const head = ptsToPath(ellipse3D(proj, 84, 0, 19, 16, 11, 22))
      const headCrest = ptsToPath(ellipse3D(proj, 80, 0, 10, 9, 15, 16))
      const wingL = poly3D(proj, [
        [10, -16, 13],
        [-8, -94, -5],
        [-42, -84, -2],
        [-46, -20, 16],
      ])
      const wingR = poly3D(proj, [
        [10, 16, 13],
        [-8, 94, -5],
        [-42, 84, -2],
        [-46, 20, 16],
      ])
      const featherLines = [
        ptsToPath([proj(-4, -24, 10), proj(-18, -82, -2)], false),
        ptsToPath([proj(-18, -24, 12), proj(-30, -78, -1)], false),
        ptsToPath([proj(-4, 24, 10), proj(-18, 82, -2)], false),
        ptsToPath([proj(-18, 24, 12), proj(-30, 78, -1)], false),
      ]
      return {
        kind: 'klingon' as const,
        bodyTop,
        bodyRibs,
        neck,
        head,
        headCrest,
        wingL,
        wingR,
        featherLines,
        cannonL: proj(-8, -96, -5),
        cannonR: proj(-8, 96, -5),
        torpedoNose: proj(102, 0, 11),
        impulse: proj(-64, 0, 14),
      }
    }

    if (classId === 'romulan_warbird') {
      const lowerHull = poly3D(proj, [
        [88, 0, -5],
        [28, 68, -7],
        [-58, 78, -5],
        [-78, 28, -5],
        [-40, 0, -5],
        [-78, -28, -5],
        [-58, -78, -5],
        [28, -68, -7],
      ])
      const upperHull = poly3D(proj, [
        [92, 0, 20],
        [30, 72, 22],
        [-60, 82, 20],
        [-80, 30, 18],
        [-34, 0, 20],
        [-80, -30, 18],
        [-60, -82, 20],
        [30, -72, 22],
      ])
      const hollowCut = poly3D(proj, [
        [38, 0, 21],
        [-4, 38, 21],
        [-48, 28, 20],
        [-26, 0, 20],
        [-48, -28, 20],
        [-4, -38, 21],
      ])
      const wingRibs = [
        ptsToPath([proj(52, -26, 21), proj(12, -62, 22), proj(-48, -72, 20)], false),
        ptsToPath([proj(52, 26, 21), proj(12, 62, 22), proj(-48, 72, 20)], false),
      ]
      return {
        kind: 'romulan' as const,
        lowerHull,
        upperHull,
        hollowCut,
        wingRibs,
        beakGlow: proj(94, 0, 12),
        coreGlow: proj(12, 0, 8),
        nacelleL: proj(-56, -80, 9),
        nacelleR: proj(-56, 80, 9),
      }
    }

    if (classId === 'cardassian_galor') {
      const hood = poly3D(proj, [
        [90, 0, 10],
        [58, 25, 12],
        [24, 74, 10],
        [-12, 60, 12],
        [-24, 26, 15],
        [-82, 16, 10],
        [-90, 0, 10],
        [-82, -16, 10],
        [-24, -26, 15],
        [-12, -60, 12],
        [24, -74, 10],
        [58, -25, 12],
      ])
      const ridge = poly3D(proj, [
        [72, 0, 17],
        [28, 30, 18],
        [-18, 18, 20],
        [-68, 8, 15],
        [-68, -8, 15],
        [-18, -18, 20],
        [28, -30, 18],
      ])
      const chevrons = [
        ptsToPath([proj(46, -24, 15), proj(22, -58, 12)], false),
        ptsToPath([proj(46, 24, 15), proj(22, 58, 12)], false),
        ptsToPath([proj(22, -22, 19), proj(-48, -10, 16)], false),
        ptsToPath([proj(22, 22, 19), proj(-48, 10, 16)], false),
      ]
      return {
        kind: 'cardassian' as const,
        hood,
        ridge,
        chevrons,
        emitterNose: proj(92, 0, 11),
        wingNodeL: proj(16, -62, 12),
        wingNodeR: proj(16, 62, 12),
      }
    }

    if (classId === 'dominion_bug') {
      const hull = poly3D(proj, [
        [94, 0, 12],
        [56, 28, 14],
        [12, 68, 10],
        [-52, 60, 14],
        [-78, 26, 12],
        [-64, 0, 10],
        [-78, -26, 12],
        [-52, -60, 14],
        [12, -68, 10],
        [56, -28, 14],
      ])
      const spine = poly3D(proj, [
        [76, 0, 19],
        [20, 24, 21],
        [-46, 20, 20],
        [-62, 0, 17],
        [-46, -20, 20],
        [20, -24, 21],
      ])
      const ribs = [
        ptsToPath([proj(38, -22, 17), proj(6, -54, 12)], false),
        ptsToPath([proj(38, 22, 17), proj(6, 54, 12)], false),
      ]
      return {
        kind: 'dominion' as const,
        hull,
        spine,
        ribs,
        noseEmitter: proj(94, 0, 12),
        wingPodL: proj(-40, -58, 15),
        wingPodR: proj(-40, 58, 15),
      }
    }

    return null
  }, [classId, facing, isPlayerView, squadronRender])

  // ================= UP-REZZED FEDERATION STARSHIPS & CORVETTES =================
  const fedGeometry = useMemo(() => {
    if (squadronRender || alienRender) return null
    const proj = createProjector(facing)

    const buildNacelle = (n: NacelleSpec, key: string) => {
      const hw = n.width * 0.5
      const hh = n.height * 0.5
      const uTip = n.uFront + 11
      const uTail = n.uBack - 6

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

      // Segmented glowing warp plasma coil ribs (5 high-detail ribs!)
      const grilleStart = n.uFront - 12
      const grilleEnd = n.uBack + 10
      const grilleRecess = poly3D(proj, [
        [grilleStart, sideV + sideSign * 0.5, n.z + hh * 0.48],
        [grilleEnd, n.v + sideSign * hw * 0.88, n.z + hh * 0.38],
        [grilleEnd, n.v + sideSign * hw * 0.88, n.z - hh * 0.38],
        [grilleStart, sideV + sideSign * 0.5, n.z - hh * 0.48],
      ])

      const coilRibs: string[] = []
      const segs = 5
      for (let i = 0; i < segs; i++) {
        const t1 = i / segs + 0.03
        const t2 = (i + 1) / segs - 0.04
        const ua = grilleStart + (grilleEnd - grilleStart) * t1
        const ub = grilleStart + (grilleEnd - grilleStart) * t2
        coilRibs.push(
          poly3D(proj, [
            [ua, sideV + sideSign * 0.8, n.z + hh * 0.36],
            [ub, sideV + sideSign * 0.8, n.z + hh * 0.32],
            [ub, sideV + sideSign * 0.8, n.z - hh * 0.32],
            [ua, sideV + sideSign * 0.8, n.z - hh * 0.36],
          ])
        )
      }

      const topVent = poly3D(proj, [
        [grilleStart, n.v - hw * 0.25, n.z + hh + 0.6],
        [grilleStart, n.v + hw * 0.25, n.z + hh + 0.6],
        [grilleEnd, n.v + hw * 0.2, n.z + hh * 0.95],
        [grilleEnd, n.v - hw * 0.2, n.z + hh * 0.95],
      ])

      const bussardCenter = proj(uTip - 4, n.v, n.z)
      const bussardCap = poly3D(proj, [
        [n.uFront + 1, n.v - hw * 0.94, n.z + hh * 0.9],
        [uTip, n.v, n.z + hh * 0.32],
        [n.uFront + 1, n.v + hw * 0.94, n.z + hh * 0.9],
        [n.uFront + 1, n.v + hw * 0.94, n.z - hh * 0.78],
        [uTip, n.v, n.z - hh * 0.4],
        [n.uFront + 1, n.v - hw * 0.94, n.z - hh * 0.78],
      ])

      const exhaustPt = proj(uTail - 2, n.v, n.z)
      const beaconPt = proj(n.uBack + 6, n.v + (n.v < 0 ? -hw : hw), n.z + hh + 1)

      return {
        key,
        v: n.v,
        topPoly,
        sidePoly,
        grilleRecess,
        coilRibs,
        topVent,
        bussardCap,
        bussardCenter,
        exhaustPt,
        beaconPt,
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
            [u0 + ru * 0.72, rv * 0.58, zz],
            [u0 + ru * 0.1, rv * 1.0, zz],
            [u0 - ru * 0.52, rv * 0.9, zz],
            [u0 - ru * 0.96, rv * 0.44, zz],
            [u0 - ru * 0.96, -rv * 0.44, zz],
            [u0 - ru * 0.52, -rv * 0.9, zz],
            [u0 + ru * 0.1, -rv * 1.0, zz],
            [u0 + ru * 0.72, -rv * 0.58, zz],
          ].map(([u, v, zVal]) => proj(u, v, zVal))
        topPts = shape(z)
        botPts = shape(z - thickness)
      } else if (style === 'wedge') {
        const shape = (zz: number) =>
          [
            [u0 + ru * 1.28, 0, zz],
            [u0 + ru * 0.58, rv * 0.46, zz],
            [u0 - ru * 0.34, rv * 1.0, zz],
            [u0 - ru * 0.94, rv * 0.74, zz],
            [u0 - ru * 0.76, 0, zz],
            [u0 - ru * 0.94, -rv * 0.74, zz],
            [u0 - ru * 0.34, -rv * 1.0, zz],
            [u0 + ru * 0.58, -rv * 0.46, zz],
          ].map(([u, v, zVal]) => proj(u, v, zVal))
        topPts = shape(z)
        botPts = shape(z - thickness)
      } else {
        topPts = ellipse3D(proj, u0, 0, ru, rv, z, 36)
        botPts = ellipse3D(proj, u0, 0, ru * 1.02, rv * 1.02, z - thickness, 36)
      }

      // Aztec radial panel seam lines across saucer deck!
      const aztecLines: string[] = []
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        const p1 = proj(u0 + Math.cos(a) * ru * 0.32, Math.sin(a) * rv * 0.32, z + 1)
        const p2 = proj(u0 + Math.cos(a) * ru * 0.92, Math.sin(a) * rv * 0.92, z + 0.5)
        aztecLines.push(ptsToPath([p1, p2], false))
      }

      // Curved row of lit Starfleet cabin window lights!
      const windows: Pt2[] = []
      for (let i = 0; i < 14; i++) {
        const a = -1.6 + (i / 13) * 3.2
        windows.push(proj(u0 + Math.cos(a) * ru * 0.68, Math.sin(a) * rv * 0.68, z + 1.4))
      }

      const outerRing = ellipse3D(proj, u0, 0, ru * 0.74, rv * 0.74, z + 1.2, 28)
      const innerRing = ellipse3D(proj, u0 - ru * 0.05, 0, ru * 0.48, rv * 0.48, z + 2.6, 24)
      const bridgeRing = ellipse3D(proj, u0 - ru * 0.06, 0, ru * 0.22, rv * 0.22, z + 5.5, 18)
      const phaserArc = arc3D(proj, u0, 0, ru * 0.86, rv * 0.86, z + 1.2, -1.25, 1.25, 22)
      const impulseL = proj(u0 - ru * 0.88, -rv * 0.28, z - 0.5)
      const impulseR = proj(u0 - ru * 0.88, rv * 0.28, z - 0.5)
      const bridgePt = proj(u0 - ru * 0.06, 0, z + 8)
      const portBeacon = proj(u0 + ru * 0.04, -rv * 0.95, z + 1.5)
      const stbdBeacon = proj(u0 + ru * 0.04, rv * 0.95, z + 1.5)

      return {
        topPath: ptsToPath(topPts),
        botPath: ptsToPath(botPts),
        outerRingPath: ptsToPath(outerRing),
        innerRingPath: ptsToPath(innerRing),
        bridgeRingPath: ptsToPath(bridgeRing),
        phaserPath: ptsToPath(phaserArc, false),
        aztecLines,
        windows,
        impulseL,
        impulseR,
        bridgePt,
        portBeacon,
        stbdBeacon,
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
        [uFront, -halfW * 0.8, zTop],
        [uFront, halfW * 0.8, zTop],
        [uBack + 14, halfW * 0.62, zTop - 2],
        [uBack, 0, zTop - 5],
        [uBack + 14, -halfW * 0.62, zTop - 2],
      ])
      const sideSign = isPlayerView ? 1 : -1
      const flank = poly3D(proj, [
        [uFront, sideSign * halfW * 0.8, zTop],
        [uBack + 14, sideSign * halfW * 0.62, zTop - 2],
        [uBack, 0, zTop - 5],
        [uBack + 14, sideSign * halfW * 0.48, zBot],
        [uFront, sideSign * halfW * 0.7, zBot],
      ])
      const neck = poly3D(proj, [
        [uFront + 20, -halfW * 0.44, zTop + 14],
        [uFront + 20, halfW * 0.44, zTop + 14],
        [uFront - 12, halfW * 0.36, zTop + 1],
        [uFront - 12, -halfW * 0.36, zTop + 1],
      ])
      const engWindows: Pt2[] = []
      for (let i = 0; i < 6; i++) {
        const u = uFront - 10 - i * 11
        engWindows.push(proj(u, sideSign * halfW * 0.72, (zTop + zBot) * 0.5 + 1))
      }
      const deflectorPt = proj(uFront + 2, 0, (zTop + zBot) * 0.5)
      const aftShuttlePt = proj(uBack - 1, 0, zTop - 3)
      return { top, flank, neck, engWindows, deflectorPt, aftShuttlePt }
    }

    const buildPylon = (u1: number, v1: number, z1: number, u2: number, v2: number, z2: number, thick = 12) =>
      poly3D(proj, [
        [u1 + thick * 0.5, v1, z1],
        [u2 + thick * 0.45, v2, z2],
        [u2 - thick * 0.55, v2, z2 - 2],
        [u1 - thick * 0.5, v1, z1 - 2],
      ])

    // CORVETTE MODELS (Compact high-detail split craft!)
    if (classId === 'aquarius_corvette' || classId === 'danube_corvette' || classId === 'prometheus_vector') {
      const style = classId === 'prometheus_vector' ? 'wedge' : 'arrowhead'
      const saucer = buildSaucer(10, 48, 38, 10, 8, style)
      const nacelles = [
        buildNacelle({ uFront: 14, uBack: -42, v: -36, z: 8, width: 11, height: 9, bussardTone: 'cyan' }, 'port'),
        buildNacelle({ uFront: 14, uBack: -42, v: 36, z: 8, width: 11, height: 9, bussardTone: 'cyan' }, 'stbd'),
      ]
      return {
        saucer,
        engineering: null,
        nacelles,
        pylons: [
          buildPylon(-6, -20, 8, -10, -34, 8, 18),
          buildPylon(-6, 20, 8, -10, 34, 8, 18),
        ],
        extras: { deflectorPt: proj(62, 0, 8) },
      }
    }

    if (classId === 'defiant') {
      const saucer = buildSaucer(16, 66, 56, 11, 10, 'arrowhead')
      const nacelles = [
        buildNacelle({ uFront: 26, uBack: -48, v: -48, z: 8, width: 16, height: 12, bussardTone: 'cyan' }, 'port'),
        buildNacelle({ uFront: 26, uBack: -48, v: 48, z: 8, width: 16, height: 12, bussardTone: 'cyan' }, 'stbd'),
      ]
      return {
        saucer,
        engineering: null,
        nacelles,
        pylons: [
          buildPylon(-6, -30, 9, -12, -46, 8, 28),
          buildPylon(-6, 30, 9, -12, 46, 8, 28),
        ],
        extras: {
          noseCannonL: proj(82, -12, 11),
          noseCannonR: proj(82, 12, 11),
          deflectorPt: proj(90, 0, 8),
        },
      }
    }

    if (classId === 'odyssey') {
      const uShift = corvetteDetached ? 8 : 0
      const saucer = buildSaucer(48 + uShift, 62, 58, 22, 9, 'oval')
      const engineering = buildEngineering(16, -70, 23, 5, -10)
      const nacelles = [
        buildNacelle({ uFront: 10, uBack: -100, v: -58, z: 25, width: 15, height: 13, bussardTone: 'ruby' }, 'port'),
        buildNacelle({ uFront: 10, uBack: -100, v: 58, z: 25, width: 15, height: 13, bussardTone: 'ruby' }, 'stbd'),
      ]
      const pylons = [
        buildPylon(-26, -16, 2, -50, -56, 22, 16),
        buildPylon(-26, 16, 2, -50, 56, 22, 16),
      ]
      return { saucer, engineering, nacelles, pylons, extras: {} }
    }

    if (classId === 'intrepid') {
      const saucer = buildSaucer(40, 62, 46, 16, 8, 'arrowhead')
      const engineering = buildEngineering(6, -56, 17, 5, -7)
      const nacelles = [
        buildNacelle({ uFront: -14, uBack: -80, v: -48, z: 19, width: 12, height: 10, bussardTone: 'cyan' }, 'port'),
        buildNacelle({ uFront: -14, uBack: -80, v: 48, z: 19, width: 12, height: 10, bussardTone: 'cyan' }, 'stbd'),
      ]
      const pylons = [
        buildPylon(-24, -12, 3, -46, -46, 17, 12),
        buildPylon(-24, 12, 3, -46, 46, 17, 12),
      ]
      return { saucer, engineering, nacelles, pylons, extras: {} }
    }

    if (classId === 'akira') {
      const saucer = buildSaucer(36, 52, 52, 17, 8, 'circle')
      const nacelles = [
        buildNacelle({ uFront: -4, uBack: -86, v: -52, z: -2, width: 14, height: 11, bussardTone: 'ruby' }, 'port'),
        buildNacelle({ uFront: -4, uBack: -86, v: 52, z: -2, width: 14, height: 11, bussardTone: 'ruby' }, 'stbd'),
      ]
      const boomL = poly3D(proj, [
        [8, -34, 14],
        [-60, -46, 14],
        [-66, -36, 11],
        [4, -24, 11],
      ])
      const boomR = poly3D(proj, [
        [8, 34, 14],
        [-60, 46, 14],
        [-66, 36, 11],
        [4, 24, 11],
      ])
      const rollbar = poly3D(proj, [
        [-44, -46, 28],
        [-44, 46, 28],
        [-60, 46, 28],
        [-60, -46, 28],
      ])
      const podCenter = proj(-52, 0, 29)
      const pylons = [
        buildPylon(-26, -40, 12, -38, -50, 0, 13),
        buildPylon(-26, 40, 12, -38, 50, 0, 13),
        buildPylon(-50, -42, 14, -50, -44, 28, 10),
        buildPylon(-50, 42, 14, -50, 44, 28, 10),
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
      const saucer = buildSaucer(34, 66, 46, 16, 9, 'wedge')
      const engineering = buildEngineering(10, -58, 19, 6, -6)
      const nacelles = [
        buildNacelle({ uFront: -10, uBack: -88, v: -46, z: 25, width: 11, height: 9, bussardTone: 'cyan' }, 'port-up'),
        buildNacelle({ uFront: -10, uBack: -88, v: 46, z: 25, width: 11, height: 9, bussardTone: 'cyan' }, 'stbd-up'),
        buildNacelle({ uFront: -14, uBack: -84, v: -44, z: -8, width: 11, height: 9, bussardTone: 'ruby' }, 'port-lo'),
        buildNacelle({ uFront: -14, uBack: -84, v: 44, z: -8, width: 11, height: 9, bussardTone: 'ruby' }, 'stbd-lo'),
      ]
      const pylons = [
        buildPylon(-28, -14, 7, -48, -44, 23, 11),
        buildPylon(-28, 14, 7, -48, 44, 23, 11),
        buildPylon(-28, -14, 1, -48, -42, -7, 11),
        buildPylon(-28, 14, 1, -48, 42, -7, 11),
      ]
      return { saucer, engineering, nacelles, pylons, extras: {} }
    }

    // Default: Sovereign Heavy Cruiser
    const saucer = buildSaucer(46, 58, 50, 18, 8, 'oval')
    const engineering = buildEngineering(14, -64, 19, 4, -9)
    const nacelles = [
      buildNacelle({ uFront: 2, uBack: -94, v: -50, z: 23, width: 13, height: 11, bussardTone: 'ruby' }, 'port'),
      buildNacelle({ uFront: 2, uBack: -94, v: 50, z: 23, width: 13, height: 11, bussardTone: 'ruby' }, 'stbd'),
    ]
    const pylons = [
      buildPylon(-26, -14, 1, -50, -48, 21, 13),
      buildPylon(-26, 14, 1, -50, 48, 21, 13),
    ]
    return { saucer, engineering, nacelles, pylons, extras: {} }
  }, [alienRender, classId, corvetteDetached, facing, isPlayerView, squadronRender])

  // Render 3-Craft Persistent Fighter / Bomber / Drone Squadrons
  if (squadronRender) {
    const isBorg = squadronRender.kind === 'borg_drones'
    const isKlingon = squadronRender.kind === 'klingon_fighters'
    const isBomber = squadronRender.kind === 'photon_bombers'
    return (
      <svg
        viewBox="0 0 420 280"
        className={`h-full w-full overflow-visible drop-shadow-[0_12px_20px_rgba(0,0,0,0.8)] ${className}`}
        role="img"
        aria-label={`${classId} squadron`}
      >
        <defs>
          <filter id={`sq-glow-${uid}`} x="-45%" y="-45%" width="190%" height="190%">
            <feGaussianBlur stdDeviation="2.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {squadronRender.craft.map((c) => (
          <g key={c.idx}>
            <path
              d={c.body}
              fill={isBorg ? '#1e293b' : isKlingon ? '#4d7c0f' : isBomber ? '#cbd5e1' : '#e2e8f0'}
              stroke={isBorg || isKlingon ? '#4ade80' : isBomber ? '#fb923c' : '#38bdf8'}
              strokeWidth="1.4"
            />
            <path
              d={c.accent}
              fill={isBorg ? '#4ade80' : isKlingon ? '#a3e635' : isBomber ? '#334155' : '#0ea5e9'}
              opacity="0.9"
            />
            {'podL' in c && c.podL && c.podR && (
              <>
                <circle cx={c.podL[0]} cy={c.podL[1]} r="4" fill="#f97316" filter={`url(#sq-glow-${uid})`} />
                <circle cx={c.podR[0]} cy={c.podR[1]} r="4" fill="#f97316" filter={`url(#sq-glow-${uid})`} />
              </>
            )}
            <circle
              cx={c.engine[0]}
              cy={c.engine[1]}
              r={isBomber ? 5.2 : 4.2}
              fill={isBorg ? '#4ade80' : isKlingon ? '#f97316' : isBomber ? '#fb923c' : '#38bdf8'}
              filter={`url(#sq-glow-${uid})`}
              className="animate-nacelle"
            />
          </g>
        ))}
        <ShipDamageOverlay hullRatio={hullRatio} subsystems={subsystems} facing={facing} />
      </svg>
    )
  }

  // Render Up-Rezzed Alien / Borg Warships
  if (alienRender) {
    return (
      <svg
        viewBox="0 0 420 280"
        className={`h-full w-full overflow-visible drop-shadow-[0_18px_28px_rgba(0,0,0,0.85)] ${className}`}
        role="img"
        aria-label={`${classId} hostile warship`}
      >
        <defs>
          <filter id={`glow-alien-${uid}`} x="-45%" y="-45%" width="190%" height="190%">
            <feGaussianBlur stdDeviation="3.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id={`klingon-hull-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#84cc16" />
            <stop offset="50%" stopColor="#3f6212" />
            <stop offset="100%" stopColor="#1a2e05" />
          </linearGradient>
          <linearGradient id={`romulan-hull-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6ee7b7" />
            <stop offset="48%" stopColor="#059669" />
            <stop offset="100%" stopColor="#064e3b" />
          </linearGradient>
          <linearGradient id={`cardassian-hull-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="50%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#451a03" />
          </linearGradient>
          <linearGradient id={`dominion-hull-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="52%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e1b4b" />
          </linearGradient>
        </defs>

        <ellipse cx="210" cy="192" rx="108" ry="42" transform="rotate(-14 210 192)" fill="rgba(2, 6, 23, 0.5)" />

        {alienRender.kind === 'borg_cube' && (
          <g>
            <path d={alienRender.sideFace} fill="#0b1322" stroke="#22c55e" strokeWidth="1.4" />
            <path d={alienRender.frontFace} fill="#162235" stroke="#4ade80" strokeWidth="1.5" />
            <path d={alienRender.topFace} fill="#26354d" stroke="#86efac" strokeWidth="1.6" />
            {alienRender.armorBlocks.map((d, i) => (
              <path key={i} d={d} fill="#0f172a" stroke="#16a34a" strokeWidth="1" opacity="0.85" />
            ))}
            {alienRender.gridLines.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="none"
                stroke="#22c55e"
                strokeWidth="0.95"
                strokeOpacity={idx % 2 === 0 ? 0.6 : 0.32}
              />
            ))}
            {alienRender.greenNodes.map((pt, idx) => (
              <circle
                key={idx}
                cx={pt[0]}
                cy={pt[1]}
                r={idx % 3 === 0 ? 5.8 : 3.4}
                fill="#4ade80"
                filter={`url(#glow-alien-${uid})`}
                className="animate-nacelle"
              />
            ))}
          </g>
        )}

        {alienRender.kind === 'borg_sphere' && (
          <g>
            <circle cx={alienRender.center[0]} cy={alienRender.center[1]} r="58" fill="#132030" stroke="#4ade80" strokeWidth="1.6" />
            {alienRender.rings.map((d, idx) => (
              <path key={idx} d={d} fill="none" stroke="#22c55e" strokeWidth="1.15" strokeOpacity="0.65" />
            ))}
            {alienRender.nodes.map((pt, idx) => (
              <circle key={idx} cx={pt[0]} cy={pt[1]} r={idx === 0 ? 5.5 : 3.2} fill="#4ade80" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            ))}
          </g>
        )}

        {alienRender.kind === 'klingon' && (
          <g>
            <path d={alienRender.wingL} fill={`url(#klingon-hull-${uid})`} stroke="#bef264" strokeWidth="1.1" />
            <path d={alienRender.wingR} fill={`url(#klingon-hull-${uid})`} stroke="#bef264" strokeWidth="1.1" />
            {alienRender.featherLines.map((d, i) => (
              <path key={i} d={d} fill="none" stroke="#1a2e05" strokeWidth="1.3" opacity="0.7" />
            ))}
            <path d={alienRender.bodyTop} fill="#365314" stroke="#a3e635" strokeWidth="1.1" />
            <path d={alienRender.bodyRibs} fill="#4d7c0f" stroke="#bef264" strokeWidth="0.9" />
            <path d={alienRender.neck} fill="#4d7c0f" stroke="#a3e635" strokeWidth="1" />
            <path d={alienRender.head} fill={`url(#klingon-hull-${uid})`} stroke="#d9f99d" strokeWidth="1.2" />
            <path d={alienRender.headCrest} fill="#1a2e05" stroke="#84cc16" strokeWidth="0.8" />
            <circle cx={alienRender.cannonL[0]} cy={alienRender.cannonL[1]} r="5" fill="#4ade80" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            <circle cx={alienRender.cannonR[0]} cy={alienRender.cannonR[1]} r="5" fill="#4ade80" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            <circle cx={alienRender.torpedoNose[0]} cy={alienRender.torpedoNose[1]} r={overcharged ? 7.5 : 5} fill="#ef4444" filter={`url(#glow-alien-${uid})`} />
            <circle cx={alienRender.impulse[0]} cy={alienRender.impulse[1]} r="5" fill="#f97316" filter={`url(#glow-alien-${uid})`} />
          </g>
        )}

        {alienRender.kind === 'romulan' && (
          <g>
            <path d={alienRender.lowerHull} fill="#064e3b" stroke="#10b981" strokeWidth="1.1" />
            <path d={alienRender.upperHull} fill={`url(#romulan-hull-${uid})`} stroke="#a7f3d0" strokeWidth="1.3" />
            <path d={alienRender.hollowCut} fill="#020617" fillOpacity="0.76" stroke="#10b981" strokeWidth="1" />
            {alienRender.wingRibs.map((d, i) => (
              <path key={i} d={d} fill="none" stroke="#a7f3d0" strokeWidth="1" opacity="0.55" />
            ))}
            <circle cx={alienRender.beakGlow[0]} cy={alienRender.beakGlow[1]} r={overcharged ? 8 : 5.5} fill="#4ade80" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            <circle cx={alienRender.coreGlow[0]} cy={alienRender.coreGlow[1]} r="6.5" fill="#22d3ee" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            <circle cx={alienRender.nacelleL[0]} cy={alienRender.nacelleL[1]} r="5" fill="#34d399" filter={`url(#glow-alien-${uid})`} />
            <circle cx={alienRender.nacelleR[0]} cy={alienRender.nacelleR[1]} r="5" fill="#34d399" filter={`url(#glow-alien-${uid})`} />
          </g>
        )}

        {alienRender.kind === 'cardassian' && (
          <g>
            <path d={alienRender.hood} fill={`url(#cardassian-hull-${uid})`} stroke="#fde68a" strokeWidth="1.2" />
            <path d={alienRender.ridge} fill="#92400e" stroke="#fef08a" strokeWidth="1" />
            {alienRender.chevrons.map((d, i) => (
              <path key={i} d={d} fill="none" stroke="#451a03" strokeWidth="1.5" opacity="0.75" />
            ))}
            <circle cx={alienRender.emitterNose[0]} cy={alienRender.emitterNose[1]} r={overcharged ? 8.5 : 6} fill="#fde047" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            <circle cx={alienRender.wingNodeL[0]} cy={alienRender.wingNodeL[1]} r="4.5" fill="#fb923c" filter={`url(#glow-alien-${uid})`} />
            <circle cx={alienRender.wingNodeR[0]} cy={alienRender.wingNodeR[1]} r="4.5" fill="#fb923c" filter={`url(#glow-alien-${uid})`} />
          </g>
        )}

        {alienRender.kind === 'dominion' && (
          <g>
            <path d={alienRender.hull} fill={`url(#dominion-hull-${uid})`} stroke="#c7d2fe" strokeWidth="1.2" />
            <path d={alienRender.spine} fill="#312e81" stroke="#e0e7ff" strokeWidth="1" />
            {alienRender.ribs.map((d, i) => (
              <path key={i} d={d} fill="none" stroke="#818cf8" strokeWidth="1.3" opacity="0.6" />
            ))}
            <circle cx={alienRender.noseEmitter[0]} cy={alienRender.noseEmitter[1]} r={overcharged ? 8.5 : 6.2} fill="#818cf8" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            <circle cx={alienRender.wingPodL[0]} cy={alienRender.wingPodL[1]} r="5.5" fill="#a78bfa" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
            <circle cx={alienRender.wingPodR[0]} cy={alienRender.wingPodR[1]} r="5.5" fill="#a78bfa" filter={`url(#glow-alien-${uid})`} className="animate-nacelle" />
          </g>
        )}

        <ShipDamageOverlay hullRatio={hullRatio} subsystems={subsystems} facing={facing} />
      </svg>
    )
  }

  if (!fedGeometry) return null

  const farNacelles = fedGeometry.nacelles.filter((n) =>
    isPlayerView ? n.key.startsWith('port') : n.key.startsWith('stbd')
  )
  const nearNacelles = fedGeometry.nacelles.filter((n) =>
    isPlayerView ? n.key.startsWith('stbd') : n.key.startsWith('port')
  )

  const renderNacelle = (n: (typeof fedGeometry.nacelles)[number]) => (
    <g key={n.key}>
      <path d={n.sidePoly} fill={`url(#hull-dark-${uid})`} stroke="#334155" strokeWidth="1" />
      <path d={n.topPoly} fill={`url(#hull-light-${uid})`} stroke="#cbd5e1" strokeWidth="0.9" />
      {/* Recessed dark warp plasma channel + 5 segmented glowing blue plasma coils! */}
      <path d={n.grilleRecess} fill="#082f49" stroke="#0284c7" strokeWidth="0.7" />
      {n.coilRibs.map((rib, idx) => (
        <path
          key={idx}
          d={rib}
          fill={`url(#warp-glow-${uid})`}
          filter={`url(#glow-cyan-${uid})`}
          className="animate-nacelle"
        />
      ))}
      <path d={n.topVent} fill="#38bdf8" opacity="0.72" className="animate-nacelle" />
      {/* Multi-layered Bussard collector dome */}
      <path
        d={n.bussardCap}
        fill={n.bussardTone === 'ruby' ? `url(#bussard-ruby-${uid})` : `url(#bussard-cyan-${uid})`}
        filter={`url(#glow-bussard-${uid})`}
      />
      <circle
        cx={n.bussardCenter[0]}
        cy={n.bussardCenter[1]}
        r="3.8"
        fill={n.bussardTone === 'ruby' ? '#fef08a' : '#e0f2fe'}
        opacity="0.92"
      />
      {/* Starfleet wingtip navigation strobe */}
      <circle
        cx={n.beaconPt[0]}
        cy={n.beaconPt[1]}
        r="2"
        fill={n.v < 0 ? '#ef4444' : '#22c55e'}
        className="animate-pulse"
      />
      {isPlayerView && (
        <circle
          cx={n.exhaustPt[0]}
          cy={n.exhaustPt[1]}
          r="5.6"
          fill="#38bdf8"
          opacity="0.76"
          filter={`url(#glow-cyan-${uid})`}
          className="animate-nacelle"
        />
      )}
    </g>
  )

  const renderSaucerGroup = () => (
    <g>
      <path d={fedGeometry.saucer.botPath} fill={`url(#hull-dark-${uid})`} stroke="#1e293b" strokeWidth="1.2" />
      <path
        d={fedGeometry.saucer.topPath}
        fill={`url(#hull-light-${uid})`}
        stroke={reinforced ? '#fbbf24' : '#e2e8f0'}
        strokeWidth={reinforced ? '2' : '1.1'}
      />
      {/* Aztec radial hull plating seams */}
      {fedGeometry.saucer.aztecLines.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#64748b" strokeWidth="0.65" strokeOpacity="0.42" />
      ))}
      <path d={fedGeometry.saucer.outerRingPath} fill="none" stroke="#64748b" strokeWidth="0.9" strokeOpacity="0.6" />
      <path d={fedGeometry.saucer.innerRingPath} fill={`url(#hull-mid-${uid})`} fillOpacity="0.28" stroke="#94a3b8" strokeWidth="0.9" />
      {/* Curved rows of lit Starfleet deck windows */}
      {fedGeometry.saucer.windows.map((w, i) => (
        <circle key={i} cx={w[0]} cy={w[1]} r="1.4" fill="#fef3c7" opacity="0.9" />
      ))}
      {reinforced && (
        <path
          d={fedGeometry.saucer.topPath}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2.8"
          strokeDasharray="7 4"
          opacity="0.8"
          filter={`url(#glow-amber-${uid})`}
        />
      )}
      {/* Dorsal phaser strip arc */}
      <path
        d={fedGeometry.saucer.phaserPath}
        fill="none"
        stroke={overcharged ? '#fb923c' : '#334155'}
        strokeWidth={overcharged ? '3.8' : '2.2'}
        strokeLinecap="round"
        filter={overcharged ? `url(#glow-amber-${uid})` : undefined}
      />
      {/* Bridge deck dome */}
      <path d={fedGeometry.saucer.bridgeRingPath} fill={`url(#hull-mid-${uid})`} stroke="#f1f5f9" strokeWidth="1" />
      <circle cx={fedGeometry.saucer.bridgePt[0]} cy={fedGeometry.saucer.bridgePt[1]} r="4" fill="#e0f2fe" opacity="0.96" />
      {/* Port (red) & Starboard (green) navigation beacons */}
      <circle cx={fedGeometry.saucer.portBeacon[0]} cy={fedGeometry.saucer.portBeacon[1]} r="2.2" fill="#ef4444" className="animate-pulse" />
      <circle cx={fedGeometry.saucer.stbdBeacon[0]} cy={fedGeometry.saucer.stbdBeacon[1]} r="2.2" fill="#22c55e" className="animate-pulse" />
      {/* Glowing impulse engine exhausts */}
      <circle
        cx={fedGeometry.saucer.impulseL[0]}
        cy={fedGeometry.saucer.impulseL[1]}
        r={isPlayerView ? 5.2 : 3}
        fill={classId === 'defiant' || classId === 'prometheus' ? '#38bdf8' : '#f97316'}
        filter={`url(#glow-amber-${uid})`}
        className="animate-nacelle"
      />
      <circle
        cx={fedGeometry.saucer.impulseR[0]}
        cy={fedGeometry.saucer.impulseR[1]}
        r={isPlayerView ? 5.2 : 3}
        fill={classId === 'defiant' || classId === 'prometheus' ? '#38bdf8' : '#f97316'}
        filter={`url(#glow-amber-${uid})`}
        className="animate-nacelle"
      />
    </g>
  )

  const renderEngineeringGroup = () => {
    if (!fedGeometry.engineering) return null
    const eng = fedGeometry.engineering
    return (
      <g>
        <path d={eng.flank} fill={`url(#hull-dark-${uid})`} stroke="#334155" strokeWidth="1" />
        <path d={eng.top} fill={`url(#hull-mid-${uid})`} stroke="#cbd5e1" strokeWidth="0.9" />
        <path d={eng.neck} fill={`url(#hull-mid-${uid})`} stroke="#94a3b8" strokeWidth="0.9" />
        {eng.engWindows.map((w, i) => (
          <circle key={i} cx={w[0]} cy={w[1]} r="1.3" fill="#fef3c7" opacity="0.88" />
        ))}
        {/* Copper-collared glowing main deflector dish */}
        <ellipse
          cx={eng.deflectorPt[0]}
          cy={eng.deflectorPt[1]}
          rx={isPlayerView ? 4.5 : 11}
          ry={isPlayerView ? 3.2 : 7}
          fill="#b45309"
          opacity={isPlayerView ? 0.45 : 0.85}
        />
        <ellipse
          cx={eng.deflectorPt[0]}
          cy={eng.deflectorPt[1]}
          rx={isPlayerView ? 3.5 : 8.5}
          ry={isPlayerView ? 2.4 : 5.4}
          fill={`url(#deflector-${uid})`}
          filter={`url(#glow-cyan-${uid})`}
          opacity={isPlayerView ? 0.6 : 0.98}
          className="animate-nacelle"
        />
        {isPlayerView && (
          <circle cx={eng.aftShuttlePt[0]} cy={eng.aftShuttlePt[1]} r="3.6" fill="#fbbf24" opacity="0.88" />
        )}
      </g>
    )
  }

  return (
    <svg
      viewBox="0 0 420 280"
      className={`h-full w-full overflow-visible drop-shadow-[0_18px_28px_rgba(0,0,0,0.82)] ${className}`}
      role="img"
      aria-label={`${classId} class starship`}
    >
      <defs>
        <linearGradient id={`hull-light-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="44%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
        <linearGradient id={`hull-mid-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="58%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <linearGradient id={`hull-dark-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={`warp-glow-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#f0f9ff" />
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
          <feGaussianBlur stdDeviation="2.8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`glow-bussard-${uid}`} x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur stdDeviation="2.4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`glow-amber-${uid}`} x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse cx="210" cy="186" rx="108" ry="40" transform="rotate(-14 210 186)" fill="rgba(2, 6, 23, 0.45)" />

      {farNacelles.map(renderNacelle)}

      <g>
        {fedGeometry.pylons.map((d, idx) => (
          <path key={idx} d={d} fill={`url(#hull-mid-${uid})`} stroke="#64748b" strokeWidth="0.9" />
        ))}
      </g>

      {fedGeometry.extras.boomL && (
        <g>
          <path d={fedGeometry.extras.boomL} fill={`url(#hull-mid-${uid})`} stroke="#94a3b8" strokeWidth="0.9" />
          <path d={fedGeometry.extras.boomR} fill={`url(#hull-mid-${uid})`} stroke="#94a3b8" strokeWidth="0.9" />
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

      {fedGeometry.extras.rollbar && (
        <g>
          <path d={fedGeometry.extras.rollbar} fill={`url(#hull-light-${uid})`} stroke="#cbd5e1" strokeWidth="1" />
          {fedGeometry.extras.podCenter && (
            <circle
              cx={fedGeometry.extras.podCenter[0]}
              cy={fedGeometry.extras.podCenter[1]}
              r="6"
              fill="#f97316"
              filter={`url(#glow-amber-${uid})`}
              opacity="0.95"
            />
          )}
        </g>
      )}

      {fedGeometry.extras.noseCannonL && fedGeometry.extras.noseCannonR && (
        <g>
          <circle cx={fedGeometry.extras.noseCannonL[0]} cy={fedGeometry.extras.noseCannonL[1]} r={overcharged ? 5 : 3.2} fill="#fb923c" filter={`url(#glow-amber-${uid})`} />
          <circle cx={fedGeometry.extras.noseCannonR[0]} cy={fedGeometry.extras.noseCannonR[1]} r={overcharged ? 5 : 3.2} fill="#fb923c" filter={`url(#glow-amber-${uid})`} />
        </g>
      )}
      {fedGeometry.extras.deflectorPt && (
        <circle cx={fedGeometry.extras.deflectorPt[0]} cy={fedGeometry.extras.deflectorPt[1]} r="4.5" fill="#38bdf8" filter={`url(#glow-cyan-${uid})`} />
      )}

      {nearNacelles.map(renderNacelle)}

      <ShipDamageOverlay hullRatio={hullRatio} subsystems={subsystems} facing={facing} />
    </svg>
  )
}
