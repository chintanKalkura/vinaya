import { useMemo } from 'react';
import { Habit } from '../../types/habit';
import { CadenceStatus, getCadenceStatus } from '../../utils/cadence';
import { getHoursToday, habitMarkers } from '../../utils/hours';

export interface HoursVisualState {
  hoursToday: number;
}

export interface HabitVisual {
  status: CadenceStatus;
  hours: HoursVisualState | null;
}

// Memoized on the habit, which keeps its object while unchanged (R5)
export function useHabitVisual(habit: Habit, todayKey: string): HabitVisual {
  return useMemo(() => {
    const status = getCadenceStatus(
      habitMarkers(habit),
      habit.cadence,
      habit.target,
      todayKey,
      habit.streakFreeze,
    );
    const hours =
      habit.type === 'Hours'
        ? { hoursToday: getHoursToday(habit, todayKey) }
        : null;
    return { status, hours };
  }, [habit, todayKey]);
}
