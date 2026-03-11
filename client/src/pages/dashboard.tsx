import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import {
  Activity,
  ArrowRight,
  ChevronRight,
  Droplets,
  Dumbbell,
  Footprints,
  Moon,
  Plus,
  Scale,
  Target,
  TrendingUp,
  UserPlus,
  Users,
  Utensils,
  Zap,
} from "lucide-react";
import { format } from "date-fns";

type DashboardUser = {
  fullName: string | null;
  userType: "trainer" | "client";
} | null;

interface TrainerDashboardData {
  role: "trainer";
  activeClientCount: number;
  clientLimit: number;
  assignedWorkoutPlanCount: number;
  assignedNutritionPlanCount: number;
  customExerciseCount: number;
  recentActivity: Array<{
    id: string;
    type: "workout" | "nutrition" | "measurement";
    clientId: number;
    clientName: string;
    title: string;
    occurredAt: string;
  }>;
  clientSummaries: Array<{
    clientId: number;
    name: string;
    email: string;
    currentWeight: number | null;
    weeklyWorkouts: number;
    avgCalories: number;
    goal: string;
  }>;
  personalStats: {
    workoutsThisWeek: number;
    caloriesToday: number;
    proteinToday: number;
    carbsToday: number;
    fatsToday: number;
    recentWorkouts: Array<{
      id: number;
      completedAt: string;
      durationMinutes: number | null;
      notes: string | null;
    }>;
  };
}

function CircleProgress({ value, max, size = 80, strokeWidth = 6, color, children }: {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  children?: React.ReactNode;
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

function TrainerDashboard({ user }: { user: DashboardUser }) {
  const { data, isLoading } = useQuery<TrainerDashboardData>({
    queryKey: ["/api/dashboard"],
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-20 w-full" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      </div>
    );
  }

  const firstName = user?.fullName?.split(" ")[0] || "Coach";
  const stats = [
    {
      label: "Active Clients",
      value: `${data?.activeClientCount || 0}/${data?.clientLimit || 10}`,
      hint: "Linked right now",
      icon: Users,
      testId: "text-trainer-client-count",
      color: "bg-primary/10 text-primary",
    },
    {
      label: "Workout Plans",
      value: String(data?.assignedWorkoutPlanCount || 0),
      hint: "Assigned to clients",
      icon: Dumbbell,
      testId: "text-trainer-workout-plan-count",
      color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    {
      label: "Nutrition Plans",
      value: String(data?.assignedNutritionPlanCount || 0),
      hint: "Active client plans",
      icon: Utensils,
      testId: "text-trainer-nutrition-plan-count",
      color: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
    },
    {
      label: "Custom Exercises",
      value: String(data?.customExerciseCount || 0),
      hint: "Ready for builders",
      icon: Target,
      testId: "text-trainer-custom-exercise-count",
      color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
  ];

  return (
    <div className="space-y-5 pb-20 md:pb-0">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-dashboard-greeting">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-sm text-muted-foreground">{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Link href="/trainer/clients">
            <Button size="sm" className="gap-1.5" data-testid="button-dashboard-add-client">
              <UserPlus className="h-4 w-4" />Add Client
            </Button>
          </Link>
          <Link href="/trainer/exercises">
            <Button size="sm" variant="outline" className="gap-1.5" data-testid="button-dashboard-manage-exercises">
              <Plus className="h-4 w-4" />Exercises
            </Button>
          </Link>
        </div>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-5 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="text-sm text-muted-foreground">Coach Overview</p>
            <p className="text-xl font-semibold mt-1">
              {data?.activeClientCount || 0} active clients under your supervision
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Dashboard counts update after client linking, plan creation, and custom exercise changes.
            </p>
          </div>
          <Badge variant="secondary" className="text-sm px-3 py-1" data-testid="badge-trainer-client-capacity">
            {data?.activeClientCount || 0}/{data?.clientLimit || 10} capacity used
          </Badge>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className={`rounded-md p-1.5 ${stat.color}`}>
                  <stat.icon className="h-3.5 w-3.5" />
                </div>
                <span className="text-xs text-muted-foreground">{stat.label}</span>
              </div>
              <p className="text-xl font-bold" data-testid={stat.testId}>{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{stat.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Your Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: "Today's Calories", value: data?.personalStats?.caloriesToday || 0, suffix: "kcal", icon: Utensils },
              { label: "Protein", value: data?.personalStats?.proteinToday || 0, suffix: "g", icon: Target },
              { label: "Carbs", value: data?.personalStats?.carbsToday || 0, suffix: "g", icon: TrendingUp },
              { label: "Workouts", value: data?.personalStats?.workoutsThisWeek || 0, suffix: "this week", icon: Dumbbell },
            ].map((stat) => (
              <div key={stat.label} className="rounded-lg border bg-muted/20 p-3">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <stat.icon className="h-4 w-4" />
                  <span className="text-xs">{stat.label}</span>
                </div>
                <p className="text-lg font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.suffix}</p>
              </div>
            ))}
          </div>

          {data?.personalStats?.recentWorkouts?.length ? (
            <div className="space-y-2">
              {data.personalStats.recentWorkouts.map((workout) => (
                <div key={workout.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-0">
                  <div>
                    <p className="text-sm font-medium">{workout.notes || "Workout"}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(workout.completedAt), "MMM d, h:mm a")}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{workout.durationMinutes || 0} min</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No personal workouts logged yet.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
          <CardTitle className="text-base">Client Snapshot</CardTitle>
          <Link href="/trainer/clients">
            <Button variant="ghost" size="sm" data-testid="button-dashboard-view-clients">View Clients</Button>
          </Link>
        </CardHeader>
        <CardContent>
          {data?.clientSummaries && data.clientSummaries.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {data.clientSummaries.map((client) => (
                <Link key={client.clientId} href={`/trainer/clients/${client.clientId}/overview`}>
                  <Card className="hover-elevate cursor-pointer">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{client.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{client.email}</p>
                        </div>
                        <Badge variant="secondary" className="capitalize shrink-0">{client.goal}</Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-3 text-sm">
                        <div>
                          <p className="text-xs text-muted-foreground">Weight</p>
                          <p className="font-semibold">{client.currentWeight ? `${client.currentWeight} kg` : "N/A"}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Workouts</p>
                          <p className="font-semibold">{client.weeklyWorkouts}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Avg cals</p>
                          <p className="font-semibold">{client.avgCalories}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Users className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm font-medium mb-1">No linked clients yet</p>
              <p className="text-xs text-muted-foreground mb-4">Add a client to start seeing live workout, nutrition, and weight summaries.</p>
              <Link href="/trainer/clients">
                <Button size="sm" className="gap-1.5">
                  <UserPlus className="h-3.5 w-3.5" /> Link Your First Client
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Recent Client Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {data?.recentActivity && data.recentActivity.length > 0 ? (
            <div className="space-y-2">
              {data.recentActivity.map((activity) => {
                const Icon = activity.type === "workout"
                  ? Dumbbell
                  : activity.type === "nutrition"
                    ? Utensils
                    : Scale;
                return (
                  <div key={activity.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="rounded-md bg-primary/10 p-2 shrink-0">
                        <Icon className="h-4 w-4 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{activity.clientName}</p>
                        <p className="text-xs text-muted-foreground truncate">{activity.title}</p>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {format(new Date(activity.occurredAt), "MMM d, h:mm a")}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <Activity className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm font-medium mb-1">No recent client activity</p>
              <p className="text-xs text-muted-foreground">Once linked clients log workouts, meals, or measurements, they will appear here.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ClientDashboard({ user }: { user: DashboardUser }) {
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

  const { data: plans } = useQuery<any[]>({
    queryKey: ["/api/nutrition/plans"],
  });

  const { data: recentWorkouts } = useQuery<any>({
    queryKey: ["/api/workouts/logs"],
  });

  const isLoading = goalsLoading || nutritionLoading || activityLoading;

  const goal = goals && goals.length > 0 ? goals[0] : null;
  const activePlan = plans?.find((plan) => plan.isActive) || plans?.[0];

  const calorieTarget = activePlan?.dailyCalories || goal?.targetCalories || 2000;
  const proteinTarget = activePlan?.dailyProtein || goal?.targetProtein || 150;
  const carbsTarget = activePlan?.dailyCarbs || goal?.targetCarbs || 200;
  const fatsTarget = activePlan?.dailyFats || goal?.targetFats || 60;

  const caloriesConsumed = todayNutrition?.totalCalories || 0;
  const proteinConsumed = todayNutrition?.totalProtein || 0;
  const carbsConsumed = todayNutrition?.totalCarbs || 0;
  const fatsConsumed = todayNutrition?.totalFats || 0;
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
                ].map((macro) => (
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
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">Weight Progress</span>
              </div>
              <Link href="/tracking?tab=measurements">
                <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
                  Update <ChevronRight className="h-3 w-3" />
                </Button>
              </Link>
            </div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-semibold" data-testid="text-current-weight">{currentWeight} kg</span>
              <span className="text-muted-foreground">Goal: {targetWeight} kg</span>
            </div>
            <div className="relative h-3 bg-muted rounded-full overflow-hidden">
              {(() => {
                const startWeight = goal?.currentWeight ? parseFloat(goal.currentWeight) : null;
                if (!startWeight) {
                  return <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: "50%" }} />;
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
        ].map((stat) => {
          const rawPct = stat.target ? (stat.value / stat.target) * 100 : 0;
          const pct = Math.min(100, Math.round(rawPct));
          const pctDisplay = pct === 0 && rawPct > 0 ? "< 1" : pct;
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
                  <p className="text-[10px] text-muted-foreground mt-1">{pctDisplay}% of {stat.target.toLocaleString()} {stat.unit}</p>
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

export default function DashboardPage() {
  const { user } = useAuth();

  if (user?.userType === "trainer") {
    return <TrainerDashboard user={user} />;
  }

  return <ClientDashboard user={user} />;
}
