import { useState } from "react";
import { formatMoney } from "@/lib/formatting";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EditExpenseModal } from "./EditExpenseModal";
import { Pencil, Plus, X } from "lucide-react";
import type { ExpensesState, SplitMode } from "@/lib/storage";
import { toast } from "sonner";

interface Props {
  people: string[];
  categories: string[];
  expenses: ExpensesState;
  incomes: Record<string, number>;
  totalSpentByPerson: Record<string, number>;
  onSaveExpense: (category: string, total: number, splits: Record<string, number>, mode: SplitMode) => void;
  onAddCategory: (name: string) => void;
  onRemoveCategory: (name: string) => void;
}

const MODE_BADGE: Record<SplitMode, { label: string; className: string }> = {
  manual: { label: "", className: "" },
  equal: { label: "=", className: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300" },
  proportional: { label: "%", className: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300" },
  affordable: { label: "♥", className: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
};

export function ExpenseTable({ people, categories, expenses, incomes, totalSpentByPerson, onSaveExpense, onAddCategory, onRemoveCategory }: Props) {
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [showAddCategory, setShowAddCategory] = useState(false);

  const grandTotal = categories.reduce((acc, cat) => acc + (expenses[cat]?.total ?? 0), 0);

  const handleAddCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (categories.map(c => c.toLowerCase()).includes(trimmed.toLowerCase())) {
      toast.error(`"${trimmed}" ya existe`);
      return;
    }
    onAddCategory(trimmed);
    setNewCategory("");
    setShowAddCategory(false);
    toast.success(`"${trimmed}" agregado`);
  };

  const handleRemoveCategory = (cat: string) => {
    if (categories.length <= 1) {
      toast.error("Debe haber al menos un gasto");
      return;
    }
    onRemoveCategory(cat);
    toast.success(`"${cat}" eliminado`);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="border rounded-xl bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="font-bold text-foreground min-w-[110px] sticky left-0 bg-muted/40 z-10">
                  Persona / Gasto
                </TableHead>
                {categories.map(cat => {
                  const mode = expenses[cat]?.mode ?? "manual";
                  const badge = MODE_BADGE[mode];
                  return (
                    <TableHead key={cat} className="font-semibold min-w-[130px] group">
                      <div className="flex items-center justify-between gap-1">
                        <button
                          className="flex items-center gap-1.5 hover:text-primary transition-colors cursor-pointer text-left"
                          onClick={() => setEditingCategory(cat)}
                          title={`Editar ${cat}`}
                          data-testid={`button-edit-category-${cat}`}
                        >
                          {badge.label && (
                            <span className={`text-[10px] font-bold px-1 py-0.5 rounded leading-none ${badge.className}`}>
                              {badge.label}
                            </span>
                          )}
                          {cat}
                          <Pencil className="w-3 h-3 opacity-0 group-hover:opacity-50 transition-opacity shrink-0" />
                        </button>
                        <button
                          onClick={() => handleRemoveCategory(cat)}
                          className="opacity-0 group-hover:opacity-60 hover:!opacity-100 text-destructive transition-opacity shrink-0"
                          title={`Eliminar ${cat}`}
                          data-testid={`button-remove-category-${cat}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </TableHead>
                  );
                })}
                <TableHead className="font-bold text-right text-foreground min-w-[110px]">
                  Total
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {people.map((person, idx) => (
                <TableRow
                  key={person}
                  className={idx % 2 === 0 ? "bg-background" : "bg-muted/10"}
                  data-testid={`row-person-${person}`}
                >
                  <TableCell className="font-semibold sticky left-0 bg-inherit z-10">
                    {person}
                  </TableCell>
                  {categories.map(cat => {
                    const val = expenses[cat]?.splits[person] ?? 0;
                    return (
                      <TableCell
                        key={cat}
                        className="cursor-pointer hover:bg-muted/30 transition-colors"
                        onClick={() => setEditingCategory(cat)}
                        data-testid={`cell-${person}-${cat}`}
                      >
                        {val > 0 ? (
                          <span className="font-medium text-foreground">{formatMoney(val)}</span>
                        ) : (
                          <span className="text-muted-foreground/40">—</span>
                        )}
                      </TableCell>
                    );
                  })}
                  <TableCell className="text-right font-bold text-foreground">
                    {formatMoney(totalSpentByPerson[person] ?? 0)}
                  </TableCell>
                </TableRow>
              ))}

              <TableRow className="bg-muted/30 border-t-2 hover:bg-muted/30 font-semibold">
                <TableCell className="font-bold text-foreground sticky left-0 bg-muted/30 z-10">
                  Total gasto
                </TableCell>
                {categories.map(cat => (
                  <TableCell key={cat} className="text-foreground">
                    {(expenses[cat]?.total ?? 0) > 0
                      ? formatMoney(expenses[cat].total)
                      : <span className="text-muted-foreground/40">$0</span>
                    }
                  </TableCell>
                ))}
                <TableCell className="text-right font-bold text-primary text-base">
                  {formatMoney(grandTotal)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mode legend */}
      <div className="flex items-center gap-3 text-[11px] text-muted-foreground px-1">
        <span className="font-medium">Modo de división:</span>
        {(Object.entries(MODE_BADGE) as [SplitMode, typeof MODE_BADGE[SplitMode]][])
          .filter(([, b]) => b.label)
          .map(([key, b]) => (
            <span key={key} className="flex items-center gap-1">
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold leading-none ${b.className}`}>{b.label}</span>
              {key === "equal" ? "Partes iguales" : key === "proportional" ? "Por ingreso (auto)" : "Por capacidad (auto)"}
            </span>
          ))
        }
      </div>

      {/* Add category row */}
      <div className="flex justify-end">
        {showAddCategory ? (
          <div className="flex gap-2 items-center">
            <Input
              type="text"
              placeholder="Nombre del gasto (ej: Netflix)"
              value={newCategory}
              onChange={e => setNewCategory(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") handleAddCategory();
                if (e.key === "Escape") setShowAddCategory(false);
              }}
              className="h-9 text-sm w-60"
              maxLength={30}
              autoFocus
              data-testid="input-new-category"
            />
            <Button size="sm" onClick={handleAddCategory} disabled={!newCategory.trim()} data-testid="button-confirm-add-category">
              Agregar
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setShowAddCategory(false); setNewCategory(""); }}>
              Cancelar
            </Button>
          </div>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowAddCategory(true)}
            className="gap-1.5"
            data-testid="button-add-category"
          >
            <Plus className="w-3.5 h-3.5" />
            Agregar gasto
          </Button>
        )}
      </div>

      {editingCategory && (
        <EditExpenseModal
          category={editingCategory}
          expense={expenses[editingCategory] ?? { total: 0, splits: Object.fromEntries(people.map(p => [p, 0])), mode: "manual" }}
          people={people}
          incomes={incomes}
          onClose={() => setEditingCategory(null)}
          onSave={(total, splits, mode) => {
            onSaveExpense(editingCategory, total, splits, mode);
            setEditingCategory(null);
          }}
        />
      )}
    </div>
  );
}
