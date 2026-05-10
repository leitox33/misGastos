import { useState, useEffect, useCallback } from "react";
import {
  loadState,
  saveState,
  updateIncome,
  addPerson,
  removePerson,
  addCategory,
  removeCategory,
  resetMonth,
  type AppState,
  type SplitMode,
} from "@/lib/storage";
import { IncomeSection } from "@/components/IncomeSection";
import { ExpenseTable } from "@/components/ExpenseTable";
import { SavingsPanel } from "@/components/SavingsPanel";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { RotateCcw, Wallet } from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";

function App() {
  const [state, setState] = useState<AppState>(loadState);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const handleSetIncome = useCallback((person: string, value: number) => {
    setState(prev => updateIncome(prev, person, value));
  }, []);

  const handleSaveExpense = useCallback(
    (category: string, total: number, splits: Record<string, number>, mode: SplitMode) => {
      setState(prev => ({
        ...prev,
        expenses: { ...prev.expenses, [category]: { total, splits, mode } },
      }));
    },
    []
  );

  const handleAddPerson = useCallback((name: string) => {
    setState(prev => addPerson(prev, name));
  }, []);

  const handleRemovePerson = useCallback((name: string) => {
    setState(prev => removePerson(prev, name));
  }, []);

  const handleAddCategory = useCallback((name: string) => {
    setState(prev => addCategory(prev, name));
  }, []);

  const handleRemoveCategory = useCallback((name: string) => {
    setState(prev => removeCategory(prev, name));
  }, []);

  const handleResetMonth = useCallback(() => {
    setState(prev => resetMonth(prev));
  }, []);

  const totalSpentByPerson: Record<string, number> = Object.fromEntries(
    state.people.map(person => [
      person,
      state.categories.reduce(
        (acc, cat) => acc + (state.expenses[cat]?.splits[person] ?? 0),
        0
      ),
    ])
  );

  return (
    <TooltipProvider>
      <div className="min-h-[100dvh] w-full bg-background text-foreground pb-20">
        <header className="bg-card border-b sticky top-0 z-30 shadow-sm">
          <div className="container max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Wallet className="w-5 h-5 text-primary" />
              <h1 className="text-lg font-bold tracking-tight">Gastos Compartidos</h1>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:border-destructive"
                  data-testid="button-reset-month"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                  Resetear mes
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Resetear el mes?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Los gastos se borrarán pero los ingresos, personas y categorías se
                    mantendrán. Esta acción no se puede deshacer.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleResetMonth}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Sí, resetear
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </header>

        <main className="container max-w-6xl mx-auto px-4 py-6 flex flex-col gap-8">
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Ingresos Mensuales
            </h2>
            <IncomeSection
              people={state.people}
              incomes={state.incomes}
              totalSpentByPerson={totalSpentByPerson}
              onSetIncome={handleSetIncome}
              onAddPerson={handleAddPerson}
              onRemovePerson={handleRemovePerson}
            />
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Capacidad de Ahorro
            </h2>
            <SavingsPanel
              people={state.people}
              incomes={state.incomes}
              totalSpentByPerson={totalSpentByPerson}
            />
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              División de Gastos
            </h2>
            <ExpenseTable
              people={state.people}
              categories={state.categories}
              expenses={state.expenses}
              incomes={state.incomes}
              totalSpentByPerson={totalSpentByPerson}
              onSaveExpense={handleSaveExpense}
              onAddCategory={handleAddCategory}
              onRemoveCategory={handleRemoveCategory}
            />
          </section>
        </main>
      </div>
      <Toaster position="bottom-right" richColors />
    </TooltipProvider>
  );
}

export default App;
