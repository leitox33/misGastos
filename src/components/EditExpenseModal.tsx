import { useState } from "react";
import { type Expense, type SplitMode, computeEqualSplits, computeProportionalSplits, computeAffordableSplits } from "@/lib/storage";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calculator, TrendingUp, ShieldCheck, AlertCircle, RefreshCw } from "lucide-react";
import { formatMoney } from "@/lib/formatting";

interface Props {
  category: string;
  expense: Expense;
  people: string[];
  incomes: Record<string, number>;
  onClose: () => void;
  onSave: (total: number, splits: Record<string, number>, mode: SplitMode) => void;
}

const MODE_LABELS: Record<SplitMode, string> = {
  manual: "Manual",
  equal: "Partes iguales",
  proportional: "Por ingreso",
  affordable: "Por capacidad",
};

export function EditExpenseModal({ category, expense, people, incomes, onClose, onSave }: Props) {
  const [totalStr, setTotalStr] = useState(expense.total > 0 ? String(Math.round(expense.total)) : "");
  const [splits, setSplits] = useState<Record<string, string>>(() =>
    Object.fromEntries(people.map(p => [p, String(Math.round(expense.splits[p] ?? 0))]))
  );
  const [mode, setMode] = useState<SplitMode>(expense.mode ?? "manual");

  const total = Math.round(parseFloat(totalStr) || 0);
  const parsedSplits = Object.fromEntries(people.map(p => [p, Math.round(parseFloat(splits[p]) || 0)]));
  const sumSplits = Object.values(parsedSplits).reduce((a, b) => a + b, 0);
  const diff = sumSplits - total;
  const isError = total > 0 && Math.abs(diff) > 0.01;
  const isMissingTotal = !totalStr || total <= 0;

  const totalIncome = people.reduce((s, p) => s + (incomes[p] ?? 0), 0);
  const canProporcional = totalIncome > 0 && people.every(p => (incomes[p] ?? 0) > 0);

  function applySplits(newSplits: Record<string, number>, newMode: SplitMode) {
    setSplits(Object.fromEntries(Object.entries(newSplits).map(([p, v]) => [p, String(v)])));
    setMode(newMode);
  }

  const handleDivideEqual = () => {
    if (!total) return;
    applySplits(computeEqualSplits(total, people), "equal");
  };

  const handleDivideProportional = () => {
    if (!total || !canProporcional) return;
    applySplits(computeProportionalSplits(total, people, incomes), "proportional");
  };

  const handleDivideAffordable = () => {
    if (!total) return;
    applySplits(computeAffordableSplits(total, people, incomes), "affordable");
  };

  const handleRecalculate = () => {
    if (!total) return;
    if (mode === "equal") handleDivideEqual();
    else if (mode === "proportional") handleDivideProportional();
    else if (mode === "affordable") handleDivideAffordable();
  };

  const handleTotalChange = (val: string) => {
    setTotalStr(val);
    // Auto-recalculate for auto modes
    const newTotal = parseFloat(val) || 0;
    if (newTotal > 0 && mode !== "manual") {
      if (mode === "equal") {
        setSplits(Object.fromEntries(Object.entries(computeEqualSplits(newTotal, people)).map(([p, v]) => [p, String(v)])));
      } else if (mode === "proportional") {
        setSplits(Object.fromEntries(Object.entries(computeProportionalSplits(newTotal, people, incomes)).map(([p, v]) => [p, String(v)])));
      } else if (mode === "affordable") {
        setSplits(Object.fromEntries(Object.entries(computeAffordableSplits(newTotal, people, incomes)).map(([p, v]) => [p, String(v)])));
      }
    }
  };

  const handleSave = () => {
    if (isError || isMissingTotal) return;
    onSave(total, parsedSplits, mode);
  };

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-lg font-bold">Editar — {category}</DialogTitle>
            {mode !== "manual" && (
              <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                {MODE_LABELS[mode]}
              </span>
            )}
          </div>
        </DialogHeader>

        <div className="flex flex-col gap-5 py-2">
          {/* Total */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="modal-total" className="text-sm font-semibold">Monto total</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
              <Input
                id="modal-total"
                type="number"
                step="any"
                min="0"
                className="pl-7 font-semibold text-base h-10"
                placeholder="0"
                value={totalStr}
                onChange={e => handleTotalChange(e.target.value)}
                autoFocus
                data-testid="input-expense-total"
              />
            </div>
          </div>

          {/* Quick split buttons */}
          <div className="grid grid-cols-3 gap-2">
            <Button
              type="button"
              variant={mode === "equal" ? "default" : "outline"}
              size="sm"
              onClick={handleDivideEqual}
              disabled={!total}
              className="text-xs h-9 flex-col gap-0.5 h-auto py-2"
              data-testid="button-divide-equal"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Igual</span>
            </Button>
            <Button
              type="button"
              variant={mode === "proportional" ? "default" : "outline"}
              size="sm"
              onClick={handleDivideProportional}
              disabled={!total || !canProporcional}
              className="text-xs h-auto py-2 flex-col gap-0.5"
              title={!canProporcional ? "Todos deben tener ingreso cargado" : "Divide según el ingreso de cada uno"}
              data-testid="button-divide-proportional"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Por ingreso</span>
            </Button>
            <Button
              type="button"
              variant={mode === "affordable" ? "default" : "outline"}
              size="sm"
              onClick={handleDivideAffordable}
              disabled={!total}
              className="text-xs h-auto py-2 flex-col gap-0.5"
              title="Divide igual pero respeta lo que cada uno puede pagar"
              data-testid="button-divide-affordable"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Por capacidad</span>
            </Button>
          </div>

          {/* Capacity explanation */}
          {mode === "affordable" && (
            <p className="text-xs text-muted-foreground bg-muted/40 px-3 py-2 rounded-lg -mt-2">
              Divide igual, pero si alguien no llega al monto, paga solo lo que tiene y el resto se redistribuye entre los demas.
            </p>
          )}
          {mode === "proportional" && (
            <p className="text-xs text-muted-foreground bg-muted/40 px-3 py-2 rounded-lg -mt-2">
              Cada uno paga segun su ingreso. Si los ingresos cambian, este gasto se recalcula automaticamente.
            </p>
          )}

          {/* Per-person splits */}
          <div className="flex flex-col gap-2 p-4 bg-muted/30 rounded-lg border">
            {people.map(person => {
              const income = incomes[person] ?? 0;
              const personSplit = parsedSplits[person] ?? 0;
              const exceedsIncome = income > 0 && personSplit > income;
              return (
                <div key={person} className="flex items-center gap-3">
                  <div className="w-20 shrink-0">
                    <Label htmlFor={`split-${person}`} className="font-medium text-sm">{person}</Label>
                    {exceedsIncome && (
                      <p className="text-[10px] text-destructive leading-tight">supera ingreso</p>
                    )}
                  </div>
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                    <Input
                      id={`split-${person}`}
                      type="number"
                      step="any"
                      min="0"
                      className={`pl-7 h-9 text-sm ${exceedsIncome ? "border-destructive" : ""}`}
                      value={splits[person] ?? "0"}
                      onChange={e => {
                        setSplits(prev => ({ ...prev, [person]: e.target.value }));
                        setMode("manual");
                      }}
                      data-testid={`input-split-${person}`}
                    />
                  </div>
                  {total > 0 && (
                    <span className="text-xs text-muted-foreground w-9 text-right shrink-0">
                      {Math.round((personSplit / total) * 100)}%
                    </span>
                  )}
                </div>
              );
            })}

            <div className="flex items-center justify-between pt-2 border-t mt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Suma de partes</span>
                {mode !== "manual" && total > 0 && (
                  <button
                    onClick={handleRecalculate}
                    className="text-muted-foreground hover:text-primary transition-colors"
                    title="Recalcular"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                )}
              </div>
              <span className={`text-xs font-semibold ${isError ? "text-destructive" : "text-emerald-600"}`}>
                {formatMoney(sumSplits)}{total > 0 && !isError && " ✓"}
              </span>
            </div>
          </div>

          {/* Error */}
          {isError && (
            <div className="flex items-center gap-2 text-destructive bg-destructive/10 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <p className="text-xs font-medium">
                {diff > 0
                  ? `Sobran ${formatMoney(Math.abs(diff))} — ajustá las partes o usa una división automática`
                  : `Faltan ${formatMoney(Math.abs(diff))} — ajustá las partes o usa una división automática`}
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose} data-testid="button-cancel-expense">Cancelar</Button>
          <Button onClick={handleSave} disabled={isError || isMissingTotal} data-testid="button-save-expense">
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
