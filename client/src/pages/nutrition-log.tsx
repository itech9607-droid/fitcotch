import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Clock, Utensils } from "lucide-react";
import { format } from "date-fns";

const QUICK_FOODS = [
  { name: "Grilled Chicken Breast", portion: "150g", calories: 248, protein: 46, carbs: 0, fats: 5 },
  { name: "Brown Rice", portion: "1 cup (195g)", calories: 216, protein: 5, carbs: 45, fats: 2 },
  { name: "Greek Yogurt", portion: "200g", calories: 130, protein: 20, carbs: 8, fats: 3 },
  { name: "Banana", portion: "1 medium", calories: 105, protein: 1, carbs: 27, fats: 0 },
  { name: "Eggs (2)", portion: "2 large", calories: 143, protein: 13, carbs: 1, fats: 10 },
  { name: "Oatmeal", portion: "1 cup cooked", calories: 154, protein: 5, carbs: 27, fats: 3 },
  { name: "Salmon Fillet", portion: "150g", calories: 280, protein: 35, carbs: 0, fats: 15 },
  { name: "Mixed Salad", portion: "1 bowl", calories: 50, protein: 3, carbs: 8, fats: 1 },
  { name: "Whey Protein Shake", portion: "1 scoop", calories: 120, protein: 24, carbs: 3, fats: 1 },
  { name: "Peanut Butter Toast", portion: "1 slice + 2 tbsp", calories: 290, protein: 10, carbs: 20, fats: 18 },
  { name: "Avocado", portion: "1/2 medium", calories: 120, protein: 1, carbs: 6, fats: 11 },
  { name: "Tuna Can", portion: "1 can (140g)", calories: 180, protein: 40, carbs: 0, fats: 2 },
];

export default function NutritionLogPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const today = format(new Date(), "yyyy-MM-dd");

  const [form, setForm] = useState({
    logDate: today,
    mealType: "lunch" as "breakfast" | "lunch" | "dinner" | "snack",
    foodName: "",
    portionSize: "",
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
  });

  const { data: recentLogs } = useQuery<any[]>({
    queryKey: ["/api/nutrition/logs", today],
  });

  const { data: goals } = useQuery<any[]>({
    queryKey: ["/api/goals"],
  });

  const { data: todaySummary } = useQuery<any>({
    queryKey: ["/api/nutrition/logs/summary", today],
  });

  const goal = goals?.[0];
  const calorieTarget = goal?.targetCalories || 2000;
  const currentCalories = todaySummary?.totalCalories || 0;

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/nutrition/logs", { ...form, userId: user!.id });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/nutrition/logs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/nutrition/logs/summary"] });
      const remaining = Math.max(0, calorieTarget - currentCalories - form.calories);
      toast({
        title: "Meal logged!",
        description: remaining > 0 ? `${remaining} kcal remaining for today` : "You've reached your calorie goal!",
      });
      setLocation("/nutrition");
    },
    onError: () => {
      toast({ title: "Failed to log meal", variant: "destructive" });
    },
  });

  const applyQuickFood = (food: typeof QUICK_FOODS[0]) => {
    setForm(f => ({
      ...f,
      foodName: food.name,
      portionSize: food.portion,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fats: food.fats,
    }));
  };

  const applyRecentMeal = (log: any) => {
    setForm(f => ({
      ...f,
      foodName: log.foodName || "",
      portionSize: log.portionSize || "",
      calories: log.calories || 0,
      protein: log.protein || 0,
      carbs: log.carbs || 0,
      fats: log.fats || 0,
      mealType: log.mealType || "lunch",
    }));
  };

  return (
    <div className="space-y-4 pb-20 md:pb-0 max-w-lg">
      <h1 className="text-2xl font-bold" data-testid="text-log-meal-title">Log Meal</h1>

      {recentLogs && recentLogs.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" /> Recent Meals — tap to re-log
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            {recentLogs.slice(0, 6).map((log: any) => (
              <Button
                key={log.id}
                variant="outline"
                size="sm"
                onClick={() => applyRecentMeal(log)}
                data-testid={`button-recent-meal-${log.id}`}
              >
                {log.foodName}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-1.5">
            <Utensils className="h-3.5 w-3.5" /> Quick Add — common foods
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-1.5">
          {QUICK_FOODS.slice(0, 8).map(food => (
            <Button
              key={food.name}
              variant="secondary"
              size="sm"
              onClick={() => applyQuickFood(food)}
              data-testid={`button-quick-food-${food.name.toLowerCase().replace(/\s+/g, "-")}`}
            >
              {food.name}
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={form.logDate} onChange={e => setForm(f => ({ ...f, logDate: e.target.value }))} data-testid="input-meal-date" />
            </div>
            <div className="space-y-1.5">
              <Label>Meal Type</Label>
              <Select value={form.mealType} onValueChange={(v: any) => setForm(f => ({ ...f, mealType: v }))}>
                <SelectTrigger data-testid="select-meal-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="breakfast">Breakfast</SelectItem>
                  <SelectItem value="lunch">Lunch</SelectItem>
                  <SelectItem value="dinner">Dinner</SelectItem>
                  <SelectItem value="snack">Snack</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Food Name</Label>
            <Input placeholder="e.g., Grilled chicken breast" value={form.foodName} onChange={e => setForm(f => ({ ...f, foodName: e.target.value }))} data-testid="input-food-name" />
          </div>

          <div className="space-y-1.5">
            <Label>Portion Size</Label>
            <Input placeholder="e.g., 200g, 1 cup" value={form.portionSize} onChange={e => setForm(f => ({ ...f, portionSize: e.target.value }))} data-testid="input-portion-size" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Calories (kcal)</Label>
              <Input type="number" min={0} value={form.calories} onChange={e => setForm(f => ({ ...f, calories: Number(e.target.value) }))} data-testid="input-calories" />
            </div>
            <div className="space-y-1.5">
              <Label>Protein (g)</Label>
              <Input type="number" min={0} value={form.protein} onChange={e => setForm(f => ({ ...f, protein: Number(e.target.value) }))} data-testid="input-protein" />
            </div>
            <div className="space-y-1.5">
              <Label>Carbs (g)</Label>
              <Input type="number" min={0} value={form.carbs} onChange={e => setForm(f => ({ ...f, carbs: Number(e.target.value) }))} data-testid="input-carbs" />
            </div>
            <div className="space-y-1.5">
              <Label>Fats (g)</Label>
              <Input type="number" min={0} value={form.fats} onChange={e => setForm(f => ({ ...f, fats: Number(e.target.value) }))} data-testid="input-fats" />
            </div>
          </div>

          {form.calories > 0 && (
            <div className="bg-muted/50 rounded-md p-3 text-center">
              <p className="text-xs text-muted-foreground">
                After this meal: <span className="font-medium text-foreground">{currentCalories + form.calories}</span> / {calorieTarget} kcal
                {calorieTarget - currentCalories - form.calories > 0 && (
                  <span> &middot; {calorieTarget - currentCalories - form.calories} remaining</span>
                )}
              </p>
            </div>
          )}

          <Button
            onClick={() => mutation.mutate()}
            disabled={!form.foodName || mutation.isPending}
            className="w-full"
            data-testid="button-save-meal"
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Meal"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
