import { useState } from "react";
import { formatMoney } from "@/lib/formatting";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { UserPlus, Trash2, TrendingDown } from "lucide-react";
import { toast } from "sonner";

interface Props {
  people: string[];
  incomes: Record<string, number>;
  totalSpentByPerson: Record<string, number>;
  onSetIncome: (person: string, value: number) => void;
  onAddPerson: (name: string) => void;
  onRemovePerson: (name: string) => void;
}

function getHealthColor(spent: number, income: number) {
  if (!income) return { text: "text-muted-foreground", bar: "bg-muted" };
  const pct = spent / income;
  if (pct < 0.5) return { text: "text-emerald-600 dark:text-emerald-400", bar: "bg-emerald-500" };
  if (pct <= 0.7) return { text: "text-amber-500 dark:text-amber-400", bar: "bg-amber-400" };
  return { text: "text-red-600 dark:text-red-400", bar: "bg-red-500" };
}

export function IncomeSection({ people, incomes, totalSpentByPerson, onSetIncome, onAddPerson, onRemovePerson }: Props) {
  const [newPerson, setNewPerson] = useState("");
  // Local string state per person for smooth typing
  const [localValues, setLocalValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(people.map(p => [p, incomes[p] ? String(incomes[p]) : ""]))
  );

  const handleIncomeChange = (person: string, raw: string) => {
    setLocalValues(prev => ({ ...prev, [person]: raw }));
    const num = parseFloat(raw);
    onSetIncome(person, isNaN(num) || num < 0 ? 0 : Math.round(num));
  };

  const handleAddPerson = () => {
    const trimmed = newPerson.trim();
    if (!trimmed) return;
    if (people.map(p => p.toLowerCase()).includes(trimmed.toLowerCase())) {
      toast.error(`"${trimmed}" ya existe`);
      return;
    }
    onAddPerson(trimmed);
    setLocalValues(prev => ({ ...prev, [trimmed]: "" }));
    setNewPerson("");
    toast.success(`${trimmed} agregado`);
  };

  const handleRemovePerson = (name: string) => {
    if (people.length <= 1) {
      toast.error("Debe haber al menos una persona");
      return;
    }
    onRemovePerson(name);
    setLocalValues(prev => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
    toast.success(`${name} eliminado`);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {people.map(person => {
          const income = incomes[person] ?? 0;
          const spent = totalSpentByPerson[person] ?? 0;
          const pct = income > 0 ? Math.min((spent / income) * 100, 100) : 0;
          const hasIncome = income > 0;
          const deficit = spent - income;
          const colors = getHealthColor(spent, income);

          return (
            <div
              key={person}
              className="flex flex-col gap-3 p-4 bg-card border rounded-xl shadow-sm"
              data-testid={`card-person-${person}`}
            >
              {/* Header */}
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">{person}</span>
                <button
                  onClick={() => handleRemovePerson(person)}
                  className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded"
                  title={`Eliminar ${person}`}
                  data-testid={`button-remove-person-${person}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Income input */}
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  className="pl-7 h-9 text-sm"
                  placeholder="Ingreso mensual"
                  value={localValues[person] ?? ""}
                  onChange={e => handleIncomeChange(person, e.target.value)}
                  data-testid={`input-income-${person}`}
                />
              </div>

              {/* Progress bar */}
              {hasIncome && (
                <div className="flex flex-col gap-1">
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${colors.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-semibold ${colors.text}`}>
                      {Math.round(pct)}% comprometido
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatMoney(spent)} / {formatMoney(income)}
                    </span>
                  </div>
                  {/* Deficit warning */}
                  {deficit > 0 && (
                    <div className="flex items-center gap-1 mt-0.5 text-destructive">
                      <TrendingDown className="w-3 h-3 shrink-0" />
                      <span className="text-xs font-semibold">
                        Déficit de {formatMoney(deficit)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {!hasIncome && (
                <p className="text-xs text-muted-foreground">Sin ingreso cargado</p>
              )}
            </div>
          );
        })}

        {/* Add person card */}
        <div className="flex flex-col gap-2 p-4 bg-card border border-dashed rounded-xl items-center justify-center min-h-[130px]">
          <p className="text-xs text-muted-foreground font-medium">Agregar persona</p>
          <div className="flex gap-2 w-full">
            <Input
              type="text"
              placeholder="Nombre"
              value={newPerson}
              onChange={e => setNewPerson(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleAddPerson()}
              className="h-9 text-sm flex-1"
              maxLength={30}
              data-testid="input-new-person"
            />
            <Button
              size="sm"
              onClick={handleAddPerson}
              disabled={!newPerson.trim()}
              className="h-9 px-3"
              data-testid="button-add-person"
            >
              <UserPlus className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
