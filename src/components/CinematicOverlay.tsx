import { Play, Radio, ShieldAlert, Sparkles } from 'lucide-react'
import type { CinematicBanner, PortraitId } from '../types/game'
import { StarshipSvg } from './StarshipSvg'

interface CinematicOverlayProps {
  banner: CinematicBanner | null
  onDismiss?: () => void
}

const ACCENT_MAP: Record<
  CinematicBanner['accent'],
  { border: string; text: string; bar: string; glow: string; btn: string }
> = {
  cyan: {
    border: 'border-cyan-400/60',
    text: 'text-cyan-300',
    bar: 'from-transparent via-cyan-400 to-transparent',
    glow: 'shadow-[0_0_55px_rgba(34,211,238,0.45)]',
    btn: 'bg-cyan-500 hover:bg-cyan-400 text-slate-950',
  },
  amber: {
    border: 'border-amber-400/65',
    text: 'text-amber-300',
    bar: 'from-transparent via-amber-400 to-transparent',
    glow: 'shadow-[0_0_55px_rgba(251,191,36,0.45)]',
    btn: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
  },
  emerald: {
    border: 'border-emerald-400/65',
    text: 'text-emerald-300',
    bar: 'from-transparent via-emerald-400 to-transparent',
    glow: 'shadow-[0_0_60px_rgba(74,222,128,0.5)]',
    btn: 'bg-emerald-400 hover:bg-emerald-300 text-slate-950',
  },
  rose: {
    border: 'border-rose-500/70',
    text: 'text-rose-300',
    bar: 'from-transparent via-rose-500 to-transparent',
    glow: 'shadow-[0_0_60px_rgba(244,63,94,0.5)]',
    btn: 'bg-rose-500 hover:bg-rose-400 text-white',
  },
}

/** Procedural Star Trek LCARS Viewscreen Commander Portraits */
function BridgePortrait({ portrait }: { portrait: PortraitId }) {
  const palette: Record<PortraitId, { bg: string; rim: string; accent: string }> = {
    admiral: { bg: '#0b1e38', rim: '#38bdf8', accent: '#fbbf24' },
    tactical: { bg: '#0c233a', rim: '#22d3ee', accent: '#38bdf8' },
    klingon: { bg: '#260b0e', rim: '#f43f5e', accent: '#fb923c' },
    romulan: { bg: '#07241a', rim: '#34d399', accent: '#10b981' },
    cardassian: { bg: '#261809', rim: '#fbbf24', accent: '#f59e0b' },
    dominion: { bg: '#1e0b2e', rim: '#c084fc', accent: '#a855f7' },
    borg: { bg: '#041d10', rim: '#4ade80', accent: '#22c55e' },
  }
  const p = palette[portrait]

  return (
    <div
      className="relative h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-xl border-2"
      style={{ borderColor: p.rim, background: `radial-gradient(circle at 50% 35%, ${p.bg}, #020617)` }}
    >
      {/* Subtle LCARS scanlines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.12) 4px)',
        }}
      />
      <svg viewBox="0 0 120 120" className="relative h-full w-full" aria-hidden="true">
        {portrait === 'borg' ? (
          <g>
            {/* Borg Collective Cybernetic Unimatrix Eye & Implant Grid */}
            <circle cx="60" cy="54" r="30" fill="#0f291c" stroke="#4ade80" strokeWidth="1.6" />
            <path d="M 32 46 L 88 46 M 32 62 L 88 62 M 52 24 L 52 84 M 68 24 L 68 84" stroke="#166534" strokeWidth="1.2" />
            <rect x="61" y="42" width="18" height="14" rx="3" fill="#052e16" stroke="#4ade80" strokeWidth="1.8" />
            <circle cx="70" cy="49" r="5" fill="#ef4444" />
            <circle cx="70" cy="49" r="2.2" fill="#ffffff" />
            <circle cx="47" cy="49" r="3.5" fill="#94a3b8" />
            <path d="M 24 114 C 28 86 92 86 96 114 Z" fill="#1e293b" stroke="#22c55e" strokeWidth="1.5" />
            <path d="M 42 94 L 78 94 M 48 104 L 72 104" stroke="#4ade80" strokeWidth="1.8" />
          </g>
        ) : (
          <g>
            {/* Shoulders / Uniform */}
            <path
              d="M 16 118 C 20 82 100 82 104 118 Z"
              fill={
                portrait === 'admiral' || portrait === 'tactical'
                  ? '#1e293b'
                  : portrait === 'klingon'
                    ? '#450a0a'
                    : portrait === 'romulan'
                      ? '#064e3b'
                      : portrait === 'cardassian'
                        ? '#451a03'
                        : '#3b0764'
              }
              stroke={p.rim}
              strokeWidth="1.6"
            />
            {/* Command Collar / Delta Badge or Klingon Sash */}
            {portrait === 'admiral' || portrait === 'tactical' ? (
              <>
                <path d="M 38 88 L 60 100 L 82 88 L 76 118 L 44 118 Z" fill={portrait === 'admiral' ? '#991b1b' : '#b45309'} />
                <polygon points="72,96 76,105 72,103 68,105" fill="#fbbf24" />
              </>
            ) : portrait === 'klingon' ? (
              <path d="M 34 86 L 86 116" stroke="#cbd5e1" strokeWidth="6" strokeDasharray="6 3" />
            ) : (
              <path d="M 42 88 L 60 102 L 78 88" fill="none" stroke={p.accent} strokeWidth="3" />
            )}

            {/* Head Silhouette */}
            <ellipse
              cx="60"
              cy="50"
              rx={portrait === 'klingon' ? 23 : 20}
              ry="25"
              fill={
                portrait === 'cardassian'
                  ? '#a8a29e'
                  : portrait === 'dominion'
                    ? '#cbd5e1'
                    : portrait === 'klingon'
                      ? '#92400e'
                      : '#d6a57c'
              }
            />
            {/* Species-Specific Forehead / Hair / Ears */}
            {portrait === 'klingon' && (
              <>
                <path d="M 37 46 Q 34 22 60 22 Q 86 22 83 46 L 88 74 L 78 66 L 78 40 L 42 40 L 42 66 L 32 74 Z" fill="#18181b" />
                <path d="M 49 34 L 71 34 M 51 39 L 69 39 M 54 44 L 66 44" stroke="#451a03" strokeWidth="2.2" />
              </>
            )}
            {portrait === 'romulan' && (
              <>
                <path d="M 39 46 Q 40 22 60 22 Q 80 22 81 46 L 78 36 L 42 36 Z" fill="#0f172a" />
                <polygon points="39,46 31,38 40,54" fill="#d6a57c" />
                <polygon points="81,46 89,38 80,54" fill="#d6a57c" />
              </>
            )}
            {portrait === 'cardassian' && (
              <>
                <path d="M 40 42 Q 40 20 60 20 Q 80 20 80 42 L 76 34 L 44 34 Z" fill="#1c1917" />
                <ellipse cx="60" cy="36" rx="5" ry="3.2" fill="#44403c" stroke="#78716c" strokeWidth="1" />
                <path d="M 42 68 L 46 84 M 78 68 L 74 84" stroke="#57534e" strokeWidth="3.5" />
              </>
            )}
            {(portrait === 'admiral' || portrait === 'tactical') && (
              <path d="M 40 46 Q 40 22 60 22 Q 80 22 80 46 L 76 34 Q 60 29 44 34 Z" fill={portrait === 'admiral' ? '#94a3b8' : '#1e293b'} />
            )}
            {portrait === 'dominion' && (
              <path d="M 41 44 Q 41 21 60 21 Q 79 21 79 44 L 75 33 L 45 33 Z" fill="#312e81" />
            )}

            {/* Stern Tactical Brows, Eyes, Nose Bridge & Expression */}
            {portrait === 'klingon' || portrait === 'romulan' || portrait === 'cardassian' ? (
              <>
                <path d="M 46 47 L 56 50 M 74 47 L 64 50" stroke="#18181b" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="52" cy="52" r="2.1" fill="#090d16" />
                <circle cx="68" cy="52" r="2.1" fill="#090d16" />
                <path d="M 60 51 L 58 58 L 62 58" fill="none" stroke="rgba(15,23,42,0.45)" strokeWidth="1.3" />
                <path d="M 52 65 Q 60 62 68 65" fill="none" stroke="#271206" strokeWidth="2" strokeLinecap="round" />
              </>
            ) : (
              <>
                <path d="M 47 47 L 56 47.5 M 64 47.5 L 73 47" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
                <circle cx="52" cy="51.5" r="2" fill="#0f172a" />
                <circle cx="68" cy="51.5" r="2" fill="#0f172a" />
                <path d="M 60 51 L 58.5 58 L 61.5 58" fill="none" stroke="rgba(15,23,42,0.38)" strokeWidth="1.2" />
                <path d="M 53 64 L 67 64" fill="none" stroke="#451a03" strokeWidth="1.9" strokeLinecap="round" />
              </>
            )}
          </g>
        )}
      </svg>
      <div
        className="font-mono-tech absolute inset-x-0 bottom-0 bg-slate-950/85 py-0.5 text-center text-[8px] font-bold tracking-widest uppercase"
        style={{ color: p.rim }}
      >
        HAILING FREQ OPEN
      </div>
    </div>
  )
}

export function CinematicOverlay({ banner, onDismiss }: CinematicOverlayProps) {
  if (!banner) return null
  const style = ACCENT_MAP[banner.accent]

  // ================= 1. FULL-SCREEN WARP TRANSIT FLYBY CUTSCENE =================
  if (banner.kind === 'warp_transit') {
    const previewShips = banner.fleetPreviewClasses?.slice(0, 3) ?? ['sovereign']
    return (
      <div
        key={banner.id}
        onClick={onDismiss}
        className="fixed inset-0 z-50 flex cursor-pointer flex-col justify-between overflow-hidden bg-slate-950/70 backdrop-blur-[2px]"
      >
        {/* Top Letterbox */}
        <div className="flex h-11 sm:h-14 w-full items-center justify-between border-b border-cyan-400/30 bg-slate-950/95 px-6">
          <div className="font-mono-tech flex items-center gap-2 text-[10px] sm:text-xs font-bold tracking-[0.26em] text-cyan-300 uppercase">
            <Sparkles className="h-3.5 w-3.5 animate-pulse" />
            <span>{banner.eyebrow}</span>
          </div>
          {banner.stardate && (
            <span className="font-mono-tech text-[10px] text-slate-400">{banner.stardate}</span>
          )}
        </div>

        {/* Center Animated Warp Flyby Stage */}
        <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4">
          {/* Glowing Diagonal Warp Tunnel Speedlines */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {Array.from({ length: 14 }).map((_, i) => (
              <div
                key={i}
                style={{
                  top: `${8 + i * 6.8}%`,
                  left: `${(i * 17) % 35}%`,
                  width: `${28 + (i % 4) * 16}%`,
                  transform: 'rotate(-24deg)',
                }}
                className="absolute h-[2px] rounded-full bg-gradient-to-r from-transparent via-cyan-300/80 to-white opacity-75 animate-pulse"
              />
            ))}
          </div>

          {/* Your Actual Up-Rezzed 2.5D Fleet Streaking Across At Warp 9! */}
          <div className="animate-warp-flyby relative flex items-center justify-center gap-2">
            {previewShips.map((cls, idx) => (
              <div
                key={`${cls}-${idx}`}
                style={{
                  transform:
                    idx === 0
                      ? 'translateY(0px) scale(1.08)'
                      : idx === 1
                        ? 'translate(-22px, -36px) scale(0.76)'
                        : 'translate(-18px, 34px) scale(0.76)',
                }}
                className="w-40 sm:w-56 aspect-[420/280]"
              >
                <StarshipSvg classId={cls} facing="up-right" />
              </div>
            ))}
          </div>

          {/* Destination Banner */}
          <div className="relative mt-4 rounded-2xl border border-cyan-400/50 bg-slate-950/88 px-6 py-3 text-center shadow-[0_0_50px_rgba(34,211,238,0.4)]">
            <div className="font-display text-lg sm:text-2xl font-black tracking-[0.16em] text-white uppercase">
              {banner.title}
            </div>
            {banner.subtitle && (
              <div className="font-mono-tech mt-1 text-xs text-cyan-200">{banner.subtitle}</div>
            )}
          </div>
        </div>

        {/* Bottom Letterbox */}
        <div className="flex h-11 sm:h-14 w-full items-center justify-center border-t border-cyan-400/30 bg-slate-950/95">
          <span className="font-mono-tech text-[10px] tracking-[0.22em] text-slate-400 uppercase">
            WARP FIELD ACTIVE • CLICK ANYWHERE TO DROP OUT OF WARP
          </span>
        </div>
      </div>
    )
  }

  // ================= 1B. DEDICATED CORVETTE UNDOCKING & RELEASE CINEMATIC =================
  if (banner.kind === 'corvette_undock') {
    const motherCls = banner.motherClassId ?? 'odyssey'
    const corvetteCls = banner.corvetteClassId ?? 'aquarius_corvette'
    return (
      <div
        key={banner.id}
        onClick={onDismiss}
        className="fixed inset-0 z-50 flex cursor-pointer flex-col justify-between overflow-hidden bg-slate-950/76 backdrop-blur-[3px]"
      >
        <div className="flex h-11 sm:h-14 w-full items-center justify-between border-b border-amber-400/35 bg-black/95 px-6">
          <div className="font-mono-tech flex items-center gap-2 text-[10px] sm:text-xs font-bold tracking-[0.26em] text-amber-300 uppercase">
            <Sparkles className="h-3.5 w-3.5 animate-pulse" />
            <span>{banner.eyebrow}</span>
          </div>
          <span className="font-mono-tech text-[10px] text-cyan-300 uppercase">
            DOCKING BAY CAMERA • CAM-04
          </span>
        </div>

        <div className="relative flex flex-1 flex-col items-center justify-center px-4">
          {/* Close-Up Undocking Stage: Mother Capital Ship + Corvette Sliding Out! */}
          <div className="relative flex h-56 sm:h-64 w-full max-w-2xl items-center justify-center rounded-2xl border border-amber-400/40 bg-slate-950/85 shadow-[0_0_65px_rgba(251,191,36,0.3)] overflow-hidden">
            {/* Docking clamp release flash beam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[44%] top-[46%] h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/35 blur-xl animate-pulse"
            />
            {/* Mother Capital Ship */}
            <div className="relative -translate-x-10 w-64 sm:w-80 aspect-[420/280]">
              <StarshipSvg classId={motherCls} facing="up-right" corvetteDetached />
            </div>
            {/* Detached Corvette Sliding & Banking Free! */}
            <div className="animate-corvette-undock absolute left-[52%] top-[36%] w-36 sm:w-44 aspect-[420/280]">
              <StarshipSvg classId={corvetteCls} facing="up-right" overcharged />
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-amber-400/50 bg-slate-950/92 px-6 py-3 text-center shadow-[0_0_45px_rgba(251,191,36,0.35)]">
            <div className="font-display text-lg sm:text-2xl font-black tracking-[0.14em] text-white uppercase">
              {banner.title}
            </div>
            {banner.subtitle && (
              <div className="font-mono-tech mt-1 text-xs text-amber-200">{banner.subtitle}</div>
            )}
          </div>
        </div>

        <div className="flex h-11 sm:h-14 w-full items-center justify-center border-t border-amber-400/35 bg-black/95">
          <span className="font-mono-tech text-[10px] tracking-[0.22em] text-slate-400 uppercase">
            MAGNETIC CLAMPS RELEASED • ESCORT CORVETTE FREE TO ENGAGE
          </span>
        </div>
      </div>
    )
  }

  // ================= 2. INTERACTIVE LCARS VIEWSCREEN BRIDGE COMMS / STORY CUTSCENE =================
  if (banner.kind === 'bridge_comms' || banner.kind === 'boss_intro') {
    return (
      <div
        key={banner.id}
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-slate-950/78 backdrop-blur-sm"
      >
        {/* Top Widescreen Cinema Bar */}
        <div className="flex h-11 sm:h-14 w-full items-center justify-between border-b border-white/10 bg-black/95 px-5 sm:px-8">
          <div className={`font-mono-tech flex items-center gap-2 text-[10px] sm:text-xs font-bold tracking-[0.24em] uppercase ${style.text}`}>
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            <span>{banner.eyebrow}</span>
          </div>
          <span className="font-mono-tech text-[10px] text-slate-400 uppercase">
            LCARS VIEWSCREEN • CHANNEL 01
          </span>
        </div>

        {/* Center Story Transmission Card */}
        <div className="flex flex-1 items-center justify-center px-4">
          <div
            className={`relative w-full max-w-2xl overflow-hidden rounded-2xl border-2 bg-slate-950/95 p-5 sm:p-6 ${style.border} ${style.glow}`}
          >
            <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${style.bar}`} />

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
              <BridgePortrait portrait={banner.portrait ?? 'admiral'} />

              <div className="min-w-0 flex-1 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
                  <div>
                    <div className={`font-display text-lg sm:text-2xl font-black tracking-wider text-white uppercase`}>
                      {banner.title}
                    </div>
                    {banner.speakerName && (
                      <div className={`font-mono-tech text-xs font-bold ${style.text}`}>
                        {banner.speakerName}
                        {banner.speakerTitle ? (
                          <span className="text-slate-400"> • {banner.speakerTitle}</span>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>

                {banner.dialogue && (
                  <p className="mt-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 text-sm sm:text-[15px] leading-relaxed text-slate-100">
                    {banner.dialogue}
                  </p>
                )}

                {banner.consequenceHint && (
                  <div className="font-mono-tech mt-3 flex items-center gap-2 rounded-lg border border-amber-400/35 bg-amber-950/35 px-3 py-1.5 text-[11px] font-semibold text-amber-200">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>{banner.consequenceHint}</span>
                  </div>
                )}

                <div className="mt-4 flex justify-center sm:justify-end">
                  <button
                    id="btn-cinematic-continue"
                    type="button"
                    onClick={onDismiss}
                    className={`font-display flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold tracking-widest uppercase shadow-lg transition hover:scale-[1.02] ${style.btn}`}
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>{banner.kind === 'boss_intro' ? 'RED ALERT — ENGAGE!' : 'ACKNOWLEDGE & PROCEED'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className={`absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r ${style.bar}`} />
          </div>
        </div>

        {/* Bottom Widescreen Cinema Bar */}
        <div className="flex h-11 sm:h-14 w-full items-center justify-center border-t border-white/10 bg-black/95">
          <span className="font-mono-tech text-[10px] tracking-[0.22em] text-slate-400 uppercase">
            PRESS SPACE / ENTER OR CLICK TO CONTINUE
          </span>
        </div>
      </div>
    )
  }

  // ================= 3. DRAMATIC TACTICAL CUT-IN BANNER (REINFORCEMENTS / CORVETTE / ULTIMATE / BREACH / VICTORY) =================
  return (
    <div
      key={banner.id}
      aria-live="assertive"
      className="pointer-events-none fixed inset-0 z-50 flex flex-col justify-between overflow-hidden"
    >
      <div className="h-8 sm:h-11 w-full bg-slate-950/90 border-b border-white/10 transition-all duration-300" />

      <div className="flex items-center justify-center px-4">
        <div
          className={`relative w-full max-w-xl overflow-hidden rounded-2xl border bg-slate-950/90 px-6 py-4 text-center backdrop-blur-md ${style.border} ${style.glow}`}
        >
          <div className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${style.bar}`} />
          <div className={`font-mono-tech text-[10px] sm:text-xs font-bold tracking-[0.28em] uppercase ${style.text}`}>
            {banner.eyebrow}
          </div>
          <div className="font-display mt-1 text-xl sm:text-3xl font-black tracking-[0.14em] text-white uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
            {banner.title}
          </div>
          {banner.subtitle && (
            <div className="font-mono-tech mt-1 text-xs sm:text-sm text-slate-300">
              {banner.subtitle}
            </div>
          )}
          <div className={`absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r ${style.bar}`} />
        </div>
      </div>

      <div className="h-8 sm:h-11 w-full bg-slate-950/90 border-t border-white/10 transition-all duration-300" />
    </div>
  )
}
