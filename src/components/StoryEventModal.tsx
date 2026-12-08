import { useState } from 'react'
import { ArrowRight, Radio, Sparkles } from 'lucide-react'
import type { StoryChoice, StoryEventDefinition } from '../types/game'

interface StoryEventModalProps {
  event: StoryEventDefinition
  dilithium: number
  fleetCount: number
  onResolveChoice: (choice: StoryChoice) => void
}

export function StoryEventModal({
  event,
  dilithium,
  fleetCount,
  onResolveChoice,
}: StoryEventModalProps) {
  const [selectedChoice, setSelectedChoice] = useState<StoryChoice | null>(null)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 px-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-event-title"
    >
      <div className="glass-panel relative w-full max-w-2xl overflow-hidden rounded-2xl p-5 sm:p-6">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-400" />

        <div className="font-mono-tech flex items-center gap-2 text-[11px] font-bold tracking-widest text-cyan-300 uppercase">
          <Radio className="h-4 w-4 animate-pulse text-cyan-400" />
          <span>{event.tag}</span>
        </div>

        <h2
          id="story-event-title"
          className="font-display mt-1 text-xl sm:text-2xl font-extrabold tracking-wide text-white"
        >
          {event.title}
        </h2>

        <p className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-sm sm:text-base leading-relaxed text-slate-200">
          {event.narrative}
        </p>

        {!selectedChoice ? (
          <div className="mt-4 space-y-2">
            {event.choices.map((choice) => {
              const cost = choice.dilithiumDelta && choice.dilithiumDelta < 0 ? -choice.dilithiumDelta : 0
              const canAfford = dilithium >= cost
              const fleetFullNote =
                choice.recruitShipClass && fleetCount >= 6
                  ? ' (Fleet Full — grants +120 Dilithium instead)'
                  : ''

              return (
                <button
                  key={choice.id}
                  id={`event-choice-${choice.id}`}
                  type="button"
                  disabled={!canAfford}
                  onClick={() => setSelectedChoice(choice)}
                  className={`group flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                    canAfford
                      ? 'cursor-pointer border-slate-700/80 bg-slate-900/75 hover:border-cyan-400/70 hover:bg-cyan-950/30'
                      : 'cursor-not-allowed border-slate-800 bg-slate-950/50 opacity-45'
                  }`}
                >
                  <div>
                    <div className="font-display text-xs sm:text-sm font-bold text-slate-100 group-hover:text-cyan-200">
                      {choice.label}
                    </div>
                    <div className="font-mono-tech mt-0.5 text-[10px] sm:text-[11px] text-slate-400">
                      {choice.sublabel}
                      {fleetFullNote}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-cyan-400 opacity-70 group-hover:translate-x-0.5 group-hover:opacity-100 transition" />
                </button>
              )
            })}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-cyan-400/40 bg-cyan-950/35 p-3.5">
              <div className="font-mono-tech flex items-center gap-1.5 text-[10px] font-bold tracking-widest text-cyan-300 uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                Captain’s Log — Outcome
              </div>
              <p className="mt-1 text-sm leading-relaxed text-slate-100">
                {selectedChoice.outcomeText}
              </p>
            </div>

            <button
              id="btn-event-continue"
              type="button"
              onClick={() => onResolveChoice(selectedChoice)}
              className="font-display flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 py-2.5 text-sm font-extrabold tracking-widest text-slate-950 hover:from-cyan-400 hover:to-sky-400 transition uppercase"
            >
              {selectedChoice.triggerCombat ? 'Red Alert — Engage Hostiles!' : 'Continue Mission →'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
