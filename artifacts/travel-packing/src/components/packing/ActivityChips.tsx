import { cn } from "@/lib/utils";

const PREDEFINED_ACTIVITIES = [
  { id: 'hiking', label: 'Hiking 🥾' },
  { id: 'swimming', label: 'Swimming 🏊' },
  { id: 'skiing', label: 'Skiing ⛷️' },
  { id: 'sightseeing', label: 'Sightseeing 📸' },
  { id: 'business_meetings', label: 'Meetings 💼' },
  { id: 'camping', label: 'Camping ⛺' },
  { id: 'cycling', label: 'Cycling 🚲' },
  { id: 'surfing', label: 'Surfing 🏄' },
  { id: 'shopping', label: 'Shopping 🛍️' },
  { id: 'nightlife', label: 'Nightlife 🍸' },
];

interface ActivityChipsProps {
  selected: string[];
  onChange: (activities: string[]) => void;
}

export function ActivityChips({ selected, onChange }: ActivityChipsProps) {
  const toggle = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter(a => a !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {PREDEFINED_ACTIVITIES.map(act => {
        const isSelected = selected.includes(act.id);
        return (
          <button
            key={act.id}
            type="button"
            onClick={() => toggle(act.id)}
            className={cn(
              "px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 border-2 active:scale-95",
              isSelected 
                ? "bg-primary/10 border-primary text-primary shadow-sm" 
                : "bg-card border-border text-muted-foreground hover:border-primary/50 hover:bg-muted"
            )}
          >
            {act.label}
          </button>
        );
      })}
    </div>
  );
}
