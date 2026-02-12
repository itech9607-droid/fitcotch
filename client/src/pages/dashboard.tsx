import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import {
  Flame, Droplets, Footprints, Moon, Dumbbell, TrendingUp, Plus,
  Target, Scale, Activity, Utensils, Zap, ArrowRight
} from "lucide-react";
import { format } from "date-fns";

function CircleProgress({ value, max, size = 80, strokeWidth = 6, color, children }: {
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

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const { user } = useAuth();
  const today = format(new Date(), "yyyy-MM-dd");

  const { data: goals, isLoading: goalsLoading } = useQuery<any>({
    queryKey: ["/api/goals"],
  });

  const { data: todayNutrition, isLoading: nutritionLoading } = useQuery<any>({
    queryKey: ["/api/nutrition/logs/summary", today],
  });

  const { data: todayActivity, isLoading: activityLoading } = useQuery<any>({
    queryKey: ["/api/activity", today],
  });

  const { data: latestMeasurement } = useQuery<any>({
    queryKey: ["/api/measurements/latest"],
  });

  const { data: recentWorkouts } = useQuery<any>({
    queryKey: ["/api/workouts/logs"],
  });

  const isLoading = goalsLoading || nutritionLoading || activityLoading;

  const goal = goals && goals.length > 0 ? goals[0] : null;
  const caloriesConsumed = todayNutrition?.totalCalories || 0;
  const calorieTarget = goal?.targetCalories || 2000;
  const proteinConsumed = todayNutrition?.totalProtein || 0;
  const proteinTarget = goal?.targetProtein || 150;
  const carbsConsumed = todayNutrition?.totalCarbs || 0;
  const carbsTarget = goal?.targetCarbs || 200;
  const fatsConsumed = todayNutrition?.totalFats || 0;
  const fatsTarget = goal?.targetFats || 60;
  const waterMl = todayActivity?.waterMl || 0;
  const steps = todayActivity?.steps || 0;
  const sleepHours = todayActivity?.sleepHours || 0;
  const currentWeight = latestMeasurement?.weightKg ? parseFloat(latestMeasurement.weightKg) : null;
  const targetWeight = goal?.targetWeight ? parseFloat(goal.targetWeight) : null;
  const caloriesRemaining = Math.max(0, calorieTarget - caloriesConsumed);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-20 w-full" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  const firstName = user?.fullName?.split(" ")[0] || "there";

  return (
    <div className="space-y-5 pb-20 md:pb-0">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-dashboard-greeting">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-sm text-muted-foreground">{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/workouts/log">
            <Button size="sm" className="gap-1.5" data-testid="button-log-workout">
              <Plus className="h-4 w-4" />Workout
            </Button>
          </Link>
          <Link href="/nutrition/log">
            <Button size="sm" variant="outline" className="gap-1.5" data-testid="button-log-meal">
              <Plus className="h-4 w-4" />Meal
            </Button>
          </Link>
        </div>
      </div>

      <Card>
        <CardContent className="p-5">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <CircleProgress value={caloriesConsumed} max={calorieTarget} size={120} strokeWidth={8} color="hsl(var(--primary))">
              <span className="text-xl font-bold" data-testid="text-calories-consumed">{caloriesConsumed}</span>
              <span className="text-[10px] text-muted-foreground">of {calorieTarget}</span>
            </CircleProgress>
            <div className="flex-1 w-full space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Daily Calories</span>
                <span className="text-sm text-muted-foreground" data-testid="text-calories-remaining">{caloriesRemaining} kcal remaining</span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Protein", value: proteinConsumed, target: proteinTarget, color: "hsl(217, 91%, 50%)", unit: "g" },
                  { label: "Carbs", value: carbsConsumed, target: carbsTarget, color: "hsl(43, 90%, 50%)", unit: "g" },
                  { label: "Fats", value: fatsConsumed, target: fatsTarget, color: "hsl(4, 78%, 56%)", unit: "g" },
                ].map(macro => (
                  <div key={macro.label} className="flex flex-col items-center" data-testid={`macro-circle-${macro.label.toLowerCase()}`}>
                    <CircleProgress value={macro.value} max={macro.target} size={52} strokeWidth={4} color={macro.color}>
                      <span className="text-xs font-semibold">{macro.value}</span>
                    </CircleProgress>
                    <span className="text-[10px] text-muted-foreground mt-1">{macro.label}</span>
                    <span className="text-[10px] text-muted-foreground">{macro.value}/{macro.target}{macro.unit}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {currentWeight && targetWeight && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Scale className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Weight Progress</span>
            </div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-semibold" data-testid="text-current-weight">{currentWeight} kg</span>
              <span className="text-muted-foreground">Goal: {targetWeight} kg</span>
            </div>
            <div className="relative h-3 bg-muted rounded-full overflow-hidden">
              {(() => {
                const startWeight = goal?.currentWeight ? parseFloat(goal.currentWeight) : null;
                if (!startWeight) {
                  const simplePct = Math.min(100, Math.max(0, 50));
                  return <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: `${simplePct}%` }} />;
                }
                const range = Math.abs(targetWeight - startWeight);
                const progress = range > 0 ? Math.min(100, Math.max(0, (Math.abs(currentWeight - startWeight) / range) * 100)) : 0;
                return <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: `${progress}%` }} />;
              })()}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {Math.abs(currentWeight - targetWeight).toFixed(1)} kg to go
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { icon: Droplets, label: "Water", value: waterMl, target: 2500, unit: "ml", color: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400" },
          { icon: Footprints, label: "Steps", value: steps, target: 10000, unit: "", color: "bg-green-500/10 text-green-600 dark:text-green-400" },
          { icon: Moon, label: "Sleep", value: sleepHours, target: 8, unit: "hrs", color: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400" },
          { icon: Activity, label: "Active", value: todayActivity?.activeMinutes || 0, target: 30, unit: "min", color: "bg-orange-500/10 text-orange-600 dark:text-orange-400" },
        ].map(stat => {
          const pct = stat.target ? Math.min(100, Math.round((stat.value / stat.target) * 100)) : 0;
          return (
            <Card key={stat.label}>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`rounded-md p-1.5 ${stat.color}`}>
                    <stat.icon className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-xs text-muted-foreground">{stat.label}</span>
                </div>
                <p className="text-lg font-bold" data-testid={`text-stat-${stat.label.toLowerCase()}`}>
                  {stat.value.toLocaleString()}<span className="text-xs font-normal text-muted-foreground ml-1">{stat.unit}</span>
                </p>
                <div className="mt-2">
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-500 ${stat.color.includes("cyan") ? "bg-cyan-500" : stat.color.includes("green") ? "bg-green-500" : stat.color.includes("indigo") ? "bg-indigo-500" : "bg-orange-500"}`} style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">{pct}% of {stat.target.toLocaleString()} {stat.unit}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
          <CardTitle className="text-base">Recent Workouts</CardTitle>
          <Link href="/workouts/history">
            <Button variant="ghost" size="sm" data-testid="link-workout-history">View All</Button>
          </Link>
        </CardHeader>
        <CardContent>
          {recentWorkouts && recentWorkouts.length > 0 ? (
            <div className="space-y-2">
              {recentWorkouts.slice(0, 3).map((log: any) => (
                <div key={log.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="rounded-md bg-primary/10 p-2">
                      <Dumbbell className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{log.notes || "Workout"}</p>
                      <p className="text-xs text-muted-foreground">
                        {log.completedAt ? format(new Date(log.completedAt), "MMM d, h:mm a") : ""}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm text-muted-foreground">{log.durationMinutes || 0} min</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <Dumbbell className="h-5 w-5 text-primary" />
              </div>
              <p className="text-sm font-medium mb-1">Ready for your first workout?</p>
              <p className="text-xs text-muted-foreground mb-4">Log a workout to start tracking your fitness journey</p>
              <Link href="/workouts/log">
                <Button size="sm" className="gap-1.5" data-testid="button-first-workout">
                  <Zap className="h-3.5 w-3.5" /> Log Your First Workout
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {!goal && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="rounded-md bg-primary/10 p-2">
                <TrendingUp className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-medium text-sm">Set Your Fitness Goals</p>
                <p className="text-xs text-muted-foreground">Calculate your daily calories and macro targets</p>
              </div>
            </div>
            <Link href="/profile/goals">
              <Button size="sm" className="gap-1.5" data-testid="button-set-goals">
                Set Goals <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
