import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Utensils, Plus, ChevronLeft, ChevronRight } from "lucide-react";
import { format, addDays, subDays } from "date-fns";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

const MEAL_COLORS: Record<string, string> = {
  breakfast: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  lunch: "bg-green-500/10 text-green-600 dark:text-green-400",
  dinner: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  snack: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
};

const PIE_COLORS = ["hsl(217, 91%, 35%)", "hsl(43, 74%, 45%)", "hsl(0, 84%, 45%)"];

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

  const goal = goals?.[0];
  const isLoading = summaryLoading || logsLoading;

  const macroData = [
    { name: "Protein", value: summary?.totalProtein || 0 },
    { name: "Carbs", value: summary?.totalCarbs || 0 },
    { name: "Fats", value: summary?.totalFats || 0 },
  ];

  const totalMacroGrams = macroData.reduce((a, b) => a + b.value, 0);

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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Calorie Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-center">
              <p className="text-3xl font-bold" data-testid="text-total-calories">{summary?.totalCalories || 0}</p>
              <p className="text-sm text-muted-foreground">of {goal?.targetCalories || 2000} kcal target</p>
            </div>
            <Progress value={Math.min(100, ((summary?.totalCalories || 0) / (goal?.targetCalories || 2000)) * 100)} className="h-2" />
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: "Protein", value: summary?.totalProtein || 0, target: goal?.targetProtein || 150, unit: "g" },
                { label: "Carbs", value: summary?.totalCarbs || 0, target: goal?.targetCarbs || 200, unit: "g" },
                { label: "Fats", value: summary?.totalFats || 0, target: goal?.targetFats || 60, unit: "g" },
              ].map(m => (
                <div key={m.label}>
                  <p className="text-xs text-muted-foreground">{m.label}</p>
                  <p className="font-semibold text-sm">{m.value}{m.unit}</p>
                  <p className="text-[10px] text-muted-foreground">/ {m.target}{m.unit}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Macro Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {totalMacroGrams > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={macroData} dataKey="value" cx="50%" cy="50%" outerRadius={65} innerRadius={40} strokeWidth={0}>
                    {macroData.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => `${val}g`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[180px] text-sm text-muted-foreground">
                No data for this day
              </div>
            )}
          </CardContent>
        </Card>
      </div>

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
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate">{log.foodName}</p>
                      <Badge variant="secondary" className="text-[10px]">{log.mealType}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {log.calories || 0} kcal · P: {log.protein || 0}g · C: {log.carbs || 0}g · F: {log.fats || 0}g
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Utensils className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground mb-3">No meals logged for this day</p>
              <Link href="/nutrition/log">
                <Button size="sm" variant="outline" data-testid="button-log-first-meal">Log a Meal</Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
