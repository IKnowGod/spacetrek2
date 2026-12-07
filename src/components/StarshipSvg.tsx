import { useId, useMemo } from 'react'
import type { ShipClassId } from '../types/game'

interface StarshipSvgProps {
  classId: ShipClassId
  facing: 'up-right' | 'down-left'
  className?: string
  /** Hull health ratio 0..1 to render battle damage embers when low */
  hullRatio?: number
  /** Show overcharged weapon emitter glow */
  overcharged?: boolean
  /** Show structural integrity gold hull grid */
  reinforced?: boolean
  /** Show Odyssey saucer separation visual state */
  saucerSeparated?: boolean
}

type Pt3 = [number, number, number] // [u (forward+), v (starboard+), z (up+)]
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

  const geometry = useMemo(() => {
    const proj = createProjector(facing)

    // Helper to build a sleek 3D Federation warp nacelle with Bussard collector & glowing blue warp grille
    const buildNacelle = (n: NacelleSpec, key: string) => {
      const hw = n.width * 0.5
      const hh = n.height * 0.5
      const uTip = n.uFront + 9
      const uTail = n.uBack - 5

      // Main nacelle dorsal top surface
      const topPoly = poly3D(proj, [
        [n.uFront, n.v - hw, n.z + hh],
        [n.uFront, n.v + hw, n.z + hh],
        [n.uBack, n.v + hw * 0.85, n.z + hh * 0.9],
        [uTail, n.v, n.z + hh * 0.6],
        [n.uBack, n.v - hw * 0.85, n.z + hh * 0.9],
      ])

      // Visible side face (starboard side for player rear-3/4, port side for enemy front-3/4)
      const sideSign = isPlayerView ? 1 : -1
      const sideV = n.v + sideSign * hw
      const sidePoly = poly3D(proj, [
        [n.uFront, sideV, n.z + hh],
        [n.uBack, n.v + sideSign * hw * 0.85, n.z + hh * 0.9],
        [uTail, n.v, n.z - hh * 0.3],
        [n.uBack, n.v + sideSign * hw * 0.85, n.z - hh],
        [n.uFront, sideV, n.z - hh],
      ])

      // Glowing blue warp plasma grille strip along nacelle flank
      const grilleStart = n.uFront - 12
      const grilleEnd = n.uBack + 9
      const grillePoly = poly3D(proj, [
        [grilleStart, sideV + sideSign * 0.5, n.z + hh * 0.45],
        [grilleEnd, n.v + sideSign * hw * 0.88, n.z + hh * 0.35],
        [grilleEnd, n.v + sideSign * hw * 0.88, n.z - hh * 0.35],
        [grilleStart, sideV + sideSign * 0.5, n.z - hh * 0.45],
      ])

      // Dorsal plasma vent strip on top of nacelle
      const topVent = poly3D(proj, [
        [grilleStart, n.v - hw * 0.25, n.z + hh + 0.5],
        [grilleStart, n.v + hw * 0.25, n.z + hh + 0.5],
        [grilleEnd, n.v + hw * 0.2, n.z + hh * 0.95],
        [grilleEnd, n.v - hw * 0.2, n.z + hh * 0.95],
      ])

      // Glowing Bussard collector dome at nacelle nose
      const bussardCenter = proj(uTip - 4, n.v, n.z)
      const bussardCap = poly3D(proj, [
        [n.uFront + 1, n.v - hw * 0.92, n.z + hh * 0.88],
        [uTip, n.v, n.z + hh * 0.3],
        [n.uFront + 1, n.v + hw * 0.92, n.z + hh * 0.88],
        [n.uFront + 1, n.v + hw * 0.92, n.z - hh * 0.75],
        [uTip, n.v, n.z - hh * 0.4],
        [n.uFront + 1, n.v - hw * 0.92, n.z - hh * 0.75],
      ])

      // Aft plasma exhaust glow point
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

    // Helper for a 3D saucer disc (bottom hull rim + top lit deck + bridge dome + phaser arc)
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
        // Sleek Intrepid/Defiant pointed nose saucer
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
        // Sharp angular Prometheus multi-vector assault hull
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

    // Helper for engineering secondary hull + neck + deflector dish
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

    // Class-specific hull geometry
    if (classId === 'defiant') {
      // Compact armored arrowhead warship with integrated hull nacelles & nose pulse cannons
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
      // Massive dreadnought: broad dual-deck saucer, split chevron neck, twin heavy sweeping nacelles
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
      // Sleek science teardrop saucer + compact engineering hull + angled variable-geometry stub nacelles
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
      // Catamaran twin-boom strike carrier with circular saucer, dorsal torpedo rollbar & underslung nacelles
      const saucer = buildSaucer(34, 48, 48, 16, 7, 'circle')
      const nacelles = [
        buildNacelle({ uFront: -4, uBack: -82, v: -50, z: -2, width: 13, height: 10, bussardTone: 'ruby' }, 'port'),
        buildNacelle({ uFront: -4, uBack: -82, v: 50, z: -2, width: 13, height: 10, bussardTone: 'ruby' }, 'stbd'),
      ]
      // Catamaran twin booms + dorsal rollbar weapons pod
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
      // Angular multi-vector stealth wedge with 4 quad warp nacelles (upper & lower pairs)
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

    // Default: Sovereign-Class Heavy Cruiser (iconic elongated oval saucer + sculpted neck + swept nacelles)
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
  }, [classId, facing, isPlayerView, saucerSeparated])

  // Split nacelles into far-side vs near-side for clean 2.5D painter's order
  // In up-right (player), starboard (+v) is closer; in down-left (enemy), port (-v) is closer.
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
      {/* Glowing blue warp plasma grille */}
      <path
        d={n.grillePoly}
        fill={`url(#warp-glow-${uid})`}
        filter={`url(#glow-cyan-${uid})`}
        className="animate-nacelle"
      />
      <path d={n.topVent} fill="#38bdf8" opacity="0.65" className="animate-nacelle" />
      {/* Bussard collector dome */}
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
      {/* Aft warp thruster glow */}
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
      {/* Saucer underside rim thickness */}
      <path d={geometry.saucer.botPath} fill={`url(#hull-dark-${uid})`} stroke="#1e293b" strokeWidth="1" />
      {/* Primary lit dorsal saucer deck */}
      <path
        d={geometry.saucer.topPath}
        fill={`url(#hull-light-${uid})`}
        stroke={reinforced ? '#fbbf24' : '#cbd5e1'}
        strokeWidth={reinforced ? '1.6' : '0.9'}
      />
      {/* Hull concentric deck ring */}
      <path
        d={geometry.saucer.innerRingPath}
        fill="none"
        stroke="#64748b"
        strokeWidth="0.85"
        strokeOpacity="0.65"
      />
      {/* Structural Integrity golden hull reinforcement shimmer */}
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
      {/* Phaser strip along saucer rim */}
      <path
        d={geometry.saucer.phaserPath}
        fill="none"
        stroke={overcharged ? '#fb923c' : '#475569'}
        strokeWidth={overcharged ? '3.2' : '1.9'}
        strokeLinecap="round"
        filter={overcharged ? `url(#glow-amber-${uid})` : undefined}
      />
      {/* Dorsal bridge module */}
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
      {/* Glowing impulse engine exhausts */}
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
        {/* Main Navigational Deflector Dish (bright cyan/amber glow facing forward) */}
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
        {/* Aft shuttlebay glow on player view */}
        {isPlayerView && (
          <circle
            cx={eng.aftShuttlePt[0]}
            cy={eng.aftShuttlePt[1]}
            r="3"
            fill="#fbbf24"
            opacity="0.8"
          />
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

      {/* Soft grounded isometric shadow halo on the tactical plane */}
      <ellipse
        cx="170"
        cy="152"
        rx="88"
        ry="34"
        transform="rotate(-14 170 152)"
        fill="rgba(2, 6, 23, 0.45)"
      />

      {/* Far-side nacelles */}
      {farNacelles.map(renderNacelle)}

      {/* Pylons */}
      <g>
        {geometry.pylons.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill={`url(#hull-mid-${uid})`}
            stroke="#475569"
            strokeWidth="0.8"
          />
        ))}
      </g>

      {/* Akira catamaran booms */}
      {geometry.extras.boomL && (
        <g>
          <path d={geometry.extras.boomL} fill={`url(#hull-mid-${uid})`} stroke="#64748b" strokeWidth="0.8" />
          <path d={geometry.extras.boomR} fill={`url(#hull-mid-${uid})`} stroke="#64748b" strokeWidth="0.8" />
        </g>
      )}

      {/* Painter's order between saucer and engineering hull depends on front vs rear 3/4 view */}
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

      {/* Akira dorsal rollbar weapons pod sits high above the booms */}
      {geometry.extras.rollbar && (
        <g>
          <path
            d={geometry.extras.rollbar}
            fill={`url(#hull-light-${uid})`}
            stroke="#94a3b8"
            strokeWidth="0.9"
          />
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

      {/* Defiant forward pulse cannon barrels & nose deflector */}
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

      {/* Near-side nacelles rendered cleanly in foreground */}
      {nearNacelles.map(renderNacelle)}

      {/* Critical hull damage fire / sparks when Hull < 35% */}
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
