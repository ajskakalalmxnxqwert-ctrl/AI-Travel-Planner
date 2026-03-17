import { useState } from "react";
import { useLocation } from "wouter";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { motion } from "framer-motion";
import { MapPin, Calendar, Briefcase, Sparkles, AlertCircle, Luggage } from "lucide-react";

import { useGeneratePackingList } from "@workspace/api-client-react";
import type { TripDetails } from "@workspace/api-client-react";
import { usePackingStore } from "@/store/use-packing-store";

import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ActivityChips } from "@/components/packing/ActivityChips";

// Zod schema matching the TripDetails type
const formSchema = z.object({
  destination: z.string().min(2, "Destination is required"),
  days: z.number().min(1, "Must be at least 1 day").max(365, "Max 365 days"),
  season: z.enum(["summer", "winter", "monsoon", "spring", "autumn"]),
  tripType: z.enum(["business", "vacation", "adventure", "beach", "hiking", "camping", "city_trip"]),
  activities: z.array(z.string()).min(1, "Select at least one activity"),
  gender: z.enum(["male", "female", "non_binary", "prefer_not_to_say"]).optional(),
  accommodation: z.enum(["hotel", "hostel", "camping", "airbnb", "resort"]),
  weatherSensitivity: z.enum(["normal", "cold_sensitive", "heat_sensitive"])
});

export default function Landing() {
  const [, setLocation] = useLocation();
  const { setNewList } = usePackingStore();
  const generateMutation = useGeneratePackingList();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      destination: "",
      days: 3,
      season: "summer",
      tripType: "vacation",
      activities: [],
      accommodation: "hotel",
      weatherSensitivity: "normal",
      gender: "prefer_not_to_say"
    }
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      const response = await generateMutation.mutateAsync({ data: values as TripDetails });
      setNewList(response);
      setLocation("/list");
    } catch (error) {
      console.error("Failed to generate list", error);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 flex flex-col items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        
        {/* Background Unsplash Image with Overlay */}
        {/* landing page hero scenic mountain landscape */}
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1920&h=1080&fit=crop" 
            alt="Beautiful travel destination" 
            className="w-full h-full object-cover opacity-20 dark:opacity-10 object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/80 to-background"></div>
        </div>

        <div className="w-full max-w-3xl z-10">
          <div className="text-center mb-10">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="inline-block mb-4"
            >
              <img 
                src={`${import.meta.env.BASE_URL}images/logo-mark.png`} 
                alt="PackSmart Logo" 
                className="w-20 h-20 mx-auto drop-shadow-xl"
              />
            </motion.div>
            <motion.h1 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-black text-foreground mb-4"
            >
              Your Perfect Trip <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Starts Here.</span>
            </motion.h1>
            <motion.p 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-lg text-muted-foreground max-w-2xl mx-auto font-medium"
            >
              Generate a personalized packing checklist tailored to your destination, weather, and activities in seconds.
            </motion.p>
          </div>

          <motion.div 
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 100 }}
            className="bg-card/80 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/20 dark:border-white/10 overflow-hidden"
          >
            {/* Card Header — matches reference site */}
            <div className="bg-primary/5 rounded-t-3xl border-b border-primary/10 px-6 sm:px-8 pt-6 pb-5">
              <div className="flex items-center gap-2 mb-1">
                <Luggage className="text-primary w-5 h-5" />
                <h2 className="text-xl font-bold text-foreground">Trip Details</h2>
              </div>
              <p className="text-sm text-muted-foreground">Fill in your travel information to generate your personalized packing list.</p>
            </div>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 p-6 sm:p-8">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Destination */}
                <div className="md:col-span-2 space-y-2">
                  <label className="text-sm font-bold text-foreground ml-1">Where are you going?</label>
                  <Input 
                    icon={<MapPin size={18} />}
                    placeholder="e.g. Kyoto, Japan or French Alps" 
                    {...form.register("destination")}
                  />
                  {form.formState.errors.destination && (
                    <p className="text-sm text-destructive mt-1 flex items-center gap-1"><AlertCircle size={14}/> {form.formState.errors.destination.message}</p>
                  )}
                </div>

                {/* Days */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground ml-1">Duration (days)</label>
                  <Input 
                    type="number"
                    icon={<Calendar size={18} />}
                    {...form.register("days", { valueAsNumber: true })}
                  />
                </div>

                {/* Trip Type */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground ml-1">Trip Type</label>
                  <div className="relative">
                    <Briefcase size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                    <select 
                      className="w-full h-12 rounded-xl border-2 border-border bg-card pl-11 pr-4 py-2 text-sm text-foreground shadow-sm focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 appearance-none"
                      {...form.register("tripType")}
                    >
                      <option value="vacation">Vacation / Leisure</option>
                      <option value="business">Business</option>
                      <option value="adventure">Adventure</option>
                      <option value="beach">Beach Holiday</option>
                      <option value="city_trip">City Break</option>
                      <option value="hiking">Hiking / Trekking</option>
                      <option value="camping">Camping</option>
                    </select>
                  </div>
                </div>

                {/* Season & Accomm */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground ml-1">Season/Weather</label>
                  <select 
                    className="w-full h-12 rounded-xl border-2 border-border bg-card px-4 py-2 text-sm text-foreground shadow-sm focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                    {...form.register("season")}
                  >
                    <option value="summer">Summer / Hot</option>
                    <option value="winter">Winter / Cold</option>
                    <option value="spring">Spring / Mild</option>
                    <option value="autumn">Autumn / Cool</option>
                    <option value="monsoon">Monsoon / Rainy</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground ml-1">Accommodation</label>
                  <select 
                    className="w-full h-12 rounded-xl border-2 border-border bg-card px-4 py-2 text-sm text-foreground shadow-sm focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                    {...form.register("accommodation")}
                  >
                    <option value="hotel">Hotel</option>
                    <option value="airbnb">Airbnb / Rental</option>
                    <option value="hostel">Hostel</option>
                    <option value="resort">Resort</option>
                    <option value="camping">Camping</option>
                  </select>
                </div>

                {/* Activities */}
                <div className="md:col-span-2 space-y-2 pt-2">
                  <label className="text-sm font-bold text-foreground ml-1">Planned Activities</label>
                  <Controller
                    control={form.control}
                    name="activities"
                    render={({ field }) => (
                      <ActivityChips 
                        selected={field.value} 
                        onChange={field.onChange} 
                      />
                    )}
                  />
                  {form.formState.errors.activities && (
                    <p className="text-sm text-destructive mt-1 flex items-center gap-1"><AlertCircle size={14}/> {form.formState.errors.activities.message}</p>
                  )}
                </div>

                {/* Personalization (Gender/Sensitivity) */}
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-border/50">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-foreground ml-1">I tend to run...</label>
                    <div className="flex bg-muted p-1 rounded-xl">
                      {(['normal', 'cold_sensitive', 'heat_sensitive'] as const).map((val) => (
                        <label key={val} className="flex-1 cursor-pointer">
                          <input type="radio" value={val} className="peer sr-only" {...form.register("weatherSensitivity")} />
                          <div className="text-center py-2 text-xs font-medium rounded-lg transition-colors peer-checked:bg-white peer-checked:shadow-sm peer-checked:text-primary text-muted-foreground">
                            {val === 'normal' ? 'Normal' : val === 'cold_sensitive' ? 'Cold' : 'Hot'}
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-foreground ml-1">Packing for...</label>
                    <select 
                      className="w-full h-10 rounded-xl border-2 border-border bg-card px-4 text-sm text-foreground shadow-sm focus:outline-none focus:border-primary"
                      {...form.register("gender")}
                    >
                      <option value="prefer_not_to_say">General (Unisex)</option>
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                      <option value="non_binary">Non-binary</option>
                    </select>
                  </div>
                </div>

              </div>

              <div className="pt-6">
                <Button 
                  type="submit" 
                  size="lg" 
                  className="w-full text-lg group"
                  disabled={generateMutation.isPending}
                >
                  {generateMutation.isPending ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-3"></div>
                      AI is crafting your list… (up to 30s)
                    </>
                  ) : (
                    <>
                      <Sparkles size={20} className="mr-2 group-hover:scale-110 transition-transform" />
                      Generate My Packing List
                    </>
                  )}
                </Button>
                {generateMutation.isError && (
                  <p className="text-sm text-destructive text-center mt-3 p-3 bg-destructive/10 rounded-lg">
                    {generateMutation.error?.message || "Failed to connect to the AI. Please try again."}
                  </p>
                )}
              </div>
            </form>
          </motion.div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
