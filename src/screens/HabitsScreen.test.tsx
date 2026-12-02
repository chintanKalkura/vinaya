import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, StyleSheet, Text } from 'react-native';
import {
  act,
  fireEvent,
  render,
  waitFor,
  within,
} from '@testing-library/react-native';
import HabitsScreen from './HabitsScreen';
import {
  loadHabitGroups,
  loadHabits,
  saveHabitGroups,
  saveHabits,
  withStorageQueue,
} from '../storage/habitStorage';
import { Habit } from '../types/habit';
import { HabitGroup } from '../types/habitGroup';
import { colors } from '../theme';
import { SettingsProvider, useSettings } from '../settings/SettingsProvider';
import { saveSettings } from '../storage/settingsStorage';
import { EMPTY_HABITS_TEXT } from '../content/howToUse';
import * as devSeed from '../storage/devSeed';

// Tests move the day forward by setting mockToday
let mockToday = '2024-06-15';
jest.mock('../utils/dates', () => {
  const actual = jest.requireActual('../utils/dates');
  return { ...actual, toDateKey: () => mockToday };
});

const TODAY = '2024-06-15';
const TOMORROW = '2024-06-16';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'no-killing',
    name: 'No Killing',
    cadence: 'Day',
    type: 'Checkmark',
    streakFreezeInterval: 7,
    status: 'active',
    sortOrder: 0,
    createdAt: 0,
    recentLog: [],
    ...overrides,
    // history mirrors the marks, as in real data
    history: overrides.history ?? overrides.recentLog ?? [],
  };
}

function makeGroup(overrides: Partial<HabitGroup> = {}): HabitGroup {
  return {
    id: 'precepts',
    name: '8 Precepts',
    cadence: 'Day',
    groupType: 'Required',
    habitIds: ['no-killing'],
    streakFreezeInterval: 7,
    status: 'active',
    sortOrder: 0,
    createdAt: 0,
    recentLog: [],
    ...overrides,
    // history mirrors the marks, as in real data
    history: overrides.history ?? overrides.recentLog ?? [],
  };
}

function hoursFixture(
  targetHours: number,
): [Record<string, Habit>, Record<string, HabitGroup>] {
  return [
    {
      study: makeHabit({
        id: 'study',
        name: 'Study',
        type: 'Hours',
        targetHours: 1,
      }),
    },
    {
      productive: makeGroup({
        id: 'productive',
        name: 'Stay Productive',
        groupType: 'Hours',
        habitIds: ['study'],
        targetHours,
      }),
    },
  ];
}

// List view is the default; most tests here exercise group view
function renderInGroupView() {
  const utils = render(<HabitsScreen />);
  fireEvent.press(utils.getByTestId('view-mode-toggle-group'));
  return utils;
}

async function seed(
  habits: Record<string, Habit>,
  groups: Record<string, HabitGroup> = {},
) {
  await saveHabits(habits);
  await saveHabitGroups(groups);
}

beforeEach(async () => {
  mockToday = TODAY;
  await AsyncStorage.clear();
});

describe('HabitsScreen', () => {
  it('renders list view by default with seeded habits visible', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });

    const { findByTestId, queryByTestId } = render(<HabitsScreen />);

    expect([
      !!(await findByTestId('habit-row-no-killing')),
      queryByTestId('group-card-precepts'),
    ]).toEqual([true, null]);
  });

  it('shows the list toggle as selected by default', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });

    const { findByTestId, getByTestId } = render(<HabitsScreen />);
    await findByTestId('habit-row-no-killing');

    expect(
      getByTestId('view-mode-toggle-list').props.accessibilityState.selected,
    ).toBe(true);
  });

  it('marks an unmarked Day/Checkmark habit on tap', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });

    const { findByTestId } = renderInGroupView();
    const pill = await findByTestId('habit-pill-check-no-killing');

    fireEvent.press(pill);

    await waitFor(() => {
      expect(pill.props.accessibilityState.checked).toBe(true);
    });
  });

  it('unmarks a marked habit on a second tap', async () => {
    await seed(
      {
        'no-killing': makeHabit({
          recentLog: [{ date: TODAY, kind: 'marker', value: 1 }],
        }),
      },
      { precepts: makeGroup() },
    );

    const { findByTestId } = renderInGroupView();
    const pill = await findByTestId('habit-pill-check-no-killing');
    await waitFor(() =>
      expect(pill.props.accessibilityState.checked).toBe(true),
    );

    fireEvent.press(pill);

    await waitFor(() => {
      expect(pill.props.accessibilityState.checked).toBe(false);
    });
  });

  it('leaves a habit unmarked after a fast double tap', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });
    const { findByTestId } = renderInGroupView();
    const pill = await findByTestId('habit-pill-check-no-killing');

    fireEvent.press(pill);
    fireEvent.press(pill);
    await withStorageQueue(async () => {}); // both taps saved

    await waitFor(() =>
      expect(pill.props.accessibilityState.checked).toBe(false),
    );
    expect((await loadHabits())['no-killing'].history).toEqual([]);
  });

  it('opens the Hours Entry Modal when an Hours habit is tapped', async () => {
    await seed(...hoursFixture(4));

    const { findByTestId, queryByTestId } = renderInGroupView();
    expect(queryByTestId('hours-modal')).toBeNull();

    fireEvent.press(await findByTestId('habit-row-hours-study'));

    expect(await findByTestId('hours-modal')).toBeTruthy();
  });

  it('updates the habit hours when Done is pressed in the modal', async () => {
    await seed(...hoursFixture(4));

    const { findByTestId, findByText, getByTestId } = renderInGroupView();
    fireEvent.press(await findByTestId('habit-row-hours-study'));
    fireEvent.changeText(await findByTestId('hours-modal-input'), '2');
    fireEvent.press(getByTestId('hours-modal-done'));

    expect(await findByText('2/1h')).toBeTruthy();
  });

  it('turns an Hours group orange when Done brings it to its target', async () => {
    await seed(...hoursFixture(4));

    const { findByTestId, getByTestId } = renderInGroupView();
    const card = await findByTestId('group-card-productive');
    fireEvent.press(await findByTestId('habit-row-hours-study'));
    fireEvent.changeText(await findByTestId('hours-modal-input'), '4');
    fireEvent.press(getByTestId('hours-modal-done'));

    await waitFor(() =>
      expect(StyleSheet.flatten(card.props.style).borderColor).toBe(
        colors.v2Orange,
      ),
    );
  });

  it('does not save hours when the modal is closed with ×', async () => {
    await seed(...hoursFixture(4));

    const { findByTestId, getByTestId, getByText } = renderInGroupView();
    fireEvent.press(await findByTestId('habit-row-hours-study'));
    fireEvent.changeText(await findByTestId('hours-modal-input'), '4');
    fireEvent.press(getByTestId('hours-modal-close'));

    await waitFor(() => expect(getByText('0/1h')).toBeTruthy());
  });

  it('switches to group view when the group toggle is pressed', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });

    const { findByTestId, getByTestId, queryByTestId } = render(
      <HabitsScreen />,
    );
    await findByTestId('habit-row-no-killing');

    fireEvent.press(getByTestId('view-mode-toggle-group'));

    expect([
      !!queryByTestId('group-card-precepts'),
      queryByTestId('habit-row-no-killing'),
    ]).toEqual([true, null]);
  });

  it('switches back to list view when the list toggle is pressed', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });

    const { findByTestId, getByTestId, queryByTestId } = render(
      <HabitsScreen />,
    );
    await findByTestId('habit-row-no-killing');
    fireEvent.press(getByTestId('view-mode-toggle-group'));

    fireEvent.press(getByTestId('view-mode-toggle-list'));

    expect([
      !!queryByTestId('habit-row-no-killing'),
      queryByTestId('group-card-precepts'),
    ]).toEqual([true, null]);
  });

  it('shows the group name under a habit in list view', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });

    const { findByTestId, getByTestId, findByText } = renderInGroupView();
    await findByTestId('habit-pill-no-killing');
    fireEvent.press(getByTestId('view-mode-toggle-list'));

    expect(await findByText('8 Precepts')).toBeTruthy();
  });

  it('shows ungrouped habits in list view with no group name', async () => {
    await seed(
      {
        'drink-water': makeHabit({
          id: 'drink-water',
          name: 'Drink Water',
        }),
      },
      {},
    );

    const { getByTestId, findByTestId } = renderInGroupView();
    fireEvent.press(getByTestId('view-mode-toggle-list'));
    const row = await findByTestId('habit-row-drink-water');

    const texts = within(row)
      .getAllByText(/.+/, { includeHiddenElements: true })
      .map(node => node.props.children);

    expect(texts).toEqual(['Drink Water', 0, 'Daily']);
  });

  it('marks a habit when its list row check is tapped', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });

    const { getByTestId, findByTestId } = renderInGroupView();
    fireEvent.press(getByTestId('view-mode-toggle-list'));
    const check = await findByTestId('habit-row-check-no-killing');

    fireEvent.press(check);

    await waitFor(() =>
      expect(check.props.accessibilityState.checked).toBe(true),
    );
  });

  it('turns a list row orange when its habit is marked', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });

    const { getByTestId, findByTestId } = renderInGroupView();
    fireEvent.press(getByTestId('view-mode-toggle-list'));
    const row = await findByTestId('habit-row-no-killing');

    fireEvent.press(getByTestId('habit-row-check-no-killing'));

    await waitFor(() =>
      expect(StyleSheet.flatten(row.props.style).backgroundColor).toBe(
        colors.v2OrangeCardBackground,
      ),
    );
  });

  it('opens the Hours Entry Modal when an Hours row is tapped', async () => {
    await seed(...hoursFixture(4));

    const { getByTestId, findByTestId } = renderInGroupView();
    fireEvent.press(getByTestId('view-mode-toggle-list'));

    fireEvent.press(await findByTestId('habit-row-hours-study'));

    expect(await findByTestId('hours-modal')).toBeTruthy();
  });

  it('does not render habits that belong to no group', async () => {
    await seed(
      {
        'no-killing': makeHabit(),
        'drink-water': makeHabit({
          id: 'drink-water',
          name: 'Drink Water',
        }),
      },
      { precepts: makeGroup() },
    );

    const { findByTestId, queryByTestId } = renderInGroupView();
    await findByTestId('habit-pill-no-killing');

    expect(queryByTestId('habit-pill-drink-water')).toBeNull();
  });

  it('renders Hours groups', async () => {
    await seed(...hoursFixture(4));

    const { findByTestId } = renderInGroupView();

    expect(await findByTestId('group-card-productive')).toBeTruthy();
  });

  it('turns a Required group grey when a required habit is unmarked', async () => {
    await seed(
      {
        'no-killing': makeHabit({
          recentLog: [{ date: TODAY, kind: 'marker', value: 1 }],
        }),
      },
      {
        precepts: makeGroup({
          requiredHabitIds: ['no-killing'],
          recentLog: [{ date: TODAY, kind: 'marker', value: 1 }],
          history: [{ date: TODAY, kind: 'marker', value: 1 }],
        }),
      },
    );

    const { findByTestId } = renderInGroupView();
    const pill = await findByTestId('habit-pill-check-no-killing');
    const card = await findByTestId('group-card-precepts');
    await waitFor(() =>
      expect(StyleSheet.flatten(card.props.style).borderColor).toBe(
        colors.v2Orange,
      ),
    );

    fireEvent.press(pill);

    await waitFor(() =>
      expect(StyleSheet.flatten(card.props.style).borderColor).toBe(
        colors.v2Border,
      ),
    );
  });

  it('updates the group streak number when a habit completes the group', async () => {
    await seed(
      { 'no-killing': makeHabit() },
      {
        precepts: makeGroup({
          requiredHabitIds: ['no-killing'],
          recentLog: [{ date: '2024-06-14', kind: 'marker', value: 1 }],
          history: [{ date: '2024-06-14', kind: 'marker', value: 1 }],
        }),
      },
    );

    const { findByTestId } = renderInGroupView();
    const pill = await findByTestId('habit-pill-check-no-killing');
    const number = await findByTestId('group-number-precepts');
    await waitFor(() => expect(number.props.children).toBe(1));

    fireEvent.press(pill);

    await waitFor(() => expect(number.props.children).toBe(2));
  });

  it('turns an Any group orange when one of its habits is marked', async () => {
    await seed(
      { cook: makeHabit({ id: 'cook', name: 'Cook' }) },
      {
        eat: makeGroup({
          id: 'eat',
          name: 'Eat Healthy',
          groupType: 'Any',
          habitIds: ['cook'],
        }),
      },
    );

    const { findByTestId } = renderInGroupView();
    const pill = await findByTestId('habit-pill-check-cook');
    const card = await findByTestId('group-card-eat');
    expect(StyleSheet.flatten(card.props.style).borderColor).toBe(
      colors.v2Border,
    );

    fireEvent.press(pill);

    await waitFor(() =>
      expect(StyleSheet.flatten(card.props.style).borderColor).toBe(
        colors.v2Orange,
      ),
    );
  });

  it('shows the FAB', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });

    const { findByTestId, getByTestId } = renderInGroupView();
    await findByTestId('habit-pill-no-killing');

    expect(getByTestId('fab')).toBeTruthy();
  });

  it('persists marks across a remount against the same storage', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });

    const first = renderInGroupView();
    const pill = await first.findByTestId('habit-pill-check-no-killing');
    fireEvent.press(pill);
    await waitFor(() =>
      expect(pill.props.accessibilityState.checked).toBe(true),
    );
    first.unmount();

    const second = renderInGroupView();
    const reloadedPill = await second.findByTestId(
      'habit-pill-check-no-killing',
    );

    await waitFor(() => {
      expect(reloadedPill.props.accessibilityState.checked).toBe(true);
    });
  });

  describe('cadence filter', () => {
    const weekHabit = makeHabit({
      id: 'run',
      name: 'Run',
      cadence: 'Week',
      target: 2,
    });
    const dayInWeekGroup = makeHabit({
      id: 'stretch',
      name: 'Stretch',
    });
    const fixtures = () =>
      seed(
        { 'no-killing': makeHabit(), run: weekHabit, stretch: dayInWeekGroup },
        {
          precepts: makeGroup(),
          fitness: makeGroup({
            id: 'fitness',
            name: 'Fitness',
            cadence: 'Week',
            groupType: 'Any',
            target: 2,
            habitIds: ['run', 'stretch'],
            sortOrder: 1,
          }),
        },
      );
    const choose = async (utils: ReturnType<typeof render>, option: string) => {
      fireEvent.press(await utils.findByTestId('cadence-filter'));
      fireEvent.press(utils.getByTestId(`cadence-option-${option}`));
    };

    it('shows All by default with every group', async () => {
      await fixtures();

      const utils = renderInGroupView();

      expect([
        !!(await utils.findByTestId('group-card-precepts')),
        !!utils.getByTestId('group-card-fitness'),
      ]).toEqual([true, true]);
    });

    it('shows only Week groups in group view when Week is chosen', async () => {
      await fixtures();
      const utils = renderInGroupView();
      await utils.findByTestId('group-card-precepts');

      await choose(utils, 'Week');

      expect([
        utils.queryByTestId('group-card-precepts'),
        !!utils.getByTestId('group-card-fitness'),
      ]).toEqual([null, true]);
    });

    it('still shows Day habits inside a Week group', async () => {
      await fixtures();
      const utils = renderInGroupView();
      await utils.findByTestId('group-card-precepts');

      await choose(utils, 'Week');

      expect(utils.getByTestId('habit-pill-stretch')).toBeTruthy();
    });

    it('shows only Week habits in list view when Week is chosen', async () => {
      await fixtures();
      const utils = renderInGroupView();
      await utils.findByTestId('group-card-precepts');
      fireEvent.press(utils.getByTestId('view-mode-toggle-list'));

      await choose(utils, 'Week');

      expect([
        !!utils.getByTestId('habit-row-run'),
        utils.queryByTestId('habit-row-stretch'),
        utils.queryByTestId('habit-row-no-killing'),
      ]).toEqual([true, null, null]);
    });

    it('marks a Week habit when tapped', async () => {
      await fixtures();
      const utils = renderInGroupView();
      const pill = await utils.findByTestId('habit-pill-check-run');

      fireEvent.press(pill);

      await waitFor(() =>
        expect(pill.props.accessibilityState.checked).toBe(true),
      );
    });
  });
});

describe('HabitsScreen streak freeze', () => {
  it('uses a freeze on load for a habit that missed yesterday', async () => {
    await seed({
      'no-killing': makeHabit({
        recentLog: ['2024-06-13', '2024-06-12'].map(date => ({
          date,
          kind: 'marker' as const,
          value: 1,
        })),
        streakFreeze: { available: 1, earnedAtStreak: 0, frozenDates: [] },
      }),
    });

    const { findByTestId } = render(<HabitsScreen />);

    expect(
      (
        await findByTestId('habit-row-freeze-no-killing', {
          includeHiddenElements: true,
        })
      ).props.children,
    ).toBe('0 freezes left');
  });
});

describe('HabitsScreen create habit', () => {
  async function openForm(utils: ReturnType<typeof render>) {
    await utils.findByTestId('fab');
    fireEvent.press(utils.getByTestId('fab'));
    fireEvent.press(await utils.findByTestId('choice-sheet-habit'));
    return utils.findByTestId('new-habit-form');
  }

  it('opens the choice sheet from +, and the form from New Habit', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });
    const utils = render(<HabitsScreen />);

    expect(!!(await openForm(utils))).toBe(true);
  });

  it('goes back from the form to the choice sheet', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });
    const utils = render(<HabitsScreen />);
    await openForm(utils);

    fireEvent.press(utils.getByTestId('new-habit-back'));

    expect([
      !!(await utils.findByTestId('choice-sheet')),
      utils.queryByTestId('new-habit-form'),
    ]).toEqual([true, null]);
  });

  it('creates a Week habit and shows it in list view', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });
    const utils = render(<HabitsScreen />);
    await openForm(utils);

    fireEvent.changeText(utils.getByTestId('new-habit-name'), 'Morning run');
    fireEvent.press(utils.getByTestId('new-habit-cadence-Week'));
    fireEvent.press(utils.getByTestId('new-habit-create'));

    expect([
      !!(await utils.findByText('Morning run')),
      utils.queryByTestId('new-habit-form'),
      utils.getByTestId('view-mode-toggle-list').props.accessibilityState
        .selected,
    ]).toEqual([true, null, true]);
  });

  it('stays in group view and shows the habit in its chosen group', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });
    const utils = renderInGroupView();
    await openForm(utils);

    fireEvent.changeText(utils.getByTestId('new-habit-name'), 'Meditate');
    fireEvent.press(utils.getByTestId('new-habit-group-precepts'));
    fireEvent.press(utils.getByTestId('new-habit-create'));

    const card = await utils.findByTestId('group-card-precepts');
    expect([
      !!within(card).getByText('Meditate'),
      utils.getByTestId('view-mode-toggle-group').props.accessibilityState
        .selected,
    ]).toEqual([true, true]);
  });
});

describe('HabitsScreen habits in several groups', () => {
  it('shows every group name in list view, in group order', async () => {
    await seed(
      { 'no-killing': makeHabit() },
      {
        precepts: makeGroup({ sortOrder: 0 }),
        mind: makeGroup({
          id: 'mind',
          name: 'Mind',
          groupType: 'Any',
          sortOrder: 1,
          habitIds: ['no-killing'],
        }),
      },
    );

    const { findByText } = render(<HabitsScreen />);

    expect(!!(await findByText('8 Precepts, Mind'))).toBe(true);
  });
});

describe('HabitsScreen create habit group', () => {
  async function openGroupForm(utils: ReturnType<typeof render>) {
    await utils.findByTestId('fab');
    fireEvent.press(utils.getByTestId('fab'));
    fireEvent.press(await utils.findByTestId('choice-sheet-group'));
    return utils.findByTestId('new-group-form');
  }

  async function assign(utils: ReturnType<typeof render>, ids: string[]) {
    fireEvent.press(utils.getByTestId('new-group-assign'));
    ids.forEach(id =>
      fireEvent.press(utils.getByTestId(`assign-sheet-item-${id}`)),
    );
    fireEvent.press(utils.getByTestId('assign-sheet-done'));
  }

  it('creates an Any group and shows it in group view', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });
    const utils = renderInGroupView();
    await openGroupForm(utils);

    fireEvent.changeText(utils.getByTestId('new-group-name'), 'Mornings');
    await assign(utils, ['no-killing']);
    fireEvent.press(utils.getByTestId('new-group-create'));

    expect(!!(await utils.findByText('Mornings'))).toBe(true);
  });

  it('goes back from the group form to the choice sheet', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });
    const utils = render(<HabitsScreen />);
    await openGroupForm(utils);

    fireEvent.press(utils.getByTestId('new-group-back'));

    expect(!!(await utils.findByTestId('choice-sheet'))).toBe(true);
  });

  it('returns from Create Habit with the new habit assigned', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });
    const utils = render(<HabitsScreen />);
    await openGroupForm(utils);

    fireEvent.press(utils.getByTestId('new-group-create-habit'));
    fireEvent.changeText(
      await utils.findByTestId('new-habit-name'),
      'Meditate',
    );
    fireEvent.press(utils.getByTestId('new-habit-create'));

    await waitFor(() =>
      expect(utils.queryByTestId('new-habit-form')).toBeNull(),
    );
    const assigned = within(utils.getByTestId('new-group-assigned'));
    expect(!!assigned.getByText('Meditate')).toBe(true);
  });

  it('creates the habit and its new group together from + Create Group', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });
    const utils = renderInGroupView();
    await utils.findByTestId('fab');
    fireEvent.press(utils.getByTestId('fab'));
    fireEvent.press(await utils.findByTestId('choice-sheet-habit'));
    fireEvent.changeText(
      await utils.findByTestId('new-habit-name'),
      'Morning run',
    );

    fireEvent.press(utils.getByTestId('new-habit-create-group'));
    fireEvent.changeText(
      await utils.findByTestId('new-group-name'),
      'Mornings',
    );
    fireEvent.press(utils.getByTestId('new-group-create'));
    await waitFor(() =>
      expect(
        utils.getByTestId('new-habit-group-pending-group').props
          .accessibilityState.selected,
      ).toBe(true),
    );
    fireEvent.press(utils.getByTestId('new-habit-create'));

    const groups = Object.values(
      await waitFor(async () => {
        const g = await loadHabitGroups();
        expect(Object.keys(g)).toHaveLength(2);
        return g;
      }),
    );
    const habits = await loadHabits();
    const mornings = groups.find(g => g.name === 'Mornings');
    expect(mornings?.habitIds.map(id => habits[id].name)).toEqual([
      'Morning run',
    ]);
  });
});

describe('HabitsScreen sort and filter', () => {
  const today = { date: TODAY, kind: 'marker' as const, value: 1 };
  const fixtures = () =>
    seed(
      {
        'no-killing': makeHabit({ createdAt: 1 }),
        apple: makeHabit({
          id: 'apple',
          name: 'apple',
          createdAt: 2,
          recentLog: [today],
        }),
        // Week habit complete for its window but not marked today
        call: makeHabit({
          id: 'call',
          name: 'Call Family',
          cadence: 'Week',
          target: 1,
          createdAt: 3,
          recentLog: [{ date: '2024-06-13', kind: 'marker', value: 1 }],
        }),
      },
      {
        precepts: makeGroup({ createdAt: 1 }),
        eat: makeGroup({
          id: 'eat',
          name: 'Eat Healthy',
          groupType: 'Any',
          habitIds: ['apple'],
          createdAt: 2,
          recentLog: [today],
        }),
      },
    );

  const rowOrder = (utils: ReturnType<typeof render>) =>
    utils
      .getAllByTestId(/^habit-row-(no-killing|apple|call)$/)
      .map(node => node.props.testID.replace('habit-row-', ''));

  async function apply(utils: ReturnType<typeof render>, pick: () => void) {
    fireEvent.press(utils.getByTestId('sort-button'));
    await utils.findByTestId('sort-sheet');
    pick();
    fireEvent.press(utils.getByTestId('sort-sheet-apply'));
  }

  it('lists oldest first by default', async () => {
    await fixtures();
    const utils = render(<HabitsScreen />);
    await utils.findByTestId('habit-row-call');

    expect(rowOrder(utils)).toEqual(['no-killing', 'apple', 'call']);
  });

  it('applies Recent from the sheet', async () => {
    await fixtures();
    const utils = render(<HabitsScreen />);
    await utils.findByTestId('habit-row-call');

    await apply(utils, () =>
      fireEvent.press(utils.getByTestId('sort-option-Recent')),
    );

    expect(rowOrder(utils)).toEqual(['call', 'apple', 'no-killing']);
  });

  it('applies A–Z ignoring case', async () => {
    await fixtures();
    const utils = render(<HabitsScreen />);
    await utils.findByTestId('habit-row-call');

    await apply(utils, () =>
      fireEvent.press(utils.getByTestId('sort-option-A–Z')),
    );

    expect(rowOrder(utils)).toEqual(['apple', 'call', 'no-killing']);
  });

  it('applies Streak, highest first and ties oldest first', async () => {
    const marks = (...dates: string[]) =>
      dates.map(date => ({ date, kind: 'marker' as const, value: 1 }));
    await seed(
      {
        'no-killing': makeHabit({
          createdAt: 1,
          recentLog: marks('2024-06-14'),
        }),
        apple: makeHabit({
          id: 'apple',
          name: 'apple',
          createdAt: 2,
          recentLog: marks(TODAY, '2024-06-14', '2024-06-13'),
        }),
        call: makeHabit({
          id: 'call',
          name: 'Call Family',
          cadence: 'Week',
          target: 1,
          createdAt: 3,
          recentLog: marks('2024-06-13'),
        }),
      },
      { precepts: makeGroup({ createdAt: 1 }) },
    );
    const utils = render(<HabitsScreen />);
    await utils.findByTestId('habit-row-call');

    await apply(utils, () =>
      fireEvent.press(utils.getByTestId('sort-option-Streak')),
    );

    expect(rowOrder(utils)).toEqual(['apple', 'no-killing', 'call']);
  });

  it('applies a sort to the group cards in group view', async () => {
    await fixtures();
    const utils = renderInGroupView();
    await utils.findByTestId('group-card-eat');
    const cardOrder = () =>
      utils
        .getAllByTestId(/^group-card-(precepts|eat)$/)
        .map(node => node.props.testID.replace('group-card-', ''));
    const before = cardOrder();

    await apply(utils, () =>
      fireEvent.press(utils.getByTestId('sort-option-Recent')),
    );

    expect([before, cardOrder()]).toEqual([
      ['precepts', 'eat'],
      ['eat', 'precepts'],
    ]);
  });

  it('shows only completed habits, including a complete Week habit', async () => {
    await fixtures();
    const utils = render(<HabitsScreen />);
    await utils.findByTestId('habit-row-call');

    await apply(utils, () =>
      fireEvent.press(utils.getByTestId('show-option-Completed')),
    );

    expect(rowOrder(utils)).toEqual(['apple', 'call']);
  });

  it('shows only completed groups in group view', async () => {
    await fixtures();
    const utils = renderInGroupView();
    await utils.findByTestId('group-card-eat');

    await apply(utils, () =>
      fireEvent.press(utils.getByTestId('show-option-Completed')),
    );

    expect([
      utils.queryByTestId('group-card-precepts'),
      !!utils.getByTestId('group-card-eat'),
    ]).toEqual([null, true]);
  });
});

describe('HabitsScreen delete', () => {
  async function confirmDelete(utils: ReturnType<typeof render>, id: string) {
    fireEvent.press(await utils.findByTestId(id));
    fireEvent.press(utils.getByTestId(`${id}-delete`));
    fireEvent.press(utils.getByTestId(`${id}-confirm-delete`));
  }

  it('deletes a habit from list view and its group card loses the pill', async () => {
    await seed(
      {
        'no-killing': makeHabit(),
        'no-stealing': makeHabit({ id: 'no-stealing', name: 'No Stealing' }),
      },
      { precepts: makeGroup({ habitIds: ['no-killing', 'no-stealing'] }) },
    );
    const utils = render(<HabitsScreen />);

    await confirmDelete(utils, 'habit-row-menu-no-killing');
    await waitFor(() =>
      expect(utils.queryByTestId('habit-row-no-killing')).toBeNull(),
    );
    fireEvent.press(utils.getByTestId('view-mode-toggle-group'));

    expect([
      utils.queryByTestId('habit-pill-no-killing'),
      !!(await utils.findByTestId('habit-pill-no-stealing')),
    ]).toEqual([null, true]);
  });

  it('deletes a group from group view and keeps its habits', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });
    const utils = renderInGroupView();

    await confirmDelete(utils, 'group-menu-precepts');
    await waitFor(() =>
      expect(utils.queryByTestId('group-card-precepts')).toBeNull(),
    );
    fireEvent.press(utils.getByTestId('view-mode-toggle-list'));

    expect(!!(await utils.findByTestId('habit-row-no-killing'))).toBe(true);
  });
});

describe('HabitsScreen safe area', () => {
  it('pads the top of the screen by the status bar inset', async () => {
    const safeArea = require('react-native-safe-area-context');
    const spy = jest
      .spyOn(safeArea, 'useSafeAreaInsets')
      .mockReturnValue({ top: 40, right: 0, bottom: 0, left: 0 });
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });

    const { findByTestId } = render(<HabitsScreen />);

    const screen = await findByTestId('habits-screen');
    expect(StyleSheet.flatten(screen.props.style).paddingTop).toBe(40);
    spy.mockRestore();
  });
});

describe('HabitsScreen tab bar', () => {
  it('keeps the + 16 above the tab bar, which sits below the screen', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });

    const { findByTestId } = render(<HabitsScreen />);

    const fab = await findByTestId('fab');
    expect(StyleSheet.flatten(fab.props.style).bottom).toBe(16);
  });
});

describe('HabitsScreen edit', () => {
  async function openEdit(utils: ReturnType<typeof render>, menuId: string) {
    fireEvent.press(await utils.findByTestId(menuId));
    fireEvent.press(utils.getByTestId(`${menuId}-edit`));
  }

  it('opens Edit Habit with the values and saves a rename', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });
    const utils = render(<HabitsScreen />);

    await openEdit(utils, 'habit-row-menu-no-killing');
    const name = await utils.findByTestId('new-habit-name');
    const loaded = name.props.value;
    fireEvent.changeText(name, 'Do No Harm');
    fireEvent.press(utils.getByTestId('new-habit-create'));

    expect([loaded, !!(await utils.findByText('Do No Harm'))]).toEqual([
      'No Killing',
      true,
    ]);
  });

  it('goes back to the Habits screen without saving', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });
    const utils = render(<HabitsScreen />);

    await openEdit(utils, 'habit-row-menu-no-killing');
    fireEvent.changeText(await utils.findByTestId('new-habit-name'), 'Changed');
    fireEvent.press(utils.getByTestId('new-habit-back'));

    await waitFor(() =>
      expect(utils.queryByTestId('new-habit-form')).toBeNull(),
    );
    expect([
      utils.queryByTestId('choice-sheet'),
      !!utils.getByText('No Killing'),
    ]).toEqual([null, true]);
  });

  it('edits a group name from group view', async () => {
    await seed(
      { 'no-killing': makeHabit() },
      { precepts: makeGroup({ requiredHabitIds: ['no-killing'] }) },
    );
    const utils = renderInGroupView();

    await openEdit(utils, 'group-menu-precepts');
    fireEvent.changeText(
      await utils.findByTestId('new-group-name'),
      'Precepts',
    );
    fireEvent.press(utils.getByTestId('new-group-create'));

    expect(!!(await utils.findByText('Precepts'))).toBe(true);
  });
});

describe('HabitsScreen storage errors', () => {
  it('shows the load message and hides the list and + when habits cannot be read', async () => {
    await AsyncStorage.setItem('habits_v2', '{not json');

    const utils = render(<HabitsScreen />);

    expect([
      !!(await utils.findByText("Couldn't load your habits")),
      utils.queryByTestId('fab'),
    ]).toEqual([true, null]);
  });

  it('loads the habits again on Retry', async () => {
    await AsyncStorage.setItem('habits_v2', '{not json');
    const utils = render(<HabitsScreen />);
    await utils.findByTestId('load-error');

    await seed({ 'no-killing': makeHabit() });
    fireEvent.press(utils.getByText('Retry'));

    expect(!!(await utils.findByTestId('habit-row-no-killing'))).toBe(true);
  });

  it('shows the save message and keeps the habit unmarked when a mark fails', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });
    const utils = renderInGroupView();
    const pill = await utils.findByTestId('habit-pill-check-no-killing');
    jest
      .spyOn(AsyncStorage, 'multiSet')
      .mockRejectedValueOnce(new Error('disk full'));

    fireEvent.press(pill);

    expect([
      !!(await utils.findByText("Couldn't save. Try again.")),
      pill.props.accessibilityState.checked,
    ]).toEqual([true, false]);
  });

  it('keeps the new habit form open and shows the save message when creating fails', async () => {
    await seed({ 'no-killing': makeHabit() }, { precepts: makeGroup() });
    const utils = render(<HabitsScreen />);
    fireEvent.press(await utils.findByTestId('fab'));
    fireEvent.press(await utils.findByTestId('choice-sheet-habit'));
    const form = await utils.findByTestId('new-habit-form');
    fireEvent.changeText(utils.getByTestId('new-habit-name'), 'Morning run');
    jest
      .spyOn(AsyncStorage, 'multiSet')
      .mockRejectedValueOnce(new Error('disk full'));

    fireEvent.press(utils.getByTestId('new-habit-create'));

    expect([
      !!(await within(form).findByText("Couldn't save. Try again.")),
      utils.getByTestId('new-habit-name').props.value,
    ]).toEqual([true, 'Morning run']);
  });
});

describe('HabitsScreen day change', () => {
  // Calls the newest AppState listener, as when the app returns to the foreground
  function resumeApp() {
    const changeCalls = (
      AppState.addEventListener as jest.Mock
    ).mock.calls.filter(([type]) => type === 'change');
    const [, handler] = changeCalls[changeCalls.length - 1];
    act(() => handler('active'));
  }

  it("shows yesterday's mark as unmarked after resuming on a new day, and a tap marks the new day", async () => {
    await seed(
      {
        'no-killing': makeHabit({
          recentLog: [{ date: TODAY, kind: 'marker', value: 1 }],
        }),
      },
      { precepts: makeGroup() },
    );
    const utils = renderInGroupView();
    await utils.findByTestId('habit-pill-no-killing');

    mockToday = TOMORROW;
    resumeApp();
    await waitFor(() =>
      expect(
        utils.getByTestId('habit-pill-check-no-killing').props
          .accessibilityState.checked,
      ).toBe(false),
    );
    fireEvent.press(utils.getByTestId('habit-pill-check-no-killing'));

    await waitFor(async () =>
      expect(
        (await loadHabits())['no-killing'].history.map(entry => entry.date),
      ).toEqual([TODAY, TOMORROW]),
    );
  });

  it('uses a freeze for the new day when the day changes', async () => {
    await seed({
      'no-killing': makeHabit({
        recentLog: ['2024-06-14', '2024-06-13'].map(date => ({
          date,
          kind: 'marker' as const,
          value: 1,
        })),
        streakFreeze: { available: 1, earnedAtStreak: 0, frozenDates: [] },
      }),
    });
    const utils = render(<HabitsScreen />);
    await utils.findByTestId('habit-row-no-killing');

    mockToday = TOMORROW;
    resumeApp();

    expect(
      (
        await utils.findByTestId('habit-row-freeze-no-killing', {
          includeHiddenElements: true,
        })
      ).props.children,
    ).toBe('0 freezes left');
  });

  describe('with the Hours modal open', () => {
    async function openModalAcrossDayChange() {
      await seed(
        {
          study: makeHabit({
            id: 'study',
            name: 'Study',
            type: 'Hours',
            targetHours: 1,
            recentLog: [{ date: TODAY, kind: 'hours', value: 3 }],
          }),
        },
        {},
      );
      const utils = render(<HabitsScreen />);
      fireEvent.press(await utils.findByTestId('habit-row-hours-study'));
      await utils.findByTestId('hours-modal');
      mockToday = TOMORROW;
      resumeApp();
      return utils;
    }

    it("resets the value to the new day's hours", async () => {
      const utils = await openModalAcrossDayChange();

      await waitFor(() =>
        expect(utils.getByTestId('hours-modal-input').props.value).toBe('0'),
      );
    });

    it('saves Done to the new day and keeps the old day', async () => {
      const utils = await openModalAcrossDayChange();
      await waitFor(() =>
        expect(utils.getByTestId('hours-modal-input').props.value).toBe('0'),
      );

      fireEvent.changeText(utils.getByTestId('hours-modal-input'), '2');
      fireEvent.press(utils.getByTestId('hours-modal-done'));

      await waitFor(async () =>
        expect((await loadHabits()).study.history).toEqual([
          { date: TODAY, kind: 'hours', value: 3 },
          { date: TOMORROW, kind: 'hours', value: 2 },
        ]),
      );
    });
  });
});

describe('HabitsScreen profile and backups', () => {
  it('reloads when a backup or restore changed the data', async () => {
    const utils = render(<HabitsScreen dataVersion={0} />);
    await utils.findByTestId('fab');

    await seed({ 'no-killing': makeHabit() });
    utils.rerender(<HabitsScreen dataVersion={1} />);

    expect(!!(await utils.findByTestId('habit-row-no-killing'))).toBe(true);
  });
});

describe('HabitsScreen form mounting', () => {
  const NewHabitForm = require('./habits/NewHabitForm').default;
  const NewHabitGroupForm = require('./habits/NewHabitGroupForm').default;
  const mountedForms = (utils: ReturnType<typeof render>) =>
    utils.UNSAFE_queryAllByType(NewHabitForm).length +
    utils.UNSAFE_queryAllByType(NewHabitGroupForm).length;

  it('mounts no form until one is opened, then only that one', async () => {
    const utils = render(<HabitsScreen />);
    const atRest = mountedForms(utils);
    fireEvent.press(await utils.findByTestId('fab'));
    fireEvent.press(await utils.findByTestId('choice-sheet-habit'));
    await utils.findByTestId('new-habit-form');

    expect([
      atRest,
      utils.UNSAFE_queryAllByType(NewHabitForm).length,
      utils.UNSAFE_queryAllByType(NewHabitGroupForm).length,
    ]).toEqual([0, 1, 0]);
  });
});

describe('HabitsScreen default view', () => {
  function Switcher() {
    const { updateSettings } = useSettings();
    return (
      <Text
        testID="switch-to-list"
        onPress={() => updateSettings({ defaultView: 'list' })}
      >
        list
      </Text>
    );
  }

  function renderWithSettings() {
    return render(
      <SettingsProvider>
        <HabitsScreen />
        <Switcher />
      </SettingsProvider>,
    );
  }

  it('should open in the saved default view', async () => {
    await saveSettings({ defaultView: 'group' });
    const { findByTestId } = renderWithSettings();

    expect(
      (await findByTestId('view-mode-toggle-group')).props.accessibilityState
        .selected,
    ).toBe(true);
  });

  it('should switch view at once when the default view changes', async () => {
    await saveSettings({ defaultView: 'group' });
    const { findByTestId, getByTestId } = renderWithSettings();
    await findByTestId('view-mode-toggle-group');

    fireEvent.press(getByTestId('switch-to-list'));

    expect(
      getByTestId('view-mode-toggle-list').props.accessibilityState.selected,
    ).toBe(true);
  });
});

describe('HabitsScreen empty state', () => {
  it('should point to the + when there are no habits or groups', async () => {
    jest.spyOn(devSeed, 'seedDevFixturesIfNeeded').mockResolvedValue();
    const { findByTestId } = render(<HabitsScreen />);

    expect((await findByTestId('habits-empty')).props.children).toBe(
      EMPTY_HABITS_TEXT,
    );
  });

  it('should not show the empty line once a habit exists', async () => {
    await seed({ a: makeHabit({ id: 'a' }) });
    const { findByText, queryByTestId } = render(<HabitsScreen />);
    await findByText('No Killing');

    expect(queryByTestId('habits-empty')).toBeNull();
  });
});
