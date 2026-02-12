import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, LineChart, Line } from "recharts";
import { TrendingUp, TrendingDown, Minus, Dumbbell, Flame, Target, Activity, BarChart3, Zap } from "lucide-react";
import { Link } from "wouter";

function TrendIndicator({ value, suffix = "", invert = false }: { value: number | null; suffix?: string; invert?: boolean }) {
  if (!value || value === 0) return <div className="flex items-center gap-1 text-muted-foreground text-sm"><Minus className="h-3.5 w-3.5" /><span>No change</span></div>;
  const isPositive = invert ? value < 0 : value > 0;
  return (
    <div className={`flex items-center gap-1 text-sm ${isPositive ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
      {value > 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
      <span>{value > 0 ? "+" : ""}{value.toFixed(1)}{suffix}</span>
    </div>
  );
}

function EmptyState({ title, description, linkTo, linkLabel }: { title: string; description: string; linkTo: string; linkLabel: string }) {
  return (
    <Card>
      <CardContent className="py-10 text-center">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
          <BarChart3 className="h-5 w-5 text-primary" />
        </div>
        <p className="text-sm font-medium mb-1">{title}</p>
        <p className="text-xs text-muted-foreground mb-4 max-w-xs mx-auto">{description}</p>
        <Link href={linkTo}>
          <Button size="sm" className="gap-1.5" data-testid="button-report-cta">
            <Zap className="h-3.5 w-3.5" /> {linkLabel}
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

export default function ReportsPage() {
  const { data: weeklyReport, isLoading: weeklyLoading } = useQuery<any>({
    queryKey: ["/api/reports/weekly"],
  });

  const { data: monthlyReport, isLoading: monthlyLoading } = useQuery<any>({
    queryKey: ["/api/reports/monthly"],
  });

  const { data: progressData, isLoading: progressLoading } = useQuery<any>({
    queryKey: ["/api/reports/progress"],
  });

  const hasWeeklyData = weeklyReport && (weeklyReport.workoutsCompleted > 0 || weeklyReport.avgCalories > 0);
  const hasMonthlyData = monthlyReport && (monthlyReport.totalWorkouts > 0 || monthlyReport.avgCalories > 0);

  return (
    <div className="space-y-4 pb-20 md:pb-0">
      <h1 className="text-2xl font-bold" data-testid="text-reports-title">Reports</h1>

      <Tabs defaultValue="weekly">
        <TabsList className="w-full grid grid-cols-3">
          <TabsTrigger value="weekly" data-testid="tab-weekly">Weekly</TabsTrigger>
          <TabsTrigger value="monthly" data-testid="tab-monthly">Monthly</TabsTrigger>
          <TabsTrigger value="charts" data-testid="tab-charts">Charts</TabsTrigger>
        </TabsList>

        <TabsContent value="weekly" className="space-y-4">
          {weeklyLoading ? (
            <div className="grid grid-cols-2 gap-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
          ) : hasWeeklyData ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Dumbbell className="h-4 w-4 text-primary" />
                      <span className="text-xs text-muted-foreground">Workouts</span>
                    </div>
                    <p className="text-2xl font-bold" data-testid="text-weekly-workouts">{weeklyReport.workoutsCompleted || 0}</p>
                    <p className="text-xs text-muted-foreground">completed this week</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Flame className="h-4 w-4 text-orange-500" />
                      <span className="text-xs text-muted-foreground">Avg Calories</span>
                    </div>
                    <p className="text-2xl font-bold" data-testid="text-weekly-calories">{Math.round(weeklyReport.avgCalories || 0)}</p>
                    <p className="text-xs text-muted-foreground">kcal / day</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Target className="h-4 w-4 text-blue-500" />
                      <span className="text-xs text-muted-foreground">Adherence</span>
                    </div>
                    <p className="text-2xl font-bold" data-testid="text-weekly-adherence">{Math.round(weeklyReport.adherencePercent || 0)}%</p>
                    <p className="text-xs text-muted-foreground">plan adherence</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Activity className="h-4 w-4 text-green-500" />
                      <span className="text-xs text-muted-foreground">Weight Change</span>
                    </div>
                    <TrendIndicator value={weeklyReport.weightChange} suffix=" kg" />
                    <p className="text-xs text-muted-foreground mt-1">this week</p>
                  </CardContent>
                </Card>
              </div>

              {weeklyReport.dailyCalories && weeklyReport.dailyCalories.length > 0 && (
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-base">Daily Calories This Week</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={weeklyReport.dailyCalories}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                        <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="calories" fill="hsl(4, 78%, 56%)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <EmptyState
              title="Your weekly report is ready to go!"
              description="Log a workout or meal to see your weekly summary with trends and comparisons"
              linkTo="/workouts/log"
              linkLabel="Log Your First Workout"
            />
          )}
        </TabsContent>

        <TabsContent value="monthly" className="space-y-4">
          {monthlyLoading ? (
            <Skeleton className="h-64" />
          ) : hasMonthlyData ? (
            <div className="grid grid-cols-2 gap-3">
              <Card><CardContent className="p-4"><div className="flex items-center gap-2 mb-2"><Dumbbell className="h-4 w-4 text-primary" /><span className="text-xs text-muted-foreground">Total Workouts</span></div><p className="text-2xl font-bold">{monthlyReport.totalWorkouts || 0}</p></CardContent></Card>
              <Card><CardContent className="p-4"><div className="flex items-center gap-2 mb-2"><Flame className="h-4 w-4 text-orange-500" /><span className="text-xs text-muted-foreground">Avg Daily Calories</span></div><p className="text-2xl font-bold">{Math.round(monthlyReport.avgCalories || 0)}</p></CardContent></Card>
              <Card><CardContent className="p-4"><div className="flex items-center gap-2 mb-2"><Activity className="h-4 w-4 text-green-500" /><span className="text-xs text-muted-foreground">Weight Change</span></div><TrendIndicator value={monthlyReport.weightChange} suffix=" kg" /></CardContent></Card>
              <Card><CardContent className="p-4"><div className="flex items-center gap-2 mb-2"><Target className="h-4 w-4 text-blue-500" /><span className="text-xs text-muted-foreground">Adherence</span></div><p className="text-2xl font-bold">{Math.round(monthlyReport.adherencePercent || 0)}%</p></CardContent></Card>
            </div>
          ) : (
            <EmptyState
              title="Monthly insights coming soon!"
              description="Keep logging your workouts and meals to see your monthly progress"
              linkTo="/nutrition/log"
              linkLabel="Log a Meal"
            />
          )}
        </TabsContent>

        <TabsContent value="charts" className="space-y-4">
          {progressLoading ? (
            <Skeleton className="h-64" />
          ) : progressData ? (
            <>
              {progressData.weightOverTime && progressData.weightOverTime.length > 1 && (
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-base">Weight Over Time</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <LineChart data={progressData.weightOverTime}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="weight" stroke="hsl(4, 78%, 56%)" strokeWidth={2} dot={{ r: 4, fill: "hsl(4, 78%, 56%)" }} activeDot={{ r: 6 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
              {progressData.caloriesOverTime && progressData.caloriesOverTime.length > 1 && (
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-base">Calories Over Time</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={progressData.caloriesOverTime}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="calories" fill="hsl(43, 90%, 50%)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
              {(!progressData.weightOverTime || progressData.weightOverTime.length < 2) && (!progressData.caloriesOverTime || progressData.caloriesOverTime.length < 2) && (
                <EmptyState
                  title="Charts will appear here!"
                  description="Log your weight and meals regularly to see beautiful progress charts"
                  linkTo="/tracking"
                  linkLabel="Start Tracking"
                />
              )}
            </>
          ) : (
            <EmptyState
              title="No progress data yet"
              description="Start logging your workouts and meals to see trends over time"
              linkTo="/workouts/log"
              linkLabel="Log a Workout"
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
