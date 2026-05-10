import { formatMoney } from "@/lib/formatting";
import { PiggyBank, TrendingDown, TrendingUp, Minus } from "lucide-react";

interface Props {
  people: string[];
  incomes: Record<string, number>;
  totalSpentByPerson: Record<string, number>;
}

export function SavingsPanel({ people, incomes, totalSpentByPerson }: Props) {
  const totalIncome = people.reduce((s, p) => s + (incomes[p] ?? 0), 0);
  const totalSpent = people.reduce((s, p) => s + (totalSpentByPerson[p] ?? 0), 0);
  const totalSavings = totalIncome - totalSpent;
  const anyIncome = people.some(p => (incomes[p] ?? 0) > 0);

  if (!anyIncome) return null;

  return (
    <div className="flex flex-col gap-3">
      {/* Per-person cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {people.map(person => {
          const income = incomes[person] ?? 0;
          const spent = totalSpentByPerson[person] ?? 0;
          const savings = income - spent;
          const savingsPct = income > 0 ? Math.round((savings / income) * 100) : null;

          const isPositive = savings > 0;
          const isZero = savings === 0;

          const bgColor = income === 0
            ? "bg-muted/30"
            : isPositive
            ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
            : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800";

          const textColor = income === 0
            ? "text-muted-foreground"
            : isPositive
            ? "text-emerald-700 dark:text-emerald-400"
            : "text-red-700 dark:text-red-400";

          const Icon = income === 0
            ? Minus
            : isPositive
            ? TrendingUp
            : TrendingDown;

          return (
            <div
              key={person}
              className={`flex flex-col gap-2 p-4 border rounded-xl ${bgColor}`}
              data-testid={`card-savings-${person}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">{person}</span>
                <Icon className={`w-4 h-4 ${textColor}`} />
              </div>

              <div className={`text-2xl font-bold ${textColor}`}>
                {income === 0 ? "—" : formatMoney(Math.abs(savings))}
              </div>

              {income === 0 ? (
                <p className="text-xs text-muted-foreground">Sin ingreso cargado</p>
              ) : (
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-medium ${textColor}`}>
                    {isPositive ? "disponible" : isZero ? "sin margen" : "déficit"}
                  </span>
                  {savingsPct !== null && (
                    <span className={`text-xs font-semibold ${textColor}`}>
                      {Math.abs(savingsPct)}% del ingreso
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Total summary bar */}
      <div className={`flex items-center justify-between p-4 rounded-xl border ${
        totalSavings >= 0
          ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
          : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800"
      }`}>
        <div className="flex items-center gap-2">
          <PiggyBank className={`w-5 h-5 ${totalSavings >= 0 ? "text-emerald-600" : "text-red-600"}`} />
          <span className="font-semibold text-sm">Total del grupo</span>
        </div>
        <div className="flex items-center gap-6 text-sm">
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Ingresos</p>
            <p className="font-semibold">{formatMoney(totalIncome)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Gastos</p>
            <p className="font-semibold">{formatMoney(totalSpent)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">{totalSavings >= 0 ? "Disponible" : "Déficit"}</p>
            <p className={`text-lg font-bold ${totalSavings >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}`}>
              {formatMoney(Math.abs(totalSavings))}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
