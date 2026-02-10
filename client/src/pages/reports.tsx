import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, LineChart, Line, Legend } from "recharts";
import { TrendingUp, TrendingDown, Minus, Dumbbell, Flame, Target, Activity } from "lucide-react";

function TrendIndicator({ value, suffix = "" }: { value: number | null; suffix?: string }) {
  if (!value || value === 0) return <div className="flex items-center gap-1 text-muted-foreground text-sm"><Minus className="h-3.5 w-3.5" /><span>No change</span></div>;
  const isPositive = value > 0;
  return (
    <div className={`flex items-center gap-1 text-sm ${isPositive ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
      {isPositive ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
      <span>{isPositive ? "+" : ""}{value.toFixed(1)}{suffix}</span>
    </div>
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
          ) : weeklyReport ? (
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
                        <Bar dataKey="calories" fill="hsl(217, 91%, 35%)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No data for weekly report yet. Start logging to see your progress.</CardContent></Card>
          )}
        </TabsContent>

        <TabsContent value="monthly" className="space-y-4">
          {monthlyLoading ? (
            <Skeleton className="h-64" />
          ) : monthlyReport ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total Workouts</p><p className="text-2xl font-bold">{monthlyReport.totalWorkouts || 0}</p></CardContent></Card>
                <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Avg Daily Calories</p><p className="text-2xl font-bold">{Math.round(monthlyReport.avgCalories || 0)}</p></CardContent></Card>
                <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Weight Change</p><TrendIndicator value={monthlyReport.weightChange} suffix=" kg" /></CardContent></Card>
                <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Adherence</p><p className="text-2xl font-bold">{Math.round(monthlyReport.adherencePercent || 0)}%</p></CardContent></Card>
              </div>
            </>
          ) : (
            <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No data for monthly report yet.</CardContent></Card>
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
                        <Line type="monotone" dataKey="weight" stroke="hsl(217, 91%, 35%)" strokeWidth={2} dot={{ r: 3 }} />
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
                        <Bar dataKey="calories" fill="hsl(43, 74%, 45%)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
              {(!progressData.weightOverTime || progressData.weightOverTime.length < 2) && (!progressData.caloriesOverTime || progressData.caloriesOverTime.length < 2) && (
                <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Not enough data for charts yet. Keep logging to see your trends.</CardContent></Card>
              )}
            </>
          ) : (
            <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No progress data available yet.</CardContent></Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
