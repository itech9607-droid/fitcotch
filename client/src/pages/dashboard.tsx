import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import {
  Flame, Droplets, Footprints, Moon, Dumbbell, TrendingUp, Plus,
  Target, Scale, Activity
} from "lucide-react";
import { format } from "date-fns";

function StatCard({ icon: Icon, label, value, target, unit, color }: {
  icon: any; label: string; value: number; target?: number; unit: string; color: string;
}) {
  const pct = target ? Math.min(100, Math.round((value / target) * 100)) : 0;
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className={`rounded-md p-2 ${color}`}>
            <Icon className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-lg font-bold" data-testid={`text-stat-${label.toLowerCase().replace(/\s/g, "-")}`}>
              {value.toLocaleString()}<span className="text-xs font-normal text-muted-foreground ml-1">{unit}</span>
            </p>
          </div>
        </div>
        {target ? (
          <div>
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>{pct}%</span>
              <span>Goal: {target.toLocaleString()} {unit}</span>
            </div>
            <Progress value={pct} className="h-1.5" />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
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
  const waterMl = todayActivity?.waterMl || 0;
  const steps = todayActivity?.steps || 0;
  const sleepHours = todayActivity?.sleepHours || 0;
  const currentWeight = latestMeasurement?.weightKg ? parseFloat(latestMeasurement.weightKg) : null;
  const targetWeight = goal?.targetWeight ? parseFloat(goal.targetWeight) : null;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-dashboard-greeting">
            Hey, {user?.fullName?.split(" ")[0] || "there"}
          </h1>
          <p className="text-sm text-muted-foreground">{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/workouts/log">
            <Button size="sm" className="gap-1.5" data-testid="button-log-workout">
              <Plus className="h-4 w-4" />Log Workout
            </Button>
          </Link>
          <Link href="/nutrition/log">
            <Button size="sm" variant="outline" className="gap-1.5" data-testid="button-log-meal">
              <Plus className="h-4 w-4" />Log Meal
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={Flame} label="Calories" value={caloriesConsumed} target={calorieTarget} unit="kcal" color="bg-orange-500/10 text-orange-600 dark:text-orange-400" />
        <StatCard icon={Target} label="Protein" value={proteinConsumed} target={proteinTarget} unit="g" color="bg-blue-500/10 text-blue-600 dark:text-blue-400" />
        <StatCard icon={Droplets} label="Water" value={waterMl} target={2500} unit="ml" color="bg-cyan-500/10 text-cyan-600 dark:text-cyan-400" />
        <StatCard icon={Footprints} label="Steps" value={steps} target={10000} unit="" color="bg-green-500/10 text-green-600 dark:text-green-400" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-base">Today's Macros</CardTitle>
            <Link href="/nutrition">
              <Button variant="ghost" size="sm" data-testid="link-view-nutrition">View All</Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: "Protein", value: proteinConsumed, target: proteinTarget, color: "bg-blue-500" },
              { label: "Carbs", value: todayNutrition?.totalCarbs || 0, target: goal?.targetCarbs || 200, color: "bg-amber-500" },
              { label: "Fats", value: todayNutrition?.totalFats || 0, target: goal?.targetFats || 60, color: "bg-rose-500" },
            ].map(macro => (
              <div key={macro.label}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">{macro.label}</span>
                  <span className="font-medium">{macro.value}g / {macro.target}g</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${macro.color}`} style={{ width: `${Math.min(100, (macro.value / macro.target) * 100)}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-base">Quick Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Current Weight</span>
              </div>
              <span className="font-medium text-sm" data-testid="text-current-weight">
                {currentWeight ? `${currentWeight} kg` : "Not set"}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Target Weight</span>
              </div>
              <span className="font-medium text-sm">
                {targetWeight ? `${targetWeight} kg` : "Not set"}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b">
              <div className="flex items-center gap-2">
                <Moon className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Sleep</span>
              </div>
              <span className="font-medium text-sm">{sleepHours ? `${sleepHours}h` : "Not logged"}</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Active Minutes</span>
              </div>
              <span className="font-medium text-sm">{todayActivity?.activeMinutes || 0} min</span>
            </div>
          </CardContent>
        </Card>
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
            <div className="text-center py-8">
              <Dumbbell className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground mb-3">No workouts logged yet</p>
              <Link href="/workouts/log">
                <Button size="sm" variant="outline" data-testid="button-first-workout">Log Your First Workout</Button>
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
                <p className="text-xs text-muted-foreground">Calculate your daily targets with our TDEE calculator</p>
              </div>
            </div>
            <Link href="/profile/goals">
              <Button size="sm" data-testid="button-set-goals">Set Goals</Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
