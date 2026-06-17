import { Milestone, YearProgress, MonthProgress } from '../types';

/**
 * Checks if a year is a leap year.
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

/**
 * Returns the total number of days in a year.
 */
export function getDaysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365;
}

/**
 * Programmatically calculates Thanksgiving (4th Thursday in November) for any year.
 */
export function getThanksgivingDate(year: number): Date {
  // November starts, find first Thursday
  const nov1 = new Date(year, 10, 1);
  let dayOfWeek = nov1.getDay(); // 0 is Sunday, 1 is Monday ... 4 is Thursday
  let firstThursdayOffset = (4 - dayOfWeek + 7) % 7;
  if (firstThursdayOffset === 0) firstThursdayOffset = 7; // if Nov 1 is Thursday, first Thursday is Nov 7 or is it Nov 1?
  // Actually, if Nov 1 is Thursday, then Nov 1 is the 1st Thursday.
  // Let's correct this:
  const day = nov1.getDay();
  const firstThursday = day <= 4 ? 1 + (4 - day) : 1 + (11 - day);
  const fourthThursday = firstThursday + 21;
  return new Date(year, 10, fourthThursday);
}

/**
 * Computes seasonal solstices and equinoxes roughly for any year.
 */
export function getEquinoxSolsticeDates(year: number) {
  // Approximate dates for solstices and equinoxes
  // In 2026: March Equinox (Mar 20), June Solstice (Jun 21), Sept Equinox (Sept 22), Dec Solstice (Dec 21)
  return {
    vernalEquinox: new Date(year, 2, 20),
    summerSolstice: new Date(year, 5, 21),
    autumnalEquinox: new Date(year, 8, 22),
    winterSolstice: new Date(year, 11, 21),
  };
}

/**
 * Returns default list of milestones for a year.
 */
export function getDefaultMilestones(year: number): Milestone[] {
  const { summerSolstice, autumnalEquinox, winterSolstice } = getEquinoxSolsticeDates(year);
  return ([
    {
      id: 'summer-solstice',
      name: 'Summer Solstice',
      date: summerSolstice,
      category: 'seasonal',
      description: 'The longest day of the year, welcoming summer warmth.'
    },
    {
      id: 'autumnal-equinox',
      name: 'Autumn Equinox',
      date: autumnalEquinox,
      category: 'seasonal',
      description: 'Equal day and night, transitioning into amber autumn leaves.'
    },
    {
      id: 'halloween',
      name: 'Halloween',
      date: new Date(year, 9, 31),
      category: 'holiday',
      description: 'Spooky costumes, carve-outs, and sweet treats.'
    },
    {
      id: 'thanksgiving',
      name: 'Thanksgiving',
      date: getThanksgivingDate(year),
      category: 'holiday',
      description: 'Gathering with family, expressions of gratitude, and feast.'
    },
    {
      id: 'winter-solstice',
      name: 'Winter Solstice',
      date: winterSolstice,
      category: 'seasonal',
      description: 'The shortest day of the year, turning back into the light.'
    },
    {
      id: 'christmas-eve',
      name: 'Christmas Eve',
      date: new Date(year, 11, 24),
      category: 'holiday',
      description: 'Eve of winter celebration and cozy firesides.'
    },
    {
      id: 'christmas',
      name: 'Christmas Day',
      date: new Date(year, 11, 25),
      category: 'holiday',
      description: 'Season of gifting, pine trees, and holiday cheer.'
    },
    {
      id: 'new-years-eve',
      name: 'New Year\'s Eve',
      date: new Date(year, 11, 31, 23, 59, 59),
      category: 'holiday',
      description: 'The grand finale. Welcoming new chapters under fireworks.'
    }
  ] as Milestone[]).sort((a, b) => a.date.getTime() - b.date.getTime());
}

/**
 * Computes high precision year statistics in real time.
 */
export function getYearProgress(targetDate: Date, targetYear: number): YearProgress {
  const nowMs = targetDate.getTime();
  const startOfYear = new Date(targetYear, 0, 1, 0, 0, 0, 0).getTime();
  const endOfYear = new Date(targetYear, 11, 31, 23, 59, 59, 999).getTime();
  
  const totalMs = endOfYear - startOfYear;
  const elapsedMs = Math.max(0, Math.min(totalMs, nowMs - startOfYear));
  const remainingMs = Math.max(0, endOfYear - nowMs);
  
  const totalDays = getDaysInYear(targetYear);
  const percentagePassed = (elapsedMs / totalMs) * 100;
  
  const daysPassed = elapsedMs / (1000 * 60 * 60 * 24);
  const daysRemaining = remainingMs / (1000 * 60 * 60 * 24);
  const weeksRemaining = remainingMs / (1000 * 60 * 60 * 24 * 7);
  const hoursRemaining = remainingMs / (1000 * 60 * 60);
  const minutesRemaining = remainingMs / (1000 * 60);
  const secondsRemaining = remainingMs / 1000;
  const millisecondsRemaining = remainingMs;
  
  // Calculate completed months
  let completedMonthsCount = 0;
  for (let m = 0; m < 12; m++) {
    const endOfMonth = new Date(targetYear, m + 1, 0, 23, 59, 59, 999).getTime();
    if (nowMs >= endOfMonth) {
      completedMonthsCount++;
    }
  }

  return {
    year: targetYear,
    totalDays,
    daysPassed: Number(daysPassed.toFixed(4)),
    daysRemaining: Number(daysRemaining.toFixed(4)),
    percentagePassed: Number(percentagePassed.toFixed(6)),
    weeksRemaining: Number(weeksRemaining.toFixed(4)),
    hoursRemaining: Number(hoursRemaining.toFixed(2)),
    minutesRemaining: Number(minutesRemaining.toFixed(1)),
    secondsRemaining: Math.floor(secondsRemaining),
    millisecondsRemaining,
    completedMonthsCount
  };
}

/**
 * Gets detailed progress grids for all months in the selected year.
 */
export function getMonthsProgress(now: Date, targetYear: number): MonthProgress[] {
  const months: MonthProgress[] = [];
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const shortNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  for (let m = 0; m < 12; m++) {
    const totalDays = new Date(targetYear, m + 1, 0).getDate();
    let passedDays = 0;
    let remainingDays = 0;
    const days: MonthProgress['days'] = [];

    for (let d = 1; d <= totalDays; d++) {
      const dayDate = new Date(targetYear, m, d);
      
      // Clear time components for midnight calendar day comparison
      const dayMidnight = new Date(targetYear, m, d, 23, 59, 59, 999).getTime();
      const nowMidnight = now.getTime();
      
      const isPassed = nowMidnight > dayMidnight;
      
      // Check if it is literally today
      const isToday = now.getFullYear() === targetYear && 
                      now.getMonth() === m && 
                      now.getDate() === d;
                      
      const dayOfWeek = dayDate.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

      if (isPassed && !isToday) {
        passedDays++;
      } else {
        remainingDays++;
      }

      days.push({
        dayNumber: d,
        isPassed,
        isToday,
        isWeekend
      });
    }

    months.push({
      monthIndex: m,
      name: monthNames[m],
      shortName: shortNames[m],
      totalDays,
      passedDays,
      remainingDays,
      days
    });
  }

  return months;
}
