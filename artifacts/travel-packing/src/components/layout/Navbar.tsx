import { Link } from "wouter";
import { PlaneTakeoff, Github } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white shadow-lg shadow-primary/20 group-hover:shadow-primary/40 group-hover:scale-105 transition-all duration-300">
            <PlaneTakeoff size={20} strokeWidth={2.5} />
          </div>
          <span className="font-display font-bold text-xl tracking-tight hidden sm:block text-foreground group-hover:text-primary transition-colors">
            Pack<span className="text-primary">Smart</span>
          </span>
        </Link>

        <div className="flex items-center gap-4">
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="text-muted-foreground hover:text-foreground transition-colors p-2 rounded-full hover:bg-muted"
          >
            <Github size={20} />
          </a>
        </div>
      </div>
    </header>
  );
}
