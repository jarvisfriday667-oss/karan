export type WidgetSize = 'sm' | 'md' | 'lg' | 'full';

export interface Milestone {
  id: string;
  name: string;
  date: Date;
  category: 'seasonal' | 'holiday' | 'custom';
  description?: string;
  isCompleted?: boolean;
}

export interface YearProgress {
  year: number;
  totalDays: number;
  daysPassed: number;
  daysRemaining: number;
  percentagePassed: number;
  weeksRemaining: number;
  hoursRemaining: number;
  minutesRemaining: number;
  secondsRemaining: number;
  millisecondsRemaining: number;
  completedMonthsCount: number;
}

export interface MonthProgress {
  monthIndex: number; // 0-11
  name: string;
  shortName: string;
  totalDays: number;
  passedDays: number;
  remainingDays: number;
  days: {
    dayNumber: number;
    isPassed: boolean;
    isToday: boolean;
    isWeekend: boolean;
  }[];
}
