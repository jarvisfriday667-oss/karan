import React from 'react';
import { MonthProgress, WidgetSize } from '../types';
import { soundEngine } from './MiniSoundEngine';

interface CalendarGridProps {
  months: MonthProgress[];
  widgetSize: WidgetSize;
  onDayClick?: (dayDate: { month: string; day: number }) => void;
  selectedDay?: { month: string; day: number } | null;
}

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  months,
  widgetSize,
  onDayClick,
  selectedDay
}) => {
  const handleDayClick = (monthName: string, dayNum: number) => {
    soundEngine.playClick();
    if (onDayClick) {
      onDayClick({ month: monthName, day: dayNum });
    }
  };

  // Compact bar view (for "Small" widgets)
  if (widgetSize === 'sm') {
    return (
      <div className="flex flex-col space-y-2 w-full">
        <div className="flex justify-between text-[11px] font-mono text-brand-muted uppercase tracking-wider">
          <span>Months Elapsed</span>
          <span>
            {months.filter((m) => m.remainingDays === 0).length} / 12
          </span>
        </div>
        <div className="flex gap-1 h-3 w-full">
          {months.map((month) => {
            const isCompleted = month.remainingDays === 0;
            const isCurrent = month.passedDays > 0 && month.remainingDays > 0;
            return (
              <div
                key={month.monthIndex}
                className={`h-full flex-1 rounded-[2px] transition-all duration-300 ${
                  isCompleted
                    ? 'bg-brand-charcoal opacity-90'
                    : isCurrent
                    ? 'bg-brand-accent animate-pulse'
                    : 'bg-brand-muted/20'
                }`}
                title={`${month.name}: ${month.passedDays}/${month.totalDays} days elapsed`}
              />
            );
          })}
        </div>
      </div>
    );
  }

  // Linear grid view (for "Medium" widgets)
  if (widgetSize === 'md') {
    return (
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 w-full">
        {months.map((month) => {
          const completionRate = (month.passedDays / month.totalDays) * 100;
          const isCompleted = month.remainingDays === 0;
          const isCurrent = month.passedDays > 0 && month.remainingDays > 0;

          return (
            <div
              key={month.monthIndex}
              onClick={() => handleDayClick(month.name, month.totalDays)}
              className={`p-2 rounded-lg border flex flex-col justify-between cursor-pointer transition-all hover:scale-[1.02] ${
                isCompleted
                  ? 'bg-brand-charcoal/5 border-transparent'
                  : isCurrent
                  ? 'bg-brand-accent/5 border-brand-accent/40'
                  : 'bg-white border-brand-muted/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono tracking-wider font-semibold text-brand-charcoal">
                  {month.shortName}
                </span>
                {isCurrent && (
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-accent animate-ping" />
                )}
              </div>
              <div className="mt-2">
                <div className="text-[14px] font-display font-medium tracking-tight text-brand-charcoal">
                  {isCompleted ? 'Done' : `${month.remainingDays}d`}
                </div>
                <div className="w-full bg-brand-muted/10 h-1 rounded-full overflow-hidden mt-1">
                  <div
                    className={`h-full rounded-full ${
                      isCompleted ? 'bg-brand-charcoal' : 'bg-brand-accent'
                    }`}
                    style={{ width: `${completionRate}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Full detailed grid view (for "Large" and "Full App" displays)
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 w-full">
      {months.map((month) => {
        const completionRate = (month.passedDays / month.totalDays) * 100;
        const isCompleted = month.remainingDays === 0;
        const isCurrent = month.passedDays > 0 && month.remainingDays > 0;

        return (
          <div
            key={month.monthIndex}
            className={`p-4 rounded-xl border bg-white transition-all duration-300 hover:shadow-xs ${
              isCurrent
                ? 'border-brand-accent/30 ring-1 ring-brand-accent/5'
                : 'border-brand-muted/10'
            }`}
          >
            {/* Month Header */}
            <div className="flex items-center justify-between mb-3 border-b border-brand-muted/5 pb-2">
              <div>
                <h3 className="font-display font-semibold text-[15px] text-brand-charcoal">
                  {month.name}
                </h3>
                <p className="text-[10px] font-mono text-brand-muted">
                  {isCompleted
                    ? '100% Completed'
                    : `${month.passedDays} / ${month.totalDays} Days Left`}
                </p>
              </div>
              <div className="text-right">
                <span
                  className={`text-[11px] font-mono font-medium px-2 py-0.5 rounded-full ${
                    isCompleted
                      ? 'bg-brand-charcoal text-white'
                      : isCurrent
                      ? 'bg-brand-accent/10 text-brand-accent'
                      : 'bg-brand-muted/5 text-brand-muted'
                  }`}
                >
                  {Math.round(completionRate)}%
                </span>
              </div>
            </div>

            {/* Micro Days Grid */}
            <div className="grid grid-cols-7 gap-1 mb-3">
              {/* Day of Week Headers */}
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((dayHeader, idx) => (
                <div
                  key={idx}
                  className="text-[9px] font-mono text-brand-muted/50 text-center uppercase tracking-wider"
                >
                  {dayHeader}
                </div>
              ))}

              {/* Pad days for the month start align */}
              {Array.from({
                length: new Date(
                  new Date().getFullYear(),
                  month.monthIndex,
                  1
                ).getDay()
              }).map((_, idx) => (
                <div key={`pad-${idx}`} className="h-[18px] w-full" />
              ))}

              {/* Day Dots */}
              {month.days.map((day) => {
                const isSelected =
                  selectedDay?.month === month.name &&
                  selectedDay?.day === day.dayNumber;

                let dotBgClass = 'bg-brand-muted/10 hover:bg-brand-accent/20';
                let textClass = 'text-brand-charcoal/60';

                if (day.isPassed) {
                  dotBgClass = 'bg-brand-charcoal/80 hover:bg-brand-charcoal text-white/90 line-through';
                  textClass = 'text-white/70 text-[9px] scale-90';
                } else if (day.isToday) {
                  dotBgClass = 'bg-brand-accent text-white font-bold ring-2 ring-brand-accent ring-offset-1 animate-pulse';
                  textClass = 'text-white text-[10px]';
                } else if (isSelected) {
                  dotBgClass = 'bg-brand-accent/20 text-brand-accent ring-1 ring-brand-accent';
                  textClass = 'text-brand-accent font-semibold text-[10px]';
                } else if (day.isWeekend) {
                  dotBgClass = 'bg-brand-muted/5 hover:bg-brand-accent/10 border border-brand-muted/15';
                  textClass = 'text-brand-muted/80 text-[9px]';
                }

                return (
                  <button
                    key={day.dayNumber}
                    onClick={() => handleDayClick(month.name, day.dayNumber)}
                    className={`h-[18px] w-full rounded-[4px] flex items-center justify-center text-[10px] font-mono cursor-pointer transition-all duration-150 ${dotBgClass}`}
                    title={`${month.name} ${day.dayNumber}${
                      day.isToday
                        ? ' (Today)'
                        : day.isPassed
                        ? ' (Elapsed)'
                        : ' (Remaining)'
                    }`}
                  >
                    <span className={textClass}>{day.dayNumber}</span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Status Statement */}
            <div className="text-[10px] font-mono text-brand-muted flex justify-between">
              <span>Remaining:</span>
              <span className="font-semibold text-brand-charcoal">
                {month.remainingDays} days
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
