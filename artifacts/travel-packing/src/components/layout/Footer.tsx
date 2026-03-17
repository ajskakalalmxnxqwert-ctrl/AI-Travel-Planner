import { PlaneTakeoff } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto py-8 border-t bg-white/50 dark:bg-background/50 backdrop-blur-sm no-print relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-muted-foreground text-sm">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white">
            <PlaneTakeoff size={13} strokeWidth={2.5} />
          </div>
          <span className="font-semibold text-foreground">
            Pack<span className="text-primary">Smart</span>
          </span>
        </div>
        <p>© {new Date().getFullYear()} PackSmart. Built for modern adventurers.</p>
      </div>
    </footer>
  );
}
