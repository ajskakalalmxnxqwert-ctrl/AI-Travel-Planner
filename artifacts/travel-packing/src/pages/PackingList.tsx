import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { ChevronLeft, Copy, Printer, Download, Sparkles, LayoutGrid } from "lucide-react";

import { usePackingStore } from "@/store/use-packing-store";
import { copyListToClipboard, downloadListAsPDF } from "@/lib/export-utils";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CategoryCard } from "@/components/packing/CategoryCard";
import { TravelTipCard } from "@/components/packing/TravelTipCard";
import { Button } from "@/components/ui/Button";

export default function PackingList() {
  const [, setLocation] = useLocation();
  const { list, isLoaded, toggleItem, updateItemQuantity, deleteItem, addCustomItem, getStats, clearList } = usePackingStore();
  const [hasCelebrated, setHasCelebrated] = useState(false);
  const [copyStatus, setCopyStatus] = useState("Copy List");

  const stats = getStats();

  useEffect(() => {
    if (isLoaded && !list) {
      // If store is loaded but no list exists, redirect home
      setLocation("/");
    }
  }, [isLoaded, list, setLocation]);

  useEffect(() => {
    // Celebrate 100% completion!
    if (stats.percentage === 100 && stats.total > 0 && !hasCelebrated) {
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#0F76D2', '#FF7F50', '#10B981']
      });
      setHasCelebrated(true);
    } else if (stats.percentage < 100) {
      setHasCelebrated(false);
    }
  }, [stats.percentage, stats.total, hasCelebrated]);

  if (!isLoaded || !list) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  const handleCopy = async () => {
    await copyListToClipboard(list);
    setCopyStatus("Copied!");
    setTimeout(() => setCopyStatus("Copy List"), 2000);
  };

  const handleStartOver = () => {
    if (confirm("Are you sure you want to start over? This list will be lost.")) {
      clearList();
      setLocation("/");
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      
      {/* Sticky Progress & Toolbar */}
      <div className="sticky top-16 z-40 bg-background/95 backdrop-blur-xl border-b shadow-sm no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            
            <div className="flex-1 max-w-xl">
              <div className="flex items-end justify-between mb-2">
                <div>
                  <h1 className="font-display font-bold text-xl sm:text-2xl text-foreground flex items-center gap-2">
                    <MapPinIcon className="text-primary" /> {list.destination}
                  </h1>
                  <p className="text-sm text-muted-foreground">{stats.packed} of {stats.total} items packed</p>
                </div>
                <span className="text-2xl font-black text-primary">{stats.percentage}%</span>
              </div>
              <div className="h-3 w-full bg-muted rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-500 ease-out"
                  initial={{ width: 0 }}
                  animate={{ width: `${stats.percentage}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 hide-scrollbar">
              <Button variant="outline" size="sm" onClick={handleCopy} className="shrink-0">
                <Copy size={16} className="mr-2" /> {copyStatus}
              </Button>
              <Button variant="outline" size="sm" onClick={() => window.print()} className="shrink-0">
                <Printer size={16} className="mr-2" /> Print
              </Button>
              <Button variant="default" size="sm" onClick={() => downloadListAsPDF(list)} className="shrink-0">
                <Download size={16} className="mr-2" /> PDF
              </Button>
            </div>
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        
        <div className="mb-6 flex items-center justify-between no-print">
          <Button variant="ghost" onClick={handleStartOver} className="-ml-4">
            <ChevronLeft size={20} className="mr-1" /> Start Over
          </Button>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 auto-rows-max items-start">
          {list.categories.map((category, i) => (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <CategoryCard 
                category={category}
                onToggle={(id) => toggleItem(category.id, id)}
                onUpdateQty={(id, qty) => updateItemQuantity(category.id, id, qty)}
                onDelete={(id) => deleteItem(category.id, id)}
                onAddCustom={(name, qty) => addCustomItem(category.id, name, qty)}
              />
            </motion.div>
          ))}
        </div>

        {/* Empty State if absolutely no categories */}
        {list.categories.length === 0 && (
          <div className="text-center py-20">
            <img 
              src={`${import.meta.env.BASE_URL}images/empty-illustration.png`} 
              alt="Empty suitcase" 
              className="w-64 h-auto mx-auto mb-6 opacity-80"
            />
            <h3 className="text-2xl font-display font-bold mb-2">Your suitcase is empty!</h3>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">Something went wrong during generation or you deleted all categories.</p>
            <Button onClick={handleStartOver}>Create New List</Button>
          </div>
        )}

        {/* AI Travel Tips */}
        {list.travelTips && list.travelTips.length > 0 && (
          <div className="mt-16 pt-10 border-t border-border/50">
            <div className="flex items-center gap-2 mb-6">
              <Sparkles className="text-accent" size={24} />
              <h2 className="text-2xl font-display font-bold">AI Travel Insights</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {list.travelTips.map((tip, i) => (
                <TravelTipCard key={i} tip={tip} />
              ))}
            </div>
          </div>
        )}

      </main>
      <Footer />
    </div>
  );
}

// Inline MapPinIcon for convenience here
function MapPinIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`w-5 h-5 ${className}`}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}
