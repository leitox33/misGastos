export type Person = string;
export type Category = string;
export type SplitMode = "manual" | "equal" | "proportional" | "affordable";

export interface Expense {
  total: number;
  splits: Record<string, number>;
  mode: SplitMode;
}

export type ExpensesState = Record<string, Expense>;
export type IncomesState = Record<string, number>;

export interface AppState {
  people: string[];
  categories: string[];
  expenses: ExpensesState;
  incomes: IncomesState;
}

const STORAGE_KEY = "gastos_v2";

const DEFAULT_PEOPLE = ["Leo", "Jonas", "Ma"];
const DEFAULT_CATEGORIES = ["Alquiler", "Luz", "Wifi", "Gas", "Comida", "Deuda"];

function buildDefaultSplits(people: string[]): Record<string, number> {
  return Object.fromEntries(people.map(p => [p, 0]));
}

function buildDefaultExpense(people: string[]): Expense {
  return { total: 0, splits: buildDefaultSplits(people), mode: "manual" };
}

function buildDefaultExpenses(categories: string[], people: string[]): ExpensesState {
  return Object.fromEntries(categories.map(cat => [cat, buildDefaultExpense(people)]));
}

// ─── Split calculators ─────────────────────────────────────────────────────

export function computeEqualSplits(
  total: number,
  people: string[]
): Record<string, number> {
  if (!people.length || total <= 0) return Object.fromEntries(people.map(p => [p, 0]));
  const rounded = Math.round(total);
  const base = Math.floor(rounded / people.length);
  const remainder = rounded - base * people.length;
  return Object.fromEntries(people.map((p, i) => [p, i === 0 ? base + remainder : base]));
}

export function computeProportionalSplits(
  total: number,
  people: string[],
  incomes: Record<string, number>
): Record<string, number> {
  if (!people.length || total <= 0) return Object.fromEntries(people.map(p => [p, 0]));
  const totalIncome = people.reduce((sum, p) => sum + (incomes[p] ?? 0), 0);
  if (totalIncome <= 0) return computeEqualSplits(total, people);
  const rounded = Math.round(total);
  const rawRounded = people.map(p => Math.round(((incomes[p] ?? 0) / totalIncome) * rounded));
  const sumRounded = rawRounded.reduce((a, b) => a + b, 0);
  const diff = rounded - sumRounded;
  return Object.fromEntries(
    people.map((p, i) => [p, rawRounded[i] + (i === 0 ? diff : 0)])
  );
}

/**
 * "Affordable" split: tries to give each person an equal share,
 * but caps anyone whose income is less than their share —
 * and redistributes the excess iteratively among those who can cover more.
 *
 * Example: total=300, people=[A(100), B(100), C(50)]
 *   Equal share = 100. C can only pay 50 → redistributes 50 between A and B (25 each)
 *   Result: A=125, B=125, C=50
 */
export function computeAffordableSplits(
  total: number,
  people: string[],
  incomes: Record<string, number>
): Record<string, number> {
  if (!people.length || total <= 0) return Object.fromEntries(people.map(p => [p, 0]));

  const result: Record<string, number> = Object.fromEntries(people.map(p => [p, 0]));
  let remaining = Math.round(total);
  let able = [...people];

  while (able.length > 0 && remaining > 0) {
    const share = remaining / able.length;
    const tooLow = able.filter(p => (incomes[p] ?? 0) < share - 0.5);

    if (tooLow.length === 0) {
      // Everyone can afford it — distribute remaining equally (whole numbers)
      const base = Math.floor(remaining / able.length);
      const leftover = remaining - base * able.length;
      able.forEach((p, i) => {
        result[p] += base + (i === 0 ? leftover : 0);
      });
      break;
    }

    // Cap the ones who can't afford their share
    for (const p of tooLow) {
      result[p] = Math.round(incomes[p] ?? 0);
      remaining -= result[p];
    }
    able = able.filter(p => !tooLow.includes(p));
  }

  return result;
}

function recalculateSplits(
  expense: Expense,
  people: string[],
  incomes: Record<string, number>
): Expense {
  if (expense.mode === "proportional") {
    return { ...expense, splits: computeProportionalSplits(expense.total, people, incomes) };
  }
  if (expense.mode === "equal") {
    return { ...expense, splits: computeEqualSplits(expense.total, people) };
  }
  if (expense.mode === "affordable") {
    return { ...expense, splits: computeAffordableSplits(expense.total, people, incomes) };
  }
  return expense;
}

// ─── Persistence ────────────────────────────────────────────────────────────

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.people && parsed.categories && parsed.expenses && parsed.incomes) {
        // Backfill mode for expenses saved before this version
        const expenses: ExpensesState = Object.fromEntries(
          Object.entries(parsed.expenses).map(([k, v]) => {
            const exp = v as Partial<Expense> & { total: number; splits: Record<string, number> };
            return [k, { ...exp, mode: exp.mode ?? ("manual" as SplitMode) }];
          })
        );
        return { ...parsed, expenses };
      }
    }
  } catch {
    // ignore corrupt data
  }
  return {
    people: DEFAULT_PEOPLE,
    categories: DEFAULT_CATEGORIES,
    expenses: buildDefaultExpenses(DEFAULT_CATEGORIES, DEFAULT_PEOPLE),
    incomes: Object.fromEntries(DEFAULT_PEOPLE.map(p => [p, 0])),
  };
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ─── Mutations ───────────────────────────────────────────────────────────────

export function updateIncome(state: AppState, person: string, value: number): AppState {
  const newIncomes = { ...state.incomes, [person]: value };
  // Re-run auto-split for any expense that has a non-manual mode
  const newExpenses = Object.fromEntries(
    Object.entries(state.expenses).map(([cat, exp]) => [
      cat,
      recalculateSplits(exp, state.people, newIncomes),
    ])
  );
  return { ...state, incomes: newIncomes, expenses: newExpenses };
}

export function addPerson(state: AppState, name: string): AppState {
  const trimmed = name.trim();
  if (!trimmed || state.people.includes(trimmed)) return state;
  const newPeople = [...state.people, trimmed];
  const newIncomes = { ...state.incomes, [trimmed]: 0 };
  const newExpenses = Object.fromEntries(
    Object.entries(state.expenses).map(([cat, exp]) => {
      // Add person with 0, then recalculate if auto mode
      const withNew = { ...exp, splits: { ...exp.splits, [trimmed]: 0 } };
      return [cat, recalculateSplits(withNew, newPeople, newIncomes)];
    })
  );
  return { ...state, people: newPeople, expenses: newExpenses, incomes: newIncomes };
}

export function removePerson(state: AppState, name: string): AppState {
  if (state.people.length <= 1) return state;
  const newPeople = state.people.filter(p => p !== name);
  const newIncomes = { ...state.incomes };
  delete newIncomes[name];
  const newExpenses = Object.fromEntries(
    Object.entries(state.expenses).map(([cat, exp]) => {
      const newSplits = { ...exp.splits };
      delete newSplits[name];
      const base: Expense = {
        ...exp,
        splits: newSplits,
        total: exp.mode === "manual"
          ? Object.values(newSplits).reduce((a, b) => a + b, 0)
          : exp.total,
      };
      return [cat, recalculateSplits(base, newPeople, newIncomes)];
    })
  );
  return { ...state, people: newPeople, expenses: newExpenses, incomes: newIncomes };
}

export function addCategory(state: AppState, name: string): AppState {
  const trimmed = name.trim();
  if (!trimmed || state.categories.includes(trimmed)) return state;
  return {
    ...state,
    categories: [...state.categories, trimmed],
    expenses: {
      ...state.expenses,
      [trimmed]: buildDefaultExpense(state.people),
    },
  };
}

export function removeCategory(state: AppState, name: string): AppState {
  if (state.categories.length <= 1) return state;
  const newCategories = state.categories.filter(c => c !== name);
  const newExpenses = { ...state.expenses };
  delete newExpenses[name];
  return { ...state, categories: newCategories, expenses: newExpenses };
}

export function resetMonth(state: AppState): AppState {
  return { ...state, expenses: buildDefaultExpenses(state.categories, state.people) };
}
