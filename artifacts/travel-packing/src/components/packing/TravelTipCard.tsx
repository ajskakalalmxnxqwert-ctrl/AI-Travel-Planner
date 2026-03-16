import { Info, Sun, Shield, Globe } from "lucide-react";
import type { TravelTip } from "@workspace/api-client-react";

const tipStyles = {
  weather: { icon: Sun, color: "text-amber-500", bg: "bg-amber-50 border-amber-200" },
  safety: { icon: Shield, color: "text-red-500", bg: "bg-red-50 border-red-200" },
  local: { icon: Info, color: "text-blue-500", bg: "bg-blue-50 border-blue-200" },
  cultural: { icon: Globe, color: "text-emerald-500", bg: "bg-emerald-50 border-emerald-200" },
};

export function TravelTipCard({ tip }: { tip: TravelTip }) {
  const style = tipStyles[tip.type as keyof typeof tipStyles] || tipStyles.local;
  const Icon = style.icon;

  return (
    <div className={`p-4 rounded-xl border ${style.bg} flex gap-4 print-break-inside-avoid`}>
      <div className={`shrink-0 mt-1 ${style.color}`}>
        <Icon size={24} />
      </div>
      <div>
        <h4 className={`font-semibold text-sm mb-1 ${style.color}`}>{tip.title}</h4>
        <p className="text-sm text-foreground/80 leading-relaxed">{tip.description}</p>
      </div>
    </div>
  );
}
