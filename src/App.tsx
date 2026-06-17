/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Calendar, 
  Clock, 
  Info, 
  Plus, 
  Trash2, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  Layers, 
  ChevronRight, 
  Dribbble, 
  CheckCircle,
  HelpCircle,
  X,
  Target,
  Grid
} from 'lucide-react';
import { WidgetSize, Milestone, YearProgress, MonthProgress } from './types';
import { 
  getYearProgress, 
  getMonthsProgress, 
  getDefaultMilestones, 
  isLeapYear 
} from './utils/calendar';
import { CalendarGrid } from './components/CalendarGrid';
import { MilestoneTracker } from './components/MilestoneTracker';
import { soundEngine } from './components/MiniSoundEngine';

export default function App() {
  // --- STATE DECLARATIONS ---
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [now, setNow] = useState<Date>(new Date(2026, 5, 16, 21, 13, 26)); // seeded with correct local metadata time! Includes month 5 (June is 0-indexed)
  const [widgetSize, setWidgetSize] = useState<WidgetSize>('full');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [refreshRate, setRefreshRate] = useState<'fluid' | 'eco'>('fluid'); // fluid = 80ms, eco = 1000ms
  
  // Custom milestones loaded from localStorage if present
  const [milestones, setMilestones] = useState<Milestone[]>(() => {
    try {
      const saved = localStorage.getItem('year_end_milestones');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Convert date strings back to Date objects
        return parsed.map((m: any) => ({
          ...m,
          date: new Date(m.date)
        }));
      }
    } catch (e) {
      console.error('Failed to restore custom milestones', e);
    }
    return getDefaultMilestones(2026);
  });

  // Navigation or active tab in details workspace
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<'grid' | 'milestones' | 'customize'>('grid');

  // Input states for adding new goals
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalMonth, setNewGoalMonth] = useState('11'); // Dec (0-indexed base)
  const [newGoalDay, setNewGoalDay] = useState('31');
  const [newGoalDesc, setNewGoalDesc] = useState('');

  // Selected calendar day details
  const [selectedDayInfo, setSelectedDayInfo] = useState<{ month: string; day: number } | null>({
    month: 'June',
    day: 16
  });

  // --- PERSISTENCE SYNCHRONIZER ---
  useEffect(() => {
    try {
      localStorage.setItem('year_end_milestones', JSON.stringify(milestones));
    } catch (e) {
      console.warn('Could not persist milestones', e);
    }
  }, [milestones]);

  // Sync year milestones when year changes
  useEffect(() => {
    // Keep custom milestones but regenerate default ones for the chosen year
    const defaults = getDefaultMilestones(selectedYear);
    const customOnly = milestones.filter(m => m.category === 'custom');
    
    // Remap custom milestones' year to match selected year
    const remappedCustoms = customOnly.map(m => {
      const newD = new Date(m.date);
      newD.setFullYear(selectedYear);
      return { ...m, date: newD };
    });

    setMilestones([...remappedCustoms, ...defaults].sort((a, b) => a.date.getTime() - b.date.getTime()));
  }, [selectedYear]);

  // --- AUDIO SYNCHRONIZER ---
  const toggleSound = () => {
    const nextVal = !soundEnabled;
    setSoundEnabled(nextVal);
    soundEngine.setEnabled(nextVal);
    soundEngine.playChime(nextVal);
  };

  // --- REAL-TIME TIME-TICKING LOOP ---
  const timeRef = useRef<number | null>(null);
  
  useEffect(() => {
    const tick = () => {
      // Create real-time date but locking year for simulation context if chosen
      const systemNow = new Date();
      const simNow = new Date(selectedYear, systemNow.getMonth(), systemNow.getDate(), systemNow.getHours(), systemNow.getMinutes(), systemNow.getSeconds(), systemNow.getMilliseconds());
      
      setNow(simNow);
      
      // Low audio-synth ticking for mechanical aesthetics (Eco mode doesn't play tick)
      if (soundEnabled && refreshRate === 'fluid' && Math.random() < 0.05) {
        soundEngine.playTick();
      }

      const delay = refreshRate === 'fluid' ? 64 : 1000;
      timeRef.current = window.setTimeout(tick, delay);
    };

    tick();

    return () => {
      if (timeRef.current !== null) {
        clearTimeout(timeRef.current);
      }
    };
  }, [selectedYear, refreshRate, soundEnabled]);

  // --- METRIC DATA PREPARATION ---
  const stats = getYearProgress(now, selectedYear);
  const months = getMonthsProgress(now, selectedYear);

  // Programmatically count remaining business/week days for the rest of the year
  const computeRemainders = () => {
    let businessDays = 0;
    let weekends = 0;
    
    // Loop remaining days
    const currentM = now.getMonth();
    const currentD = now.getDate();
    
    const startCount = new Date(selectedYear, currentM, currentD + 1);
    const endCount = new Date(selectedYear, 11, 31);
    
    for (let d = new Date(startCount); d <= endCount; d.setDate(d.getDate() + 1)) {
      const dayOfWeek = d.getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        weekends++;
      } else {
        businessDays++;
      }
    }
    
    return { businessDays, weekends };
  };

  const { businessDays: businessDaysLeft, weekends: weekendsLeft } = computeRemainders();

  // --- MUTATIVE HANDLERS ---
  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalName.trim()) return;

    const mIndex = parseInt(newGoalMonth);
    const dNum = parseInt(newGoalDay);
    
    const targetDate = new Date(selectedYear, mIndex, dNum, 11, 59, 59);

    const newMilestone: Milestone = {
      id: `custom-${Date.now()}`,
      name: newGoalName,
      date: targetDate,
      category: 'custom',
      description: newGoalDesc.trim() || 'A personal year-end target priority.',
      isCompleted: targetDate.getTime() <= now.getTime()
    };

    setMilestones(prev => [...prev, newMilestone].sort((a, b) => a.date.getTime() - b.date.getTime()));
    setNewGoalName('');
    setNewGoalDesc('');
    
    soundEngine.playChime(true);
    setActiveWorkspaceTab('milestones'); // direct to list to see it
  };

  const handleRemoveMilestone = (id: string) => {
    setMilestones(prev => prev.filter(m => m.id !== id));
  };

  const handleSelectDay = (dayDate: { month: string; day: number }) => {
    setSelectedDayInfo(dayDate);
  };

  // Convert selected day to details text
  const getSelectedDayExplainer = () => {
    if (!selectedDayInfo) return null;
    const monthMap: { [key: string]: number } = {
      January: 0, February: 1, March: 2, April: 3, May: 4, June: 5,
      July: 6, August: 7, September: 8, October: 9, November: 10, December: 11
    };
    const mIdx = monthMap[selectedDayInfo.month];
    const targetDayDate = new Date(selectedYear, mIdx, selectedDayInfo.day);
    const totalDaysInThatMonth = new Date(selectedYear, mIdx + 1, 0).getDate();
    
    const dayOfWeekStr = targetDayDate.toLocaleDateString(undefined, { weekday: 'long' });
    const isToday = now.getMonth() === mIdx && now.getDate() === selectedDayInfo.day && now.getFullYear() === selectedYear;
    
    const daysPassedInMonth = selectedDayInfo.day;
    const daysRemainingInMonth = totalDaysInThatMonth - selectedDayInfo.day;
    const percentagePassedInMonth = Math.round((daysPassedInMonth / totalDaysInThatMonth) * 100);

    return {
      dateStr: `${dayOfWeekStr}, ${selectedDayInfo.month} ${selectedDayInfo.day}`,
      isToday,
      totalDaysInThatMonth,
      daysPassedInMonth,
      daysRemainingInMonth,
      percentagePassedInMonth
    };
  };

  const selectedDayExplainer = getSelectedDayExplainer();

  // Seasonal quarterly progress
  const q1Percent = Math.min(100, Math.max(0, (stats.percentagePassed * 4)));
  const q2Percent = Math.min(100, Math.max(0, ((stats.percentagePassed - 25) * 4)));
  const q3Percent = Math.min(100, Math.max(0, ((stats.percentagePassed - 50) * 4)));
  const q4Percent = Math.min(100, Math.max(0, ((stats.percentagePassed - 75) * 4)));

  return (
    <div id="app-container" className="min-h-screen bg-[#FAF9F5] text-brand-charcoal font-sans flex flex-col selection:bg-brand-accent/20">
      
      {/* HEADER SECTION */}
      <header className="border-b border-brand-charcoal/5 bg-white/70 backdrop-blur-md sticky top-0 z-10 py-4 px-6 md:px-12 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="h-9 w-9 rounded-xl bg-brand-charcoal flex items-center justify-center text-white font-serif font-bold text-[18px]">
            %
          </div>
          <div>
            <h1 className="font-display font-medium text-[16px] md:text-[18px] tracking-tight text-brand-charcoal">
              Year End Count Calendar
            </h1>
            <p className="text-[10px] md:text-[11px] font-mono text-brand-muted uppercase tracking-wider">
              Selected Year &bull; {selectedYear} {isLeapYear(selectedYear) ? '(Leap Year)' : ''}
            </p>
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center space-x-3">
          
          {/* Year select slide */}
          <div className="flex items-center space-x-1.5 bg-brand-charcoal/5 p-1 rounded-full border border-brand-muted/10">
            {[2026, 2027, 2028].map((y) => (
              <button
                key={y}
                onClick={() => {
                  setSelectedYear(y);
                  soundEngine.playClick();
                }}
                className={`px-3 py-1 text-xs font-mono rounded-full font-medium transition-all ${
                  selectedYear === y
                    ? 'bg-brand-charcoal text-[#FAF9F5] shadow-xs'
                    : 'text-brand-muted hover:text-brand-charcoal'
                }`}
              >
                {y}
              </button>
            ))}
          </div>

          {/* Sound Synthesizer toggle */}
          <button
            onClick={toggleSound}
            className={`p-2 rounded-full cursor-pointer transition-all border ${
              soundEnabled
                ? 'bg-brand-accent/10 border-brand-accent/30 text-brand-accent'
                : 'bg-white border-brand-muted/10 text-brand-muted hover:text-brand-charcoal'
            }`}
            title={soundEnabled ? 'Mute micro-interaction sound waves' : 'Unmute micro-interaction sound waves'}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
        </div>
      </header>

      {/* WORKSPACE AREA */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 lg:p-12 space-y-8">
        
        {/* VIEW MODE SELECTOR (WIDGET SIMULATION TABS) */}
        <div className="flex flex-col items-center justify-between border-b border-brand-charcoal/5 pb-6 gap-4 sm:flex-row">
          <div>
            <h2 className="text-xl md:text-2xl font-serif text-brand-charcoal">
              Aesthetic Timepiece
            </h2>
            <p className="text-xs text-brand-muted">
              Toggle widget views to preview the countdown inside physical, minimal home-screen layouts.
            </p>
          </div>
          
          <div className="flex items-center space-x-1.5 bg-brand-charcoal/5 p-1 rounded-full border border-brand-muted/10 self-end sm:self-auto">
            <button
              onClick={() => { setWidgetSize('full'); soundEngine.playClick(); }}
              className={`px-3 py-1.5 text-xs font-mono font-medium rounded-full flex items-center space-x-1.5 transition-all ${
                widgetSize === 'full'
                  ? 'bg-brand-charcoal text-[#FAF9F5]'
                  : 'text-brand-muted hover:text-brand-charcoal'
              }`}
            >
              <Layers size={12} />
              <span>Full Analytics</span>
            </button>
            <button
              onClick={() => { setWidgetSize('lg'); soundEngine.playClick(); }}
              className={`px-3 py-1.5 text-xs font-mono font-medium rounded-full flex items-center space-x-1.5 transition-all ${
                widgetSize === 'lg'
                  ? 'bg-brand-charcoal text-[#FAF9F5]'
                  : 'text-brand-muted hover:text-brand-charcoal'
              }`}
            >
              <Grid size={12} />
              <span>Large 4x4</span>
            </button>
            <button
              onClick={() => { setWidgetSize('md'); soundEngine.playClick(); }}
              className={`px-3 py-1.5 text-xs font-mono font-medium rounded-full flex items-center space-x-1.5 transition-all ${
                widgetSize === 'md'
                  ? 'bg-brand-charcoal text-[#FAF9F5]'
                  : 'text-brand-muted hover:text-brand-charcoal'
              }`}
            >
              <ChevronRight size={12} className="rotate-90" />
              <span>Medium 4x2</span>
            </button>
            <button
              onClick={() => { setWidgetSize('sm'); soundEngine.playClick(); }}
              className={`px-3 py-1.5 text-xs font-mono font-medium rounded-full flex items-center space-x-1.5 transition-all ${
                widgetSize === 'sm'
                  ? 'bg-brand-charcoal text-[#FAF9F5]'
                  : 'text-brand-muted hover:text-brand-charcoal'
              }`}
            >
              <Target size={12} />
              <span>Small 2x2</span>
            </button>
          </div>
        </div>

        {/* =========================================
            IF IN FULL VIEW (DEFAULT INTUITIVE DASHBOARD)
            ========================================= */}
        {widgetSize === 'full' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* LEFT / HERO CORE COUNTDOWN ZONE (col-span-5) */}
            <section className="lg:col-span-5 space-y-6">
              
              {/* Premium Interactive Alabaster Clock-Face */}
              <div className="bg-white rounded-3xl p-6 md:p-8 border border-brand-muted/10 shadow-sm relative overflow-hidden flex flex-col justify-between aspect-square">
                
                {/* Background decorative alignment indicators */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-brand-accent/5 rounded-full filter blur-xl opacity-40 pointer-events-none" />
                
                {/* Clock Header */}
                <div className="flex justify-between items-start z-2">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-brand-muted font-bold">
                      Progress of {selectedYear}
                    </span>
                    <div className="flex items-center space-x-1.5 mt-0.5">
                      <span className="h-2 w-2 rounded-full bg-brand-accent animate-ping" />
                      <span className="text-xs font-mono font-medium text-brand-charcoal/80">Real-Time Ticker</span>
                    </div>
                  </div>
                  
                  {/* Refresh Rate Controls */}
                  <div className="flex items-center space-x-1 text-[10px] font-mono text-brand-muted bg-brand-charcoal/5 p-0.5 rounded-md">
                    <button 
                      onClick={() => { setRefreshRate('fluid'); soundEngine.playClick(); }} 
                      className={`px-1.5 py-0.5 rounded ${refreshRate === 'fluid' ? 'bg-white text-brand-charcoal font-semibold shadow-xs' : ''}`}
                    >
                      FLUID
                    </button>
                    <button 
                      onClick={() => { setRefreshRate('eco'); soundEngine.playClick(); }} 
                      className={`px-1.5 py-0.5 rounded ${refreshRate === 'eco' ? 'bg-white text-brand-charcoal font-semibold shadow-xs' : ''}`}
                    >
                      ECO
                    </button>
                  </div>
                </div>

                {/* Central massive high-precision countdown display */}
                <div className="my-auto py-4 z-2">
                  <div className="text-[12px] font-mono text-brand-muted tracking-wide mb-1 uppercase">
                    Year Elapsed
                  </div>
                  <div className="flex items-baseline font-display">
                    {/* Extract main percentage and decimal precision digits */}
                    <span className="text-5xl md:text-6xl font-bold tracking-tight text-brand-charcoal font-display">
                      {Math.floor(stats.percentagePassed)}
                    </span>
                    <span className="text-2xl md:text-3xl font-medium tracking-tight text-brand-accent font-display">
                      .{(stats.percentagePassed % 1).toFixed(6).slice(2)}%
                    </span>
                  </div>
                  
                  {/* Custom progress rail with tick marks */}
                  <div className="w-full mt-4 h-2 bg-brand-charcoal/5 rounded-full overflow-hidden relative border border-black/[0.02]">
                    <div 
                      className="absolute left-0 top-0 h-full bg-gradient-to-r from-brand-charcoal to-brand-accent rounded-full transition-all duration-300" 
                      style={{ width: `${stats.percentagePassed}%` }}
                    />
                  </div>
                </div>

                {/* Micro-metrics details row at base */}
                <div className="grid grid-cols-2 gap-4 border-t border-brand-charcoal/5 pt-5 z-2">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-brand-muted block">Days Remaining</span>
                    <span className="font-display font-medium text-[20px] text-brand-charcoal font-mono leading-tight">
                      {Math.floor(stats.daysRemaining)}
                      <span className="text-xs font-mono font-normal text-brand-muted">.{(stats.daysRemaining % 1).toFixed(4).substring(2)}d</span>
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono uppercase text-brand-muted block">Total Completed</span>
                    <span className="font-display font-semibold text-[20px] text-brand-charcoal leading-tight">
                      {stats.completedMonthsCount} <span className="text-xs font-mono font-normal text-brand-muted">/ 12 months</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Digital Sandglass / Metric Countdown List */}
              <div className="bg-white rounded-3xl p-6 border border-brand-muted/10 shadow-sm space-y-4">
                <h3 className="font-display font-semibold text-[15px] text-brand-charcoal border-b border-brand-charcoal/5 pb-2">
                  System Chronometrics
                </h3>
                
                <div className="space-y-3">
                  {/* Secondary detailed counters */}
                  <div className="flex justify-between items-center sm:grid sm:grid-cols-2 lg:flex lg:justify-between">
                    <span className="text-xs text-brand-muted font-medium flex items-center space-x-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                      <span>Business Days Left</span>
                    </span>
                    <span className="text-xs font-mono font-bold text-brand-charcoal">{businessDaysLeft} days</span>
                  </div>

                  <div className="flex justify-between items-center sm:grid sm:grid-cols-2 lg:flex lg:justify-between">
                    <span className="text-xs text-brand-muted font-medium flex items-center space-x-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                      <span>Weekend Days Left</span>
                    </span>
                    <span className="text-xs font-mono font-bold text-brand-charcoal">{weekendsLeft} days</span>
                  </div>

                  <div className="flex justify-between items-center sm:grid sm:grid-cols-2 lg:flex lg:justify-between">
                    <span className="text-xs text-brand-muted font-medium flex items-center space-x-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#E36441]" />
                      <span>Hours Left</span>
                    </span>
                    <span className="text-xs font-mono font-bold text-brand-charcoal">
                      {stats.hoursRemaining.toLocaleString(undefined, { maximumFractionDigits: 0 })} hrs
                    </span>
                  </div>

                  <div className="flex justify-between items-center sm:grid sm:grid-cols-2 lg:flex lg:justify-between">
                    <span className="text-xs text-brand-muted font-medium flex items-center space-x-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      <span>Seconds Remaining</span>
                    </span>
                    <span className="text-xs font-mono font-bold text-brand-charcoal">
                      {stats.secondsRemaining.toLocaleString()}s
                    </span>
                  </div>
                </div>

                {/* Beautiful Quarterly Season Wheel (Linear block timeline) */}
                <div className="pt-3 border-t border-brand-charcoal/5 space-y-2">
                  <div className="text-[10px] font-mono text-brand-muted uppercase tracking-wider">
                    Seasonal Quarters
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    <div>
                      <div className="h-1.5 w-full bg-brand-charcoal/10 rounded-full overflow-hidden">
                        <div className="h-full bg-brand-charcoal/80" style={{ width: `${q1Percent}%` }} />
                      </div>
                      <span className="text-[9px] font-mono text-brand-muted">Q1</span>
                    </div>
                    <div>
                      <div className="h-1.5 w-full bg-brand-charcoal/10 rounded-full overflow-hidden">
                        <div className="h-full bg-brand-charcoal/80" style={{ width: `${q2Percent}%` }} />
                      </div>
                      <span className="text-[9px] font-mono text-brand-muted">Q2</span>
                    </div>
                    <div>
                      <div className="h-1.5 w-full bg-brand-charcoal/10 rounded-full overflow-hidden">
                        <div className="h-full bg-brand-charcoal/80" style={{ width: `${q3Percent}%` }} />
                      </div>
                      <span className="text-[9px] font-mono text-brand-muted">Q3</span>
                    </div>
                    <div>
                      <div className="h-1.5 w-full bg-brand-charcoal/10 rounded-full overflow-hidden">
                        <div className="h-full bg-brand-charcoal/80" style={{ width: `${q4Percent}%` }} />
                      </div>
                      <span className="text-[9px] font-mono text-brand-muted">Q4</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* RIGHT WORKSPACE ZONE (col-span-7) */}
            <section className="lg:col-span-7 space-y-6">
              
              {/* Workspace Navigation Header tabs */}
              <div className="bg-white rounded-3xl p-6 border border-brand-muted/10 shadow-sm">
                <div className="flex border-b border-brand-charcoal/5 pb-3 mb-6 space-x-6">
                  <button
                    onClick={() => { setActiveWorkspaceTab('grid'); soundEngine.playClick(); }}
                    className={`pb-3 text-sm font-display font-semibold transition-all relative cursor-pointer ${
                      activeWorkspaceTab === 'grid'
                        ? 'text-brand-charcoal'
                        : 'text-brand-muted hover:text-brand-charcoal'
                    }`}
                  >
                    <span>Full Year Matrix</span>
                    {activeWorkspaceTab === 'grid' && (
                      <div className="absolute bottom-[-1px] left-0 w-full h-[2px] bg-brand-accent rounded-full" />
                    )}
                  </button>
                  <button
                    onClick={() => { setActiveWorkspaceTab('milestones'); soundEngine.playClick(); }}
                    className={`pb-3 text-sm font-display font-semibold transition-all relative cursor-pointer ${
                      activeWorkspaceTab === 'milestones'
                        ? 'text-brand-charcoal'
                        : 'text-brand-muted hover:text-brand-charcoal'
                    }`}
                  >
                    <span>Track Milestones</span>
                    {activeWorkspaceTab === 'milestones' && (
                      <div className="absolute bottom-[-1px] left-0 w-full h-[2px] bg-brand-accent rounded-full" />
                    )}
                  </button>
                  <button
                    onClick={() => { setActiveWorkspaceTab('customize'); soundEngine.playClick(); }}
                    className={`pb-3 text-sm font-display font-semibold transition-all relative cursor-pointer ${
                      activeWorkspaceTab === 'customize'
                        ? 'text-brand-charcoal'
                        : 'text-brand-muted hover:text-brand-charcoal'
                    }`}
                  >
                    <span>Add Custom Target</span>
                    {activeWorkspaceTab === 'customize' && (
                      <div className="absolute bottom-[-1px] left-0 w-full h-[2px] bg-brand-accent rounded-full" />
                    )}
                  </button>
                </div>

                {/* Tab content containers */}
                {activeWorkspaceTab === 'grid' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center bg-brand-charcoal/[0.02] p-3.5 rounded-xl border border-brand-muted/5">
                      <div className="flex items-center space-x-2">
                        <Info size={14} className="text-brand-muted" />
                        <span className="text-xs text-brand-muted">
                          Tap any calendar day cell below to print statistics for that date.
                        </span>
                      </div>
                    </div>

                    <CalendarGrid 
                      months={months} 
                      widgetSize="lg" 
                      onDayClick={handleSelectDay}
                      selectedDay={selectedDayInfo}
                    />

                    {/* Expandable info tray for selected day */}
                    {selectedDayExplainer && (
                      <div className="mt-4 p-4 rounded-xl border border-brand-accent/25 bg-brand-accent/[0.01] flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <div className="text-[10px] font-mono text-brand-accent uppercase tracking-widest font-semibold flex items-center space-x-1">
                            <Sparkles size={10} /> 
                            <span>Day Inspector</span>
                          </div>
                          <h4 className="font-display font-bold text-base text-brand-charcoal mt-1">
                            {selectedDayExplainer.dateStr}
                          </h4>
                          <p className="text-xs text-brand-muted mt-0.5">
                            {selectedDayExplainer.isToday ? 'This day is today!' : 'Selected query date.'}
                          </p>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 border-t md:border-t-0 md:border-l border-brand-muted/10 pt-3 md:pt-0 md:pl-6">
                          <div>
                            <span className="text-[9px] font-mono text-brand-muted block">Month Completion</span>
                            <span className="text-sm font-mono font-semibold text-brand-charcoal">{selectedDayExplainer.percentagePassedInMonth}%</span>
                          </div>
                          <div>
                            <span className="text-[9px] font-mono text-brand-muted block font-sans">Days Elapsed</span>
                            <span className="text-sm font-mono font-semibold text-brand-charcoal">{selectedDayExplainer.daysPassedInMonth}d</span>
                          </div>
                          <div>
                            <span className="text-[9px] font-mono text-brand-muted block">Days Remaining</span>
                            <span className="text-sm font-mono font-semibold text-brand-accent">{selectedDayExplainer.daysRemainingInMonth}d</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeWorkspaceTab === 'milestones' && (
                  <div>
                    <MilestoneTracker 
                      milestones={milestones} 
                      widgetSize="lg" 
                      onRemoveMilestone={handleRemoveMilestone}
                      now={now}
                    />
                  </div>
                )}

                {activeWorkspaceTab === 'customize' && (
                  <div className="space-y-6">
                    <div className="border-b border-brand-charcoal/5 pb-4">
                      <h3 className="font-display font-bold text-[17px] text-brand-charcoal">
                        Set a Custom Countdown Target
                      </h3>
                      <p className="text-xs text-brand-muted mt-1">
                        Commit to a specific deadline, focus topic, or personal ambition before the year runs out.
                      </p>
                    </div>

                    <form onSubmit={handleAddMilestone} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-semibold font-mono text-brand-charcoal block mb-1">
                            Goal Name *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Read 15 books, Product Launch, Marathon Run"
                            value={newGoalName}
                            onChange={(e) => setNewGoalName(e.target.value)}
                            className="w-full bg-brand-charcoal/5 focus:bg-white border border-transparent focus:border-brand-accent/50 rounded-lg p-2.5 text-xs text-brand-charcoal outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold font-mono text-brand-charcoal block mb-1">
                            Target Date *
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={newGoalMonth}
                              onChange={(e) => setNewGoalMonth(e.target.value)}
                              className="w-full bg-brand-charcoal/5 focus:bg-white border select-element border-transparent rounded-lg p-2.5 text-xs text-brand-charcoal outline-none cursor-pointer"
                            >
                              <option value="0">January</option>
                              <option value="1">February</option>
                              <option value="2">March</option>
                              <option value="3">April</option>
                              <option value="4">May</option>
                              <option value="5">June</option>
                              <option value="6">July</option>
                              <option value="7">August</option>
                              <option value="8">September</option>
                              <option value="9">October</option>
                              <option value="10">November</option>
                              <option value="11">December</option>
                            </select>
                            <input
                              type="number"
                              min="1"
                              max="31"
                              value={newGoalDay}
                              onChange={(e) => setNewGoalDay(e.target.value)}
                              className="w-full bg-brand-charcoal/5 focus:bg-white border border-transparent focus:border-brand-accent/50 rounded-lg p-2.5 text-xs text-brand-charcoal outline-none transition-all text-center"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-semibold font-mono text-brand-charcoal block mb-1">
                          Brief Subtext description
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Daily commitments to stay fit and active before the ball drops."
                          value={newGoalDesc}
                          onChange={(e) => setNewGoalDesc(e.target.value)}
                          className="w-full bg-brand-charcoal/5 focus:bg-white border border-transparent focus:border-brand-accent/50 rounded-lg p-2.5 text-xs text-brand-charcoal outline-none transition-all"
                        />
                      </div>

                      <div className="flex justify-end pt-2">
                        <button
                          type="submit"
                          className="px-4 py-2 bg-brand-charcoal hover:bg-black text-[#FAF9F5] text-xs font-mono rounded-lg transition-all flex items-center space-x-1.5 cursor-pointer shadow-sm"
                        >
                          <Plus size={14} />
                          <span>Register Target</span>
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {/* =========================================
            IF IN SIMULATED PHONE PLACEMENT VIEWS
            ========================================= */}
        {widgetSize !== 'full' && (
          <div className="flex flex-col items-center py-6">
            
            {/* Widget Container Device Shield Frame */}
            <div className="bg-white rounded-3xl p-5 border border-brand-muted/15 shadow-md flex flex-col justify-between max-w-full relative">
              <div className="absolute top-2 right-4 text-[9px] font-mono text-brand-muted uppercase tracking-widest flex items-center space-x-1">
                <span>iOS Widget Mode</span>
              </div>

              {/* RENDER DETAILED ACTIVE SIZE */}
              
              {/* LARGE 4x4 FRAME */}
              {widgetSize === 'lg' && (
                <div className="w-[320px] h-[320px] flex flex-col justify-between p-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-mono text-brand-muted block uppercase tracking-wider font-semibold">
                        YEAR PROGRESSION
                      </span>
                      <h4 className="font-display font-extrabold text-[24px] text-brand-charcoal -mt-1 leading-none">
                        {Math.floor(stats.percentagePassed)}
                        <span className="text-sm font-semibold text-brand-accent">
                          .{(stats.percentagePassed % 1).toFixed(4).substring(2)}%
                        </span>
                      </h4>
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-white bg-brand-charcoal px-2 py-0.5 rounded">
                      {selectedYear}
                    </span>
                  </div>

                  {/* Micro grid display representation */}
                  <CalendarGrid months={months} widgetSize="sm" />

                  {/* Immediate milestones checklist preview */}
                  <div className="pt-2 border-t border-brand-charcoal/5">
                    <MilestoneTracker 
                      milestones={milestones} 
                      widgetSize="sm" 
                      now={now}
                    />
                  </div>

                  <div className="flex justify-between text-[10px] font-mono text-brand-muted pt-2 border-t border-brand-charcoal/5">
                    <span>Days Left:</span>
                    <span className="font-bold text-brand-charcoal">{Math.floor(stats.daysRemaining)} days</span>
                  </div>
                </div>
              )}

              {/* MEDIUM 4x2 FRAME */}
              {widgetSize === 'md' && (
                <div className="w-[320px] h-[150px] flex flex-col justify-between p-2">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-[9px] font-mono text-brand-muted uppercase tracking-wider font-semibold block">
                        UNTIL {selectedYear} FINALE
                      </span>
                      <h4 className="font-display font-extrabold text-[22px] tracking-tight text-brand-charcoal mt-0.5 leading-none">
                        {Math.floor(stats.percentagePassed)}
                        <span className="text-xs text-brand-accent">
                          .{(stats.percentagePassed % 1).toFixed(4).substring(2)}%
                        </span>
                      </h4>
                    </div>
                    <span className="text-[16px] font-mono font-bold text-brand-accent">
                      {Math.floor(stats.daysRemaining)} <span className="text-[10px] text-brand-muted uppercase block text-right font-normal">days left</span>
                    </span>
                  </div>

                  {/* Linear Month completion steps indicators */}
                  <CalendarGrid months={months} widgetSize="sm" />

                  {/* Micro summary */}
                  <div className="text-[9px] font-mono text-brand-muted flex justify-between pt-1">
                    <span>Weeks remain: {stats.weeksRemaining.toFixed(1)}</span>
                    <span>Months elapsed: {stats.completedMonthsCount} / 12</span>
                  </div>
                </div>
              )}

              {/* SMALL 2x2 FRAME */}
              {widgetSize === 'sm' && (
                <div className="w-[150px] h-[150px] flex flex-col justify-between p-1.5 text-center">
                  <div>
                    <span className="text-[9px] font-mono text-brand-muted uppercase tracking-wide block font-semibold">
                      {selectedYear} LEFT
                    </span>
                    <h3 className="font-display font-extrabold text-[28px] tracking-tighter text-brand-charcoal mt-1 leading-none">
                      {Math.floor(100 - stats.percentagePassed)}%
                    </h3>
                  </div>

                  {/* Linear gauge */}
                  <div className="w-full bg-brand-charcoal/5 h-1.5 rounded-full overflow-hidden mt-1 text-left">
                    <div className="h-full bg-brand-charcoal rounded-full" style={{ width: `${stats.percentagePassed}%` }} />
                  </div>

                  <div>
                    <span className="text-[16px] font-mono font-bold text-brand-accent block">
                      {Math.floor(stats.daysRemaining)}
                    </span>
                    <span className="text-[8px] font-mono text-brand-muted uppercase tracking-wider block -mt-1">
                      DAYS LEFT
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Helper text below device widget */}
            <p className="text-xs text-brand-muted text-center max-w-sm mt-6 font-mono bg-white p-3 rounded-xl border border-brand-muted/10 leading-relaxed">
              This simulated view renders how the widget sits visually inside your device home layouts. Perfect for minimal aesthetic setups!
            </p>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="border-t border-brand-charcoal/5 bg-white py-6 px-6 mt-12 text-center text-xs font-mono text-brand-muted">
        <p>
          Designed in Alabaster Gold. &copy; {selectedYear} Countdown. Real-time Clock running accurately.
        </p>
      </footer>
    </div>
  );
}
