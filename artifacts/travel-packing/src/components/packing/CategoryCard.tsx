import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, Minus, X } from "lucide-react";
import type { PackingCategory, PackingItem } from "@workspace/api-client-react";
import { Checkbox } from "@/components/ui/Checkbox";
import { Button } from "@/components/ui/Button";

interface CategoryCardProps {
  category: PackingCategory;
  onToggle: (itemId: string) => void;
  onUpdateQty: (itemId: string, qty: number) => void;
  onDelete: (itemId: string) => void;
  onAddCustom: (name: string, qty: number) => void;
}

export function CategoryCard({ category, onToggle, onUpdateQty, onDelete, onAddCustom }: CategoryCardProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newQty, setNewQty] = useState(1);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim()) {
      onAddCustom(newName, newQty);
      setNewName("");
      setNewQty(1);
      setIsAdding(false);
    }
  };

  const completedCount = category.items.filter(i => i.checked).length;
  const isAllDone = category.items.length > 0 && completedCount === category.items.length;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card rounded-2xl border border-border/50 shadow-glass overflow-hidden flex flex-col h-full print-break-inside-avoid"
    >
      {/* Header */}
      <div className={`p-4 sm:p-5 flex items-center justify-between border-b transition-colors duration-300 ${isAllDone ? 'bg-primary/5 border-primary/20' : 'border-border/50'}`}>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${isAllDone ? 'bg-primary text-white shadow-md' : 'bg-muted text-foreground'}`}>
            {category.icon || "📦"}
          </div>
          <div>
            <h3 className="font-display font-semibold text-lg">{category.name}</h3>
            <p className="text-xs text-muted-foreground">{completedCount} of {category.items.length} packed</p>
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="p-2 sm:p-3 flex-1 flex flex-col gap-1">
        <AnimatePresence>
          {category.items.map((item) => (
            <motion.div 
              key={item.id}
              layout
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="group flex items-center justify-between p-2 rounded-xl hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <Checkbox 
                  checked={item.checked} 
                  onCheckedChange={() => onToggle(item.id)} 
                />
                <span className={`text-sm truncate transition-all duration-300 ${item.checked ? 'text-muted-foreground line-through' : 'text-foreground font-medium'}`}>
                  {item.name}
                </span>
              </div>
              
              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity focus-within:opacity-100 sm:opacity-100 shrink-0 ml-2 no-print">
                <div className="flex items-center bg-background border border-border rounded-lg overflow-hidden h-8">
                  <button 
                    onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                    disabled={item.quantity <= 1}
                    className="w-8 h-full flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30 transition-colors"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-6 text-center text-xs font-semibold">{item.quantity}</span>
                  <button 
                    onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                    className="w-8 h-full flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <button 
                  onClick={() => onDelete(item.id)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              {/* Print only qty badge */}
              <span className="hidden print:inline-block text-xs font-bold px-2 py-1 bg-muted rounded">x{item.quantity}</span>
            </motion.div>
          ))}
        </AnimatePresence>

        {category.items.length === 0 && (
          <div className="py-6 text-center text-sm text-muted-foreground italic">
            No items in this category
          </div>
        )}
      </div>

      {/* Add Custom Footer */}
      <div className="p-3 border-t border-border/50 bg-muted/20 no-print mt-auto">
        <AnimatePresence mode="wait">
          {!isAdding ? (
            <motion.div
              key="btn"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Button 
                variant="ghost-primary" 
                size="sm" 
                className="w-full text-sm py-2 h-auto justify-start"
                onClick={() => setIsAdding(true)}
              >
                <Plus size={16} className="mr-2" /> Add custom item
              </Button>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleAddSubmit}
              className="flex items-center gap-2"
            >
              <input 
                autoFocus
                type="text" 
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="Item name..."
                className="flex-1 h-9 rounded-lg border border-border px-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <input 
                type="number" 
                min="1"
                value={newQty}
                onChange={e => setNewQty(parseInt(e.target.value) || 1)}
                className="w-16 h-9 rounded-lg border border-border px-2 text-sm text-center focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <Button type="submit" size="icon" className="h-9 w-9 shrink-0 rounded-lg">
                <Plus size={16} />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-lg" onClick={() => setIsAdding(false)}>
                <X size={16} />
              </Button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
