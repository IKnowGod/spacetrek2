import type { CinematicBanner } from '../types/game'

interface CinematicOverlayProps {
  banner: CinematicBanner | null
}

const ACCENT_MAP: Record<
  CinematicBanner['accent'],
  { border: string; text: string; bar: string; glow: string }
> = {
  cyan: {
    border: 'border-cyan-400/55',
    text: 'text-cyan-300',
    bar: 'from-transparent via-cyan-400 to-transparent',
    glow: 'shadow-[0_0_50px_rgba(34,211,238,0.4)]',
  },
  amber: {
    border: 'border-amber-400/60',
    text: 'text-amber-300',
    bar: 'from-transparent via-amber-400 to-transparent',
    glow: 'shadow-[0_0_50px_rgba(251,191,36,0.45)]',
  },
  emerald: {
    border: 'border-emerald-400/60',
    text: 'text-emerald-300',
    bar: 'from-transparent via-emerald-400 to-transparent',
    glow: 'shadow-[0_0_55px_rgba(74,222,128,0.45)]',
  },
  rose: {
    border: 'border-rose-500/65',
    text: 'text-rose-300',
    bar: 'from-transparent via-rose-500 to-transparent',
    glow: 'shadow-[0_0_55px_rgba(244,63,94,0.45)]',
  },
}

export function CinematicOverlay({ banner }: CinematicOverlayProps) {
  if (!banner) return null
  const style = ACCENT_MAP[banner.accent]

  return (
    <div
      key={banner.id}
      aria-live="assertive"
      className="pointer-events-none fixed inset-0 z-50 flex flex-col justify-between overflow-hidden"
    >
      {/* Top Widescreen Cinematic Letterbox Bar */}
      <div className="h-9 sm:h-12 w-full bg-slate-950/90 border-b border-white/10 transition-all duration-300" />

      {/* Center Dramatic Starfleet Tactical Banner */}
      <div className="flex items-center justify-center px-4">
        <div
          className={`relative w-full max-w-xl overflow-hidden rounded-2xl border bg-slate-950/88 px-6 py-4 text-center backdrop-blur-md ${style.border} ${style.glow}`}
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

      {/* Bottom Widescreen Cinematic Letterbox Bar */}
      <div className="h-9 sm:h-12 w-full bg-slate-950/90 border-t border-white/10 transition-all duration-300" />
    </div>
  )
}
