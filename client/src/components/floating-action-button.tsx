import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Plus, X, Utensils, Dumbbell, Activity, Scale
} from "lucide-react";

const FAB_ITEMS = [
  { href: "/nutrition/log", icon: Utensils, label: "Log Meal", color: "bg-green-500 dark:bg-green-600" },
  { href: "/workouts/log", icon: Dumbbell, label: "Log Workout", color: "bg-blue-500 dark:bg-blue-600" },
  { href: "/tracking", icon: Activity, label: "Log Activity", color: "bg-purple-500 dark:bg-purple-600" },
  { href: "/tracking", icon: Scale, label: "Log Weight", color: "bg-orange-500 dark:bg-orange-600" },
];

export default function FloatingActionButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [, setLocation] = useLocation();

  const handleNavigate = (href: string) => {
    setIsOpen(false);
    setLocation(href);
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 md:hidden"
          onClick={() => setIsOpen(false)}
          data-testid="fab-overlay"
        />
      )}

      <div className="fixed bottom-20 right-4 z-50 md:hidden flex flex-col-reverse items-end gap-2">
        {isOpen && FAB_ITEMS.map((item, i) => (
          <div
            key={item.href + item.label}
            className="flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2"
            style={{ animationDelay: `${i * 50}ms`, animationFillMode: "both" }}
          >
            <span className="bg-background text-foreground text-xs font-medium px-2.5 py-1 rounded-md shadow-md border" data-testid={`fab-label-${item.label.toLowerCase().replace(/\s+/g, "-")}`}>
              {item.label}
            </span>
            <Button
              size="icon"
              className={`rounded-full shadow-lg ${item.color} text-white border-0`}
              onClick={() => handleNavigate(item.href)}
              data-testid={`fab-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
            >
              <item.icon className="h-4 w-4" />
            </Button>
          </div>
        ))}

        <Button
          size="icon"
          className={`rounded-full shadow-lg transition-transform duration-200 ${isOpen ? "rotate-45" : ""}`}
          onClick={() => setIsOpen(o => !o)}
          data-testid="button-fab-toggle"
        >
          {isOpen ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
        </Button>
      </div>
    </>
  );
}
