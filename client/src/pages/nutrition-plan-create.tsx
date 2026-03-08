import { useEffect, useState } from "react";
import { useLocation, useRoute } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Loader2, ArrowLeft, Utensils } from "lucide-react";

interface MealData {
  mealType: "breakfast" | "lunch" | "dinner" | "snack";
  mealName: string;
  description: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

const emptyMeal = (): MealData => ({
  mealType: "breakfast",
  mealName: "",
  description: "",
  calories: 0,
  protein: 0,
  carbs: 0,
  fats: 0,
});

export default function NutritionPlanCreatePage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [, routeParams] = useRoute("/nutrition/plan/:id/edit");
  const planId = routeParams?.id;
  const isEditing = Boolean(planId);
  const params = new URLSearchParams(window.location.search);
  const queryClientId = params.get("clientId");
  const [planName, setPlanName] = useState("");
  const [dailyCalories, setDailyCalories] = useState(2000);
  const [dailyProtein, setDailyProtein] = useState(150);
  const [dailyCarbs, setDailyCarbs] = useState(200);
  const [dailyFats, setDailyFats] = useState(60);
  const [meals, setMeals] = useState<MealData[]>([emptyMeal()]);

  const { data: existingPlan, isLoading: isPlanLoading } = useQuery<any>({
    queryKey: ["/api/nutrition/plans", planId],
    enabled: isEditing,
  });

  const targetClientId = queryClientId ?? (existingPlan?.clientId ? String(existingPlan.clientId) : null);

  useEffect(() => {
    if (!existingPlan) {
      return;
    }

    setPlanName(existingPlan.planName || "");
    setDailyCalories(existingPlan.dailyCalories || 0);
    setDailyProtein(existingPlan.dailyProtein || 0);
    setDailyCarbs(existingPlan.dailyCarbs || 0);
    setDailyFats(existingPlan.dailyFats || 0);
    setMeals(
      existingPlan.meals?.length
        ? existingPlan.meals.map((meal: any) => ({
            mealType: meal.mealType,
            mealName: meal.mealName || "",
            description: meal.description || "",
            calories: meal.calories || 0,
            protein: meal.protein || 0,
            carbs: meal.carbs || 0,
            fats: meal.fats || 0,
          }))
        : [emptyMeal()]
    );
  }, [existingPlan]);

  const createMutation = useMutation({
    mutationFn: async () => {
      const cleanedMeals = meals.filter((meal) =>
        Boolean(
          meal.mealName.trim() ||
          meal.description.trim() ||
          meal.calories ||
          meal.protein ||
          meal.carbs ||
          meal.fats
        )
      );

      const res = await apiRequest(isEditing ? "PUT" : "POST", isEditing ? `/api/nutrition/plans/${planId}` : "/api/nutrition/plans", {
        clientId: Number(targetClientId),
        planName,
        dailyCalories,
        dailyProtein,
        dailyCarbs,
        dailyFats,
        meals: cleanedMeals,
      });
      return res.json();
    },
    onSuccess: (plan) => {
      queryClient.invalidateQueries({ queryKey: ["/api/nutrition/plans"] });
      queryClient.invalidateQueries({ queryKey: ["/api/nutrition/plans", planId] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: isEditing ? "Nutrition plan updated!" : "Nutrition plan created!" });
      setLocation(`/nutrition/plan/${plan.id}`);
    },
    onError: (err: any) => {
      toast({
        title: isEditing ? "Failed to update nutrition plan" : "Failed to create nutrition plan",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const updateMeal = (index: number, field: keyof MealData, value: string | number) => {
    setMeals(prev => prev.map((meal, i) => i === index ? { ...meal, [field]: value } : meal));
  };

  const addMeal = () => setMeals(prev => [...prev, emptyMeal()]);
  const removeMeal = (index: number) => setMeals(prev => prev.filter((_, i) => i !== index));

  if (isEditing && isPlanLoading) {
    return (
      <div className="space-y-4 pb-20 md:pb-0 max-w-xl">
        <div>
          <h1 className="text-2xl font-bold">Loading nutrition plan...</h1>
        </div>
      </div>
    );
  }

  if (!targetClientId) {
    return (
      <div className="space-y-4 pb-20 md:pb-0 max-w-xl">
        <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/trainer/clients")}>
          <ArrowLeft className="h-4 w-4" />Back to Clients
        </Button>
        <Card>
          <CardContent className="py-10 text-center">
            <p className="font-medium">Client selection required</p>
            <p className="text-sm text-muted-foreground mt-1">Open this page from a trainer client overview to create a nutrition plan.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20 md:pb-0 max-w-3xl">
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5"
        onClick={() => setLocation(isEditing ? `/nutrition/plan/${planId}` : `/trainer/clients/${targetClientId}/overview`)}
      >
        <ArrowLeft className="h-4 w-4" />Back to Client
      </Button>

      <div>
        <h1 className="text-2xl font-bold" data-testid="text-create-nutrition-plan-title">
          {isEditing ? "Edit Nutrition Plan" : "Create Nutrition Plan"}
        </h1>
        <p className="text-sm text-muted-foreground" data-testid="text-target-client-id">
          Assigning this plan to client #{targetClientId}
        </p>
      </div>

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="space-y-1.5">
            <Label>Plan Name</Label>
            <Input value={planName} onChange={e => setPlanName(e.target.value)} placeholder="e.g., Lean Cut Plan" data-testid="input-nutrition-plan-name" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label>Daily Calories</Label>
              <Input type="number" min={0} value={dailyCalories} onChange={e => setDailyCalories(Number(e.target.value))} data-testid="input-daily-calories" />
            </div>
            <div className="space-y-1.5">
              <Label>Protein (g)</Label>
              <Input type="number" min={0} value={dailyProtein} onChange={e => setDailyProtein(Number(e.target.value))} data-testid="input-daily-protein" />
            </div>
            <div className="space-y-1.5">
              <Label>Carbs (g)</Label>
              <Input type="number" min={0} value={dailyCarbs} onChange={e => setDailyCarbs(Number(e.target.value))} data-testid="input-daily-carbs" />
            </div>
            <div className="space-y-1.5">
              <Label>Fats (g)</Label>
              <Input type="number" min={0} value={dailyFats} onChange={e => setDailyFats(Number(e.target.value))} data-testid="input-daily-fats" />
            </div>
          </div>
        </CardContent>
      </Card>

      {meals.map((meal, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Utensils className="h-4 w-4 text-primary" />
              Meal Template {index + 1}
            </CardTitle>
            {meals.length > 1 && (
              <Button size="icon" variant="ghost" onClick={() => removeMeal(index)} data-testid={`button-remove-meal-${index}`}>
                <Trash2 className="h-4 w-4 text-muted-foreground" />
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Meal Type</Label>
                <Select value={meal.mealType} onValueChange={(value) => updateMeal(index, "mealType", value as MealData["mealType"])}>
                  <SelectTrigger data-testid={`select-meal-type-${index}`}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="breakfast">Breakfast</SelectItem>
                    <SelectItem value="lunch">Lunch</SelectItem>
                    <SelectItem value="dinner">Dinner</SelectItem>
                    <SelectItem value="snack">Snack</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Meal Name</Label>
                <Input value={meal.mealName} onChange={e => updateMeal(index, "mealName", e.target.value)} placeholder="e.g., High-protein breakfast" data-testid={`input-meal-name-${index}`} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={meal.description} onChange={e => updateMeal(index, "description", e.target.value)} placeholder="Describe the meal or food composition..." data-testid={`input-meal-description-${index}`} />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <Label>Calories</Label>
                <Input type="number" min={0} value={meal.calories} onChange={e => updateMeal(index, "calories", Number(e.target.value))} data-testid={`input-meal-calories-${index}`} />
              </div>
              <div className="space-y-1.5">
                <Label>Protein</Label>
                <Input type="number" min={0} value={meal.protein} onChange={e => updateMeal(index, "protein", Number(e.target.value))} data-testid={`input-meal-protein-${index}`} />
              </div>
              <div className="space-y-1.5">
                <Label>Carbs</Label>
                <Input type="number" min={0} value={meal.carbs} onChange={e => updateMeal(index, "carbs", Number(e.target.value))} data-testid={`input-meal-carbs-${index}`} />
              </div>
              <div className="space-y-1.5">
                <Label>Fats</Label>
                <Input type="number" min={0} value={meal.fats} onChange={e => updateMeal(index, "fats", Number(e.target.value))} data-testid={`input-meal-fats-${index}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      <div className="flex items-center gap-3 flex-wrap">
        <Button variant="outline" onClick={addMeal} className="gap-1.5" data-testid="button-add-meal-template">
          <Plus className="h-4 w-4" />Add Meal
        </Button>
        <Button
          onClick={() => createMutation.mutate()}
          disabled={!planName || !targetClientId || createMutation.isPending}
          className="gap-1.5"
          data-testid="button-save-nutrition-plan"
        >
          {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {isEditing ? "Save Changes" : "Save Nutrition Plan"}
        </Button>
      </div>
    </div>
  );
}
