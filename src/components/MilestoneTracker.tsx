import React from 'react';
import { Milestone, WidgetSize } from '../types';
import { Calendar, CheckCircle2, ChevronRight, Clock, Star, Trash2 } from 'lucide-react';
import { soundEngine } from './MiniSoundEngine';

interface MilestoneTrackerProps {
  milestones: Milestone[];
  widgetSize: WidgetSize;
  onRemoveMilestone?: (id: string) => void;
  now: Date;
}

export const MilestoneTracker: React.FC<MilestoneTrackerProps> = ({
  milestones,
  widgetSize,
  onRemoveMilestone,
  now
}) => {
  // Determine countdown detail for each milestone
  const processedMilestones = milestones.map((m) => {
    const timeDiff = m.date.getTime() - now.getTime();
    const isCompleted = timeDiff <= 0;
    const daysLeft = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

    return {
      ...m,
      isCompleted,
      daysLeft: isCompleted ? 0 : daysLeft
    };
  });

  const upcoming = processedMilestones.filter((m) => !m.isCompleted);
  const nextMilestone = upcoming.length > 0 ? upcoming[0] : null;

  const handleRemoveMilestone = (id: string) => {
    soundEngine.playChime(false);
    if (onRemoveMilestone) {
      onRemoveMilestone(id);
    }
  };

  // 1. Small Widget View: Single immediate milestone focus
  if (widgetSize === 'sm') {
    return (
      <div className="flex flex-col space-y-1 w-full bg-brand-charcoal/5 p-2.5 rounded-lg border border-brand-charcoal/10">
        <span className="text-[9px] font-mono uppercase tracking-wider text-brand-muted">
          Next Milestone
        </span>
        {nextMilestone ? (
          <div>
            <div className="font-display font-bold text-[13px] tracking-tight text-brand-charcoal truncate">
              {nextMilestone.name}
            </div>
            <div className="text-[11px] font-mono text-brand-accent font-medium mt-0.5">
              In {nextMilestone.daysLeft} days
            </div>
          </div>
        ) : (
          <div className="text-[11px] font-mono text-brand-muted">
            All targets passed
          </div>
        )}
      </div>
    );
  }

  // 2. Medium Widget View: Sleek horizontal or compact vertical flow
  if (widgetSize === 'md') {
    const listToDisplay = upcoming.slice(0, 3);

    return (
      <div className="flex flex-col space-y-2 w-full">
        <h4 className="text-[10px] font-mono text-brand-muted uppercase tracking-widest font-semibold">
          Countdown Timetable
        </h4>
        <div className="space-y-1.5">
          {listToDisplay.length > 0 ? (
            listToDisplay.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between p-2 rounded-md bg-white border border-brand-muted/10"
              >
                <div className="flex items-center space-x-2">
                  <div className="p-1 rounded bg-brand-accent/5">
                    <Clock size={12} className="text-brand-accent" />
                  </div>
                  <span className="font-display font-medium text-[12px] text-brand-charcoal truncate max-w-[120px]">
                    {m.name}
                  </span>
                </div>
                <span className="text-[10px] font-mono font-medium text-brand-accent">
                  T-minus {m.daysLeft}d
                </span>
              </div>
            ))
          ) : (
            <div className="text-[11px] font-mono text-brand-muted py-2">
              All milestones reached
            </div>
          )}
        </div>
      </div>
    );
  }

  // 3. Large or Full Screen View: Complete detail
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-display font-bold text-[17px] text-brand-charcoal">
            Year-End Milestones
          </h3>
          <p className="text-[11px] font-mono text-brand-muted">
            Key seasonal pivots & personal commitments remaining
          </p>
        </div>
        <span className="text-[11px] font-mono text-brand-accent bg-brand-accent/10 px-2.5 py-1 rounded-full font-medium">
          {upcoming.length} Remaining
        </span>
      </div>

      <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
        {processedMilestones.map((m) => {
          const isPassed = m.isCompleted;

          return (
            <div
              key={m.id}
              className={`group flex items-start justify-between p-3.5 rounded-xl border transition-all duration-250 ${
                isPassed
                  ? 'bg-brand-charcoal/[0.02] border-brand-muted/10 opacity-60'
                  : m.category === 'custom'
                  ? 'bg-brand-accent/[0.02] border-brand-accent/20'
                  : 'bg-white border-brand-muted/10 hover:border-brand-muted/35'
              }`}
            >
              <div className="flex items-start space-x-3.5">
                {/* Visual Type Indicator Dot/Icon */}
                <div
                  className={`mt-1 p-1.5 rounded-lg border transition-colors ${
                    isPassed
                      ? 'bg-brand-charcoal/10 border-transparent text-brand-muted/80'
                      : m.category === 'custom'
                      ? 'bg-brand-accent/10 border-brand-accent/25 text-brand-accent'
                      : 'bg-brand-muted/5 border-transparent text-brand-muted'
                  }`}
                >
                  {isPassed ? (
                    <CheckCircle2 size={13} className="text-brand-charcoal/70" />
                  ) : m.category === 'custom' ? (
                    <Star size={13} className="fill-brand-accent" />
                  ) : (
                    <Calendar size={13} />
                  )}
                </div>

                {/* Text Description */}
                <div>
                  <div className="flex items-center space-x-2">
                    <h4
                      className={`font-display text-[14px] font-semibold tracking-tight ${
                        isPassed
                          ? 'text-brand-charcoal/70 line-through'
                          : 'text-brand-charcoal'
                      }`}
                    >
                      {m.name}
                    </h4>
                    {m.category === 'custom' && (
                      <span className="text-[9px] font-mono px-1.5 py-0.2 bg-brand-accent/15 text-brand-accent rounded-[3px] font-medium">
                        Custom Goal
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-brand-muted mt-0.5 line-clamp-2 max-w-[260px]">
                    {m.description || 'Seasonal celebration and progress marker.'}
                  </p>
                  <p className="text-[10px] font-mono text-brand-muted/70 mt-1">
                    {m.date.toLocaleDateString(undefined, {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </p>
                </div>
              </div>

              {/* Status Counter or Delete Button */}
              <div className="flex flex-col items-end space-y-2 text-right self-stretch justify-between pl-4">
                {isPassed ? (
                  <span className="text-[10px] font-mono font-medium text-brand-charcoal/40 bg-brand-charcoal/5 px-2 py-0.5 rounded-[4px]">
                    Completed
                  </span>
                ) : (
                  <div className="text-right">
                    <span className="text-[16px] font-mono font-bold text-brand-accent">
                      {m.daysLeft}
                    </span>
                    <span className="text-[10px] font-mono text-brand-muted block uppercase tracking-wider">
                      days left
                    </span>
                  </div>
                )}

                {m.category === 'custom' && onRemoveMilestone && (
                  <button
                    onClick={() => handleRemoveMilestone(m.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md hover:bg-red-50 text-brand-muted hover:text-red-500 transition-all duration-200 cursor-pointer"
                    title="Remove custom tracker"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
