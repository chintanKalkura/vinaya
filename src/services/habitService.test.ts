import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  InvalidHabitError,
  InvalidMarkError,
  createHabit,
  deleteHabit,
  updateHabit,
  markHabitDone,
  setHabitHours,
  setPastDays,
  toggleHabitDone,
  unmarkHabitDone,
} from './habitService';
import {
  saveHabits,
  loadHabits,
  loadHabitGroups,
  loadTombstones,
  saveHabitGroups,
  StorageReadError,
} from '../storage/habitStorage';
import { Habit } from '../types/habit';
import { HabitGroup } from '../types/habitGroup';
import { DEFAULT_DRAFT, NewHabitDraft } from '../utils/newHabit';
import { DEFAULT_HABIT_LIMITS } from '../types/habitConfig';
import { addDays } from '../utils/dates';

const TODAY = '2024-06-15';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'habit-1',
    name: 'Drink Water',
    cadence: 'Day',
    type: 'Checkmark',
    streakFreezeInterval: 7,
    status: 'active',
    sortOrder: 0,
    createdAt: 0,
    recentLog: [],
    history: [],
    ...overrides,
  };
}

// An Any group holding one Checkmark and one Hours habit:
// docs/feature-development/release-1-readiness/hours-habits-in-any-group.md
function mixedAnyGroup(): HabitGroup {
  return {
    id: 'mixed',
    name: 'Mixed',
    cadence: 'Day',
    groupType: 'Any',
    habitIds: ['habit-1', 'habit-2'],
    streakFreezeInterval: 7,
    status: 'active',
    sortOrder: 0,
    createdAt: 0,
    recentLog: [],
    history: [],
  };
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('markHabitDone', () => {
  it('adds a marker entry to recentLog and history', async () => {
    await saveHabits({ 'habit-1': makeHabit() });

    const updated = await markHabitDone('habit-1', TODAY);

    expect(updated.recentLog).toEqual([
      { date: TODAY, kind: 'marker', value: 1 },
    ]);
    expect(updated.history).toEqual([
      { date: TODAY, kind: 'marker', value: 1 },
    ]);
  });

  it('is idempotent when called twice for the same day', async () => {
    await saveHabits({ 'habit-1': makeHabit() });

    await markHabitDone('habit-1', TODAY);
    const updated = await markHabitDone('habit-1', TODAY);

    expect(updated.recentLog).toHaveLength(1);
    expect(updated.history).toHaveLength(1);
  });

  it.each(['Week', 'Month', 'Year'] as const)(
    'marks a %s-cadence habit for today',
    async cadence => {
      await saveHabits({ 'habit-1': makeHabit({ cadence, target: 2 }) });

      const updated = await markHabitDone('habit-1', TODAY);

      expect(updated.history).toEqual([
        { date: TODAY, kind: 'marker', value: 1 },
      ]);
    },
  );

  it('unmarks a Week-cadence habit', async () => {
    await saveHabits({ 'habit-1': makeHabit({ cadence: 'Week', target: 2 }) });

    await markHabitDone('habit-1', TODAY);
    const updated = await unmarkHabitDone('habit-1', TODAY);

    expect(updated.history).toEqual([]);
  });

  it('throws InvalidMarkError for an Hours-type habit', async () => {
    await saveHabits({ 'habit-1': makeHabit({ type: 'Hours' }) });

    await expect(markHabitDone('habit-1', TODAY)).rejects.toThrow(
      InvalidMarkError,
    );
  });

  it('throws InvalidMarkError for an unknown habit id', async () => {
    await saveHabits({});

    await expect(markHabitDone('missing', TODAY)).rejects.toThrow(
      InvalidMarkError,
    );
  });

  it('persists the updated habit to storage', async () => {
    await saveHabits({ 'habit-1': makeHabit() });

    await markHabitDone('habit-1', TODAY);

    const habits = await loadHabits();
    expect(habits['habit-1'].recentLog).toEqual([
      { date: TODAY, kind: 'marker', value: 1 },
    ]);
  });

  it('caps recentLog at the configured limit, dropping the oldest entry', async () => {
    // newest-first: index 0 is yesterday, last index is the oldest entry
    const full = Array.from(
      { length: DEFAULT_HABIT_LIMITS.recentLogSize },
      (_, i) => ({
        date: addDays(TODAY, -(i + 1)),
        kind: 'marker' as const,
        value: 1,
      }),
    );
    const oldestDate = full[full.length - 1].date;
    await saveHabits({ 'habit-1': makeHabit({ recentLog: full }) });

    const updated = await markHabitDone('habit-1', TODAY);

    expect(updated.recentLog).toHaveLength(DEFAULT_HABIT_LIMITS.recentLogSize);
    expect(updated.recentLog[0].date).toBe(TODAY);
    expect(updated.recentLog.find(e => e.date === oldestDate)).toBeUndefined();
  });
});

describe('toggleHabitDone', () => {
  it('should mark an unmarked habit and unmark a marked one', async () => {
    await saveHabits({ 'habit-1': makeHabit() });

    const marked = await toggleHabitDone('habit-1', TODAY);
    const unmarked = await toggleHabitDone('habit-1', TODAY);

    expect([marked.recentLog.length, unmarked.recentLog.length]).toEqual([
      1, 0,
    ]);
  });

  it('should leave a habit unmarked after a fast double tap', async () => {
    await saveHabits({ 'habit-1': makeHabit() });

    await Promise.all([
      toggleHabitDone('habit-1', TODAY),
      toggleHabitDone('habit-1', TODAY),
    ]);

    expect((await loadHabits())['habit-1'].history).toEqual([]);
  });
});

describe('unmarkHabitDone', () => {
  it('removes the marker entry from both recentLog and history', async () => {
    const entry = { date: TODAY, kind: 'marker' as const, value: 1 };
    await saveHabits({
      'habit-1': makeHabit({ recentLog: [entry], history: [entry] }),
    });

    const updated = await unmarkHabitDone('habit-1', TODAY);

    expect(updated.recentLog).toEqual([]);
    expect(updated.history).toEqual([]);
  });

  it('is a no-op when today is not marked', async () => {
    const habit = makeHabit();
    await saveHabits({ 'habit-1': habit });

    const updated = await unmarkHabitDone('habit-1', TODAY);

    expect(updated).toEqual(habit);
  });

  it('throws InvalidMarkError for a non-Day/non-Checkmark habit', async () => {
    await saveHabits({ 'habit-1': makeHabit({ type: 'Hours' }) });

    await expect(unmarkHabitDone('habit-1', TODAY)).rejects.toThrow(
      InvalidMarkError,
    );
  });

  it('round trips with markHabitDone, leaving recentLog and history unchanged', async () => {
    const D1 = { date: '2024-06-14', kind: 'marker' as const, value: 1 };
    const D2 = { date: '2024-06-13', kind: 'marker' as const, value: 1 };
    await saveHabits({
      'habit-1': makeHabit({ recentLog: [D1, D2], history: [D2, D1] }),
    });

    await markHabitDone('habit-1', TODAY);
    const final = await unmarkHabitDone('habit-1', TODAY);

    expect(final.recentLog).toEqual([D1, D2]);
    expect(final.history).toEqual([D2, D1]);
  });
});

describe('setHabitHours', () => {
  const hoursHabit = (overrides: Partial<Habit> = {}) =>
    makeHabit({ type: 'Hours', targetHours: 1, ...overrides });

  it("should add today's hours entry to recentLog and history", async () => {
    await saveHabits({ 'habit-1': hoursHabit() });

    const updated = await setHabitHours('habit-1', 3, TODAY);

    expect(updated.history).toEqual([{ date: TODAY, kind: 'hours', value: 3 }]);
  });

  it("should replace today's entry when hours are logged again", async () => {
    await saveHabits({ 'habit-1': hoursHabit() });

    await setHabitHours('habit-1', 3, TODAY);
    const updated = await setHabitHours('habit-1', 5, TODAY);

    expect(updated.recentLog).toEqual([
      { date: TODAY, kind: 'hours', value: 5 },
    ]);
  });

  it("should remove today's entry when 0 hours are logged", async () => {
    await saveHabits({ 'habit-1': hoursHabit() });

    await setHabitHours('habit-1', 3, TODAY);
    const updated = await setHabitHours('habit-1', 0, TODAY);

    expect(updated.history).toEqual([]);
  });

  it('should complete an Any group once the hours reach the target', async () => {
    await saveHabits({
      'habit-1': makeHabit(),
      'habit-2': hoursHabit({ id: 'habit-2', targetHours: 2 }),
    });
    await saveHabitGroups({ mixed: mixedAnyGroup() });

    await setHabitHours('habit-2', 1, TODAY);
    const below = (await loadHabitGroups()).mixed.recentLog;
    await setHabitHours('habit-2', 2, TODAY);

    expect([below, (await loadHabitGroups()).mixed.recentLog]).toEqual([
      [],
      [{ date: TODAY, kind: 'marker', value: 1 }],
    ]);
  });

  it('should keep earlier days when logging today', async () => {
    const earlier = {
      date: addDays(TODAY, -1),
      kind: 'hours' as const,
      value: 2,
    };
    await saveHabits({
      'habit-1': hoursHabit({ recentLog: [earlier], history: [earlier] }),
    });

    const updated = await setHabitHours('habit-1', 1, TODAY);

    expect(updated.recentLog).toEqual([
      { date: TODAY, kind: 'hours', value: 1 },
      earlier,
    ]);
  });

  it('should cap logged hours at 24', async () => {
    await saveHabits({ 'habit-1': hoursHabit() });

    const updated = await setHabitHours('habit-1', 30, TODAY);

    expect(updated.recentLog[0].value).toBe(24);
  });

  it('should persist the updated habit', async () => {
    await saveHabits({ 'habit-1': hoursHabit() });

    await setHabitHours('habit-1', 2, TODAY);

    expect((await loadHabits())['habit-1'].recentLog).toEqual([
      { date: TODAY, kind: 'hours', value: 2 },
    ]);
  });

  it.each(['Week', 'Month', 'Year'] as const)(
    'should log hours for a %s-cadence Hours habit',
    async cadence => {
      await saveHabits({ 'habit-1': hoursHabit({ cadence, target: 2 }) });

      const updated = await setHabitHours('habit-1', 3, TODAY);

      expect(updated.history).toEqual([
        { date: TODAY, kind: 'hours', value: 3 },
      ]);
    },
  );

  it('should throw InvalidMarkError for a Checkmark habit', async () => {
    await saveHabits({ 'habit-1': makeHabit() });

    await expect(setHabitHours('habit-1', 2, TODAY)).rejects.toBeInstanceOf(
      InvalidMarkError,
    );
  });

  it('should sync the group log when the group target is reached and lost', async () => {
    await saveHabits({ 'habit-1': hoursHabit() });
    await saveHabitGroups({
      g: {
        id: 'g',
        name: 'Stay Productive',
        cadence: 'Day',
        groupType: 'Hours',
        habitIds: ['habit-1'],
        targetHours: 3,
        streakFreezeInterval: 7,
        status: 'active',
        sortOrder: 0,
        createdAt: 0,
        recentLog: [],
        history: [],
      },
    });

    await setHabitHours('habit-1', 3, TODAY);
    const reached = (await loadHabitGroups()).g.recentLog;
    await setHabitHours('habit-1', 2, TODAY);
    const lost = (await loadHabitGroups()).g.recentLog;

    expect([reached, lost]).toEqual([
      [{ date: TODAY, kind: 'marker', value: 1 }],
      [],
    ]);
  });
});

describe('streak freezes on marking', () => {
  // Marked on the `days` days before TODAY
  const daysBefore = (days: number) =>
    Array.from({ length: days }, (_, i) => ({
      date: addDays(TODAY, -(i + 1)),
      kind: 'marker' as const,
      value: 1,
    }));

  it('earns a freeze when marking reaches a multiple of N', async () => {
    const log = daysBefore(6);
    await saveHabits({
      'habit-1': makeHabit({ recentLog: log, history: [...log].reverse() }),
    });

    const updated = await markHabitDone('habit-1', TODAY);

    expect(updated.streakFreeze).toEqual({
      available: 1,
      earnedAtStreak: 7,
      frozenDates: [],
    });
  });

  it('undoes the freeze earned today when today is unmarked', async () => {
    const log = daysBefore(6);
    await saveHabits({
      'habit-1': makeHabit({ recentLog: log, history: [...log].reverse() }),
    });
    await markHabitDone('habit-1', TODAY);

    const updated = await unmarkHabitDone('habit-1', TODAY);

    expect(updated.streakFreeze?.available).toBe(0);
  });

  it('earns a freeze when logged hours reach a multiple of N', async () => {
    const log = Array.from({ length: 2 }, (_, i) => ({
      date: addDays(TODAY, -(i + 1)),
      kind: 'hours' as const,
      value: 2,
    }));
    await saveHabits({
      'habit-1': makeHabit({
        type: 'Hours',
        targetHours: 2,
        streakFreezeInterval: 3,
        recentLog: log,
        history: [...log].reverse(),
      }),
    });

    const updated = await setHabitHours('habit-1', 2, TODAY);

    expect(updated.streakFreeze?.available).toBe(1);
  });

  it('saves the earned freeze', async () => {
    const log = daysBefore(6);
    await saveHabits({
      'habit-1': makeHabit({ recentLog: log, history: [...log].reverse() }),
    });

    await markHabitDone('habit-1', TODAY);

    expect((await loadHabits())['habit-1'].streakFreeze?.available).toBe(1);
  });
});

describe('createHabit', () => {
  const draft = (overrides: Partial<NewHabitDraft> = {}): NewHabitDraft => ({
    ...DEFAULT_DRAFT,
    name: 'Morning run',
    ...overrides,
  });
  const group = (overrides: Partial<HabitGroup> = {}): HabitGroup => ({
    id: 'g',
    name: 'Fitness',
    cadence: 'Day',
    groupType: 'All',
    habitIds: ['habit-1'],
    streakFreezeInterval: 7,
    status: 'active',
    sortOrder: 0,
    createdAt: 0,
    recentLog: [],
    history: [],
    ...overrides,
  });

  it('should throw and save nothing when the stored habits cannot be read', async () => {
    await AsyncStorage.setItem('habits_v2', '{not json');
    const multiSet = jest.spyOn(AsyncStorage, 'multiSet');
    multiSet.mockClear();

    await expect(createHabit(draft(), TODAY)).rejects.toBeInstanceOf(
      StorageReadError,
    );
    const keys = multiSet.mock.calls.flatMap(([pairs]) =>
      pairs.map(([key]) => key),
    );
    expect(keys).not.toContain('habits_v2');
  });

  it('saves the habit with the defaults', async () => {
    const created = await createHabit(draft(), TODAY);

    expect((await loadHabits())[created.id]).toMatchObject({
      name: 'Morning run',
      cadence: 'Day',
      type: 'Checkmark',
      streakFreezeInterval: 7,
      status: 'active',
    });
  });

  it('adds the habit last in sort order', async () => {
    await saveHabits({ 'habit-1': makeHabit({ sortOrder: 4 }) });

    expect((await createHabit(draft(), TODAY)).sortOrder).toBe(5);
  });

  it('gives each habit its own id', async () => {
    const a = await createHabit(draft(), TODAY);
    const b = await createHabit(draft(), TODAY);

    expect(a.id).not.toBe(b.id);
  });

  it('joins the group and syncs its log', async () => {
    const today = { date: TODAY, kind: 'marker' as const, value: 1 };
    await saveHabits({
      'habit-1': makeHabit({
        recentLog: [today],
        history: [today],
      }),
    });
    await saveHabitGroups({
      g: group({ recentLog: [today], history: [today] }),
    });

    const created = await createHabit(draft({ groupId: 'g' }), TODAY);

    const saved = (await loadHabitGroups()).g;
    expect([saved.habitIds, saved.history]).toEqual([
      ['habit-1', created.id],
      [],
    ]);
  });

  it('rejects an empty name', async () => {
    await expect(
      createHabit(draft({ name: '  ' }), TODAY),
    ).rejects.toBeInstanceOf(InvalidHabitError);
  });

  it('rejects a group that no longer exists', async () => {
    await expect(
      createHabit(draft({ groupId: 'gone' }), TODAY),
    ).rejects.toBeInstanceOf(InvalidHabitError);
  });

  it('rejects a group the habit type cannot join', async () => {
    await saveHabitGroups({ g: group({ groupType: 'Hours', targetHours: 1 }) });

    await expect(
      createHabit(draft({ groupId: 'g' }), TODAY),
    ).rejects.toBeInstanceOf(InvalidHabitError);
  });

  it('lets an Hours habit join an All group', async () => {
    await saveHabitGroups({ g: group() });

    const habit = await createHabit(
      draft({ type: 'Hours', groupId: 'g' }),
      TODAY,
    );

    expect((await loadHabitGroups()).g.habitIds).toContain(habit.id);
  });
});

describe('deleteHabit', () => {
  const groupWith = (
    id: string,
    overrides: Partial<HabitGroup> = {},
  ): HabitGroup => ({
    id,
    name: id,
    cadence: 'Day',
    groupType: 'Required',
    habitIds: ['habit-1', 'habit-2'],
    requiredHabitIds: ['habit-1', 'habit-2'],
    streakFreezeInterval: 7,
    status: 'active',
    sortOrder: 0,
    createdAt: 0,
    recentLog: [],
    history: [],
    ...overrides,
  });

  it('records a tombstone for the deleted habit', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(1000);
    await saveHabits({ 'habit-1': makeHabit() });

    await deleteHabit('habit-1', TODAY);

    expect(await loadTombstones()).toEqual({
      'habit-1': { id: 'habit-1', kind: 'habit', deletedAt: 1000 },
    });
    jest.restoreAllMocks();
  });

  it('removes the habit', async () => {
    await saveHabits({ 'habit-1': makeHabit() });

    await deleteHabit('habit-1', TODAY);

    expect(await loadHabits()).toEqual({});
  });

  it('removes it from every group and required list', async () => {
    await saveHabits({
      'habit-1': makeHabit(),
      'habit-2': makeHabit({ id: 'habit-2' }),
    });
    await saveHabitGroups({ g: groupWith('g'), h: groupWith('h') });

    await deleteHabit('habit-1', TODAY);

    const groups = await loadHabitGroups();
    expect(
      [groups.g, groups.h].map(g => [g.habitIds, g.requiredHabitIds]),
    ).toEqual([
      [['habit-2'], ['habit-2']],
      [['habit-2'], ['habit-2']],
    ]);
  });

  it('re-checks today, so an All group completes once an unmarked member is gone', async () => {
    const today = { date: TODAY, kind: 'marker' as const, value: 1 };
    await saveHabits({
      'habit-1': makeHabit(),
      'habit-2': makeHabit({
        id: 'habit-2',
        recentLog: [today],
        history: [today],
      }),
    });
    await saveHabitGroups({ g: groupWith('g', { groupType: 'All' }) });

    await deleteHabit('habit-1', TODAY);

    expect((await loadHabitGroups()).g.history).toEqual([today]);
  });

  it('keeps a group left with no habits', async () => {
    await saveHabits({ 'habit-1': makeHabit() });
    await saveHabitGroups({
      g: groupWith('g', {
        habitIds: ['habit-1'],
        requiredHabitIds: ['habit-1'],
      }),
    });

    await deleteHabit('habit-1', TODAY);

    expect((await loadHabitGroups()).g.habitIds).toEqual([]);
  });
});

describe('updateHabit', () => {
  const edit = (overrides: Partial<NewHabitDraft> = {}): NewHabitDraft => ({
    ...DEFAULT_DRAFT,
    name: 'Drink Water',
    ...overrides,
  });

  it('updates the fields and keeps the log and freezes held', async () => {
    const today = { date: TODAY, kind: 'marker' as const, value: 1 };
    const streakFreeze = { available: 2, earnedAtStreak: 14, frozenDates: [] };
    await saveHabits({
      'habit-1': makeHabit({
        recentLog: [today],
        history: [today],
        streakFreeze,
      }),
    });

    await updateHabit(
      'habit-1',
      edit({
        name: ' Hydrate ',
        cadence: 'Week',
        target: 9,
        streakFreezeInterval: 3,
      }),
    );

    expect((await loadHabits())['habit-1']).toMatchObject({
      name: 'Hydrate',
      cadence: 'Week',
      target: 6,
      streakFreezeInterval: 3,
      history: [today],
      streakFreeze,
    });
  });

  it('saves a new colour, and drops it when set back to orange', async () => {
    await saveHabits({ 'habit-1': makeHabit() });

    await updateHabit('habit-1', edit({ colour: 'red' }));
    const red = (await loadHabits())['habit-1'].colour;
    await updateHabit('habit-1', edit({ colour: 'orange' }));

    expect([red, 'colour' in (await loadHabits())['habit-1']]).toEqual([
      'red',
      false,
    ]);
  });

  it('removes the target when switching to Day', async () => {
    await saveHabits({
      'habit-1': makeHabit({ cadence: 'Week', target: 3 }),
    });

    await updateHabit('habit-1', edit({ cadence: 'Day' }));

    expect((await loadHabits())['habit-1'].target).toBeUndefined();
  });

  it('re-checks its groups when an Hours target changes', async () => {
    const hours = { date: TODAY, kind: 'hours' as const, value: 1 };
    await saveHabits({
      'habit-1': makeHabit({ id: 'habit-1' }),
      'habit-2': makeHabit({
        id: 'habit-2',
        type: 'Hours',
        targetHours: 2,
        recentLog: [hours],
        history: [hours],
      }),
    });
    await saveHabitGroups({ mixed: mixedAnyGroup() });

    await updateHabit(
      'habit-2',
      edit({ type: 'Hours', targetHours: 1 }),
      TODAY,
    );

    expect((await loadHabitGroups()).mixed.recentLog).toEqual([
      { date: TODAY, kind: 'marker', value: 1 },
    ]);
  });

  it('rejects a type change and an empty name', async () => {
    await saveHabits({ 'habit-1': makeHabit() });

    await expect(
      updateHabit('habit-1', edit({ type: 'Hours' })),
    ).rejects.toBeInstanceOf(InvalidHabitError);
    await expect(
      updateHabit('habit-1', edit({ name: ' ' })),
    ).rejects.toBeInstanceOf(InvalidHabitError);
  });
});

describe('concurrent saves', () => {
  it('should save both marks when two habits are marked at once', async () => {
    await saveHabits({
      'habit-1': makeHabit(),
      'habit-2': makeHabit({ id: 'habit-2' }),
    });

    await Promise.all([
      markHabitDone('habit-1', TODAY),
      markHabitDone('habit-2', TODAY),
    ]);

    const habits = await loadHabits();
    expect(
      [habits['habit-1'], habits['habit-2']].map(h => h.history.length),
    ).toEqual([1, 1]);
  });

  it('should save a mark and an hours entry in the same group and complete it', async () => {
    await saveHabits({
      'habit-1': makeHabit(),
      'habit-2': makeHabit({ id: 'habit-2', type: 'Hours', targetHours: 1 }),
    });
    await saveHabitGroups({
      g: {
        id: 'g',
        name: 'g',
        cadence: 'Day',
        groupType: 'All',
        habitIds: ['habit-1', 'habit-2'],
        streakFreezeInterval: 7,
        status: 'active',
        sortOrder: 0,
        createdAt: 0,
        recentLog: [],
        history: [],
      },
    });

    await Promise.all([
      markHabitDone('habit-1', TODAY),
      setHabitHours('habit-2', 2, TODAY),
    ]);

    const groups = await loadHabitGroups();
    expect(groups.g.history).toEqual([
      { date: TODAY, kind: 'marker', value: 1 },
    ]);
  });
});

// Edit past days: docs/feature-development/release-1-readiness/habit-group-detail-page.md
describe('setPastDays', () => {
  const day = (offset: number) => addDays(TODAY, offset);
  const mark = (offset: number) => ({
    date: day(offset),
    kind: 'marker' as const,
    value: 1,
  });
  const marks = (from: number, to: number) => {
    const out = [];
    for (let i = from; i <= to; i++) out.push(mark(i));
    return out;
  };
  const withLog = (history: Habit['history'], overrides: Partial<Habit> = {}) =>
    makeHabit({ history, recentLog: [...history].reverse(), ...overrides });

  it('should mark and unmark past days in one save', async () => {
    await saveHabits({ 'habit-1': withLog([mark(-3)]) });

    await setPastDays(
      'habit-1',
      [
        { date: day(-3), value: 0 },
        { date: day(-2), value: 1 },
        { date: day(-1), value: 1 },
      ],
      TODAY,
    );

    expect((await loadHabits())['habit-1'].history).toEqual([
      mark(-2),
      mark(-1),
    ]);
  });

  it('should reject today, days before creation and days past the range', async () => {
    const created = new Date(2024, 5, 12, 9).getTime(); // 3 days before TODAY
    await saveHabits({ 'habit-1': makeHabit({ createdAt: created }) });
    const attempt = (offset: number) =>
      setPastDays('habit-1', [{ date: day(offset), value: 1 }], TODAY);

    await expect(attempt(0)).rejects.toBeInstanceOf(InvalidMarkError);
    await expect(attempt(-4)).rejects.toBeInstanceOf(InvalidMarkError);
    await expect(attempt(-3)).resolves.toBeDefined();
  });

  it('should reject days older than n for the cadence', async () => {
    await saveHabits({ 'habit-1': makeHabit() });

    await expect(
      setPastDays('habit-1', [{ date: day(-8), value: 1 }], TODAY),
    ).rejects.toBeInstanceOf(InvalidMarkError);
  });

  it('should log hours on a past day, clamp them, and clear at 0', async () => {
    const hours = (offset: number, value: number) => ({
      date: day(offset),
      kind: 'hours' as const,
      value,
    });
    await saveHabits({
      'habit-1': withLog([hours(-2, 1)], { type: 'Hours', targetHours: 2 }),
    });

    await setPastDays(
      'habit-1',
      [
        { date: day(-2), value: 0 },
        { date: day(-1), value: 30 },
      ],
      TODAY,
    );

    expect((await loadHabits())['habit-1'].history).toEqual([
      hours(-1, DEFAULT_HABIT_LIMITS.hoursTargetMax),
    ]);
  });

  it('should give back a freeze when the frozen day gets marked', async () => {
    const frozen = {
      available: 0,
      earnedAtStreak: 7,
      frozenDates: [day(-1)],
      lastUsedOn: TODAY,
    };
    await saveHabits({
      'habit-1': withLog([...marks(-8, -2), mark(0)], { streakFreeze: frozen }),
    });

    await setPastDays('habit-1', [{ date: day(-1), value: 1 }], TODAY);

    expect((await loadHabits())['habit-1'].streakFreeze).toEqual({
      available: 1,
      earnedAtStreak: 7,
      frozenDates: [],
    });
  });

  it('should use a held freeze on a newly unmarked day', async () => {
    // 7 days in a row (-9 to -3) earn a freeze before the gap at -1
    await saveHabits({ 'habit-1': withLog(marks(-9, 0)) });

    await setPastDays('habit-1', [{ date: day(-1), value: 0 }], TODAY);

    expect((await loadHabits())['habit-1'].streakFreeze?.frozenDates).toEqual([
      day(-1),
    ]);
  });

  it("should re-check each of the habit's groups on the changed days", async () => {
    await saveHabits({
      'habit-1': makeHabit(),
      'habit-2': makeHabit({ id: 'habit-2' }),
    });
    await saveHabitGroups({
      any: { ...mixedAnyGroup(), id: 'any' },
      all: { ...mixedAnyGroup(), id: 'all', groupType: 'All' },
    });

    await setPastDays('habit-1', [{ date: day(-2), value: 1 }], TODAY);
    const groups = await loadHabitGroups();

    expect([groups.any.history, groups.all.history]).toEqual([[mark(-2)], []]);
  });

  it("should rebuild the group's freezes from its new log", async () => {
    // 7 complete days in a row (-9 to -3) earn the group a freeze
    await saveHabits({ 'habit-1': withLog(marks(-9, 0)) });
    await saveHabitGroups({
      any: {
        ...mixedAnyGroup(),
        id: 'any',
        habitIds: ['habit-1'],
        history: marks(-9, 0),
        recentLog: marks(-9, 0).reverse(),
      },
    });

    await setPastDays('habit-1', [{ date: day(-1), value: 0 }], TODAY);
    const group = (await loadHabitGroups()).any;

    expect([
      group.history.map(entry => entry.date).includes(day(-1)),
      group.streakFreeze?.frozenDates,
    ]).toEqual([false, [day(-1)]]);
  });

  it('should handle days older than the 90-entry recent log', async () => {
    const yearly = (offset: number) => ({ ...mark(offset) });
    const history = Array.from({ length: 100 }, (_, i) =>
      yearly(-400 - i),
    ).reverse();
    await saveHabits({ 'habit-1': withLog(history, { cadence: 'Year' }) });

    await setPastDays('habit-1', [{ date: day(-150), value: 1 }], TODAY);
    const saved = (await loadHabits())['habit-1'];

    expect([
      saved.history.length,
      saved.recentLog.length,
      saved.recentLog[0].date,
    ]).toEqual([101, DEFAULT_HABIT_LIMITS.recentLogSize, day(-150)]);
  });

  it('should change nothing when there are no changes', async () => {
    const habit = withLog([mark(-2)]);
    await saveHabits({ 'habit-1': habit });

    expect(await setPastDays('habit-1', [], TODAY)).toEqual(habit);
  });
});
