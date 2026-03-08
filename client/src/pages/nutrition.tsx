import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Utensils, Plus, ChevronLeft, ChevronRight, Zap } from "lucide-react";
import { format, addDays, subDays } from "date-fns";

function CircleProgress({ value, max, size = 64, strokeWidth = 5, color, children }: {
  value: number; max: number; size?: number; strokeWidth?: number; color: string; children?: React.ReactNode;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  const offset = circumference * (1 - pct);
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={strokeWidth} className="text-muted/50" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={strokeWidth} strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" className="transition-all duration-700" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {children}
      </div>
    </div>
  );
}

const MEAL_COLORS: Record<string, string> = {
  breakfast: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  lunch: "bg-green-500/10 text-green-600 dark:text-green-400",
  dinner: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  snack: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
};

export default function NutritionPage() {
  const [date, setDate] = useState(new Date());
  const dateStr = format(date, "yyyy-MM-dd");

  const { data: summary, isLoading: summaryLoading } = useQuery<any>({
    queryKey: ["/api/nutrition/logs/summary", dateStr],
  });

  const { data: logs, isLoading: logsLoading } = useQuery<any[]>({
    queryKey: ["/api/nutrition/logs", dateStr],
  });

  const { data: goals } = useQuery<any[]>({
    queryKey: ["/api/goals"],
  });
  const { data: plans } = useQuery<any[]>({
    queryKey: ["/api/nutrition/plans"],
  });

  const goal = goals?.[0];
  const activePlan = plans?.find((plan) => plan.isActive) || plans?.[0];
  const isLoading = summaryLoading || logsLoading;

  const caloriesConsumed = summary?.totalCalories || 0;
  const calorieTarget = goal?.targetCalories || 2000;
  const caloriesRemaining = Math.max(0, calorieTarget - caloriesConsumed);

  const macros = [
    { label: "Protein", value: summary?.totalProtein || 0, target: goal?.targetProtein || 150, color: "hsl(217, 91%, 50%)", unit: "g" },
    { label: "Carbs", value: summary?.totalCarbs || 0, target: goal?.targetCarbs || 200, color: "hsl(43, 90%, 50%)", unit: "g" },
    { label: "Fats", value: summary?.totalFats || 0, target: goal?.targetFats || 60, color: "hsl(4, 78%, 56%)", unit: "g" },
  ];

  if (isLoading) {
    return (
      <div className="space-y-4 pb-20 md:pb-0">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20 md:pb-0">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-bold" data-testid="text-nutrition-title">Nutrition</h1>
        <Link href="/nutrition/log">
          <Button size="sm" className="gap-1.5" data-testid="button-log-meal-page">
            <Plus className="h-4 w-4" />Log Meal
          </Button>
        </Link>
      </div>

      <div className="flex items-center justify-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => setDate(d => subDays(d, 1))} data-testid="button-prev-day">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="font-medium text-sm min-w-[140px] text-center" data-testid="text-nutrition-date">
          {format(date, "EEEE, MMM d")}
        </span>
        <Button variant="ghost" size="icon" onClick={() => setDate(d => addDays(d, 1))} data-testid="button-next-day">
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <Card>
        <CardContent className="p-5">
          <div className="flex flex-col items-center mb-5">
            <CircleProgress value={caloriesConsumed} max={calorieTarget} size={130} strokeWidth={8} color="hsl(var(--primary))">
              <span className="text-2xl font-bold" data-testid="text-total-calories">{caloriesConsumed}</span>
              <span className="text-[10px] text-muted-foreground">of {calorieTarget} kcal</span>
            </CircleProgress>
            <p className="text-sm text-muted-foreground mt-2" data-testid="text-remaining-calories">
              {caloriesRemaining > 0 ? `${caloriesRemaining} kcal remaining` : "Target reached!"}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            {macros.map(macro => (
              <div key={macro.label} className="flex flex-col items-center">
                <CircleProgress value={macro.value} max={macro.target} size={60} strokeWidth={4} color={macro.color}>
                  <span className="text-xs font-bold">{macro.value}</span>
                </CircleProgress>
                <span className="text-xs font-medium mt-1.5">{macro.label}</span>
                <span className="text-[10px] text-muted-foreground">{macro.value} / {macro.target}{macro.unit}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {activePlan && (
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">Active Nutrition Plan</CardTitle>
            <Link href={`/nutrition/plan/${activePlan.id}`}>
              <Button variant="outline" size="sm" data-testid="link-nutrition-plan-detail">View Plan</Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="font-medium" data-testid="text-active-nutrition-plan-name">{activePlan.planName || "Nutrition Plan"}</p>
                <p className="text-xs text-muted-foreground">Daily targets and meal templates assigned by your coach</p>
              </div>
              <Badge>{activePlan.isActive ? "Active" : "Inactive"}</Badge>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground">Calories</p>
                <p className="font-semibold">{activePlan.dailyCalories || 0}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Protein</p>
                <p className="font-semibold">{activePlan.dailyProtein || 0}g</p>
              </div>
              <div>
                <p className="text-muted-foreground">Carbs</p>
                <p className="font-semibold">{activePlan.dailyCarbs || 0}g</p>
              </div>
              <div>
                <p className="text-muted-foreground">Fats</p>
                <p className="font-semibold">{activePlan.dailyFats || 0}g</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Meals</CardTitle>
        </CardHeader>
        <CardContent>
          {logs && logs.length > 0 ? (
            <div className="space-y-2">
              {logs.map((log: any) => (
                <div key={log.id} className="flex items-center gap-3 py-2 border-b last:border-0">
                  <div className={`rounded-md p-2 shrink-0 ${MEAL_COLORS[log.mealType] || MEAL_COLORS.snack}`}>
                    <Utensils className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium truncate">{log.foodName}</p>
                      <Badge variant="secondary" className="text-[10px]">{log.mealType}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {log.calories || 0} kcal &middot; P: {log.protein || 0}g &middot; C: {log.carbs || 0}g &middot; F: {log.fats || 0}g
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <Utensils className="h-5 w-5 text-primary" />
              </div>
              <p className="text-sm font-medium mb-1">Start your day right!</p>
              <p className="text-xs text-muted-foreground mb-4">Log your first meal to track your nutrition</p>
              <Link href="/nutrition/log">
                <Button size="sm" className="gap-1.5" data-testid="button-log-first-meal">
                  <Zap className="h-3.5 w-3.5" /> Log a Meal
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
