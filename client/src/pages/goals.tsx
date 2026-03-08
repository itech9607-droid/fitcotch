import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Calculator, Target } from "lucide-react";

const ACTIVITY_MULTIPLIERS: Record<string, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

function calculateTDEE(weight: number, height: number, age: number, gender: string, activity: string): number {
  let bmr: number;
  if (gender === "female") {
    bmr = (10 * weight) + (6.25 * height) - (5 * age) - 161;
  } else {
    bmr = (10 * weight) + (6.25 * height) - (5 * age) + 5;
  }
  return Math.round(bmr * (ACTIVITY_MULTIPLIERS[activity] || 1.55));
}

function calculateMacros(tdee: number, weight: number, goalType: string) {
  let calories = tdee;
  let proteinPerKg = 1.6;

  if (goalType === "weight_loss") {
    calories = tdee - 500;
    proteinPerKg = 1.6;
  } else if (goalType === "muscle_gain") {
    calories = tdee + 400;
    proteinPerKg = 2.0;
  }

  const protein = Math.round(weight * proteinPerKg);
  const fatCalories = calories * 0.275;
  const fats = Math.round(fatCalories / 9);
  const proteinCalories = protein * 4;
  const carbCalories = calories - proteinCalories - fatCalories;
  const carbs = Math.round(carbCalories / 4);

  return { calories: Math.round(calories), protein, carbs, fats };
}

export default function GoalsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const { data: existingGoals } = useQuery<any[]>({
    queryKey: ["/api/goals"],
  });

  const existing = existingGoals?.[0];

  const [form, setForm] = useState({
    goalType: "maintenance" as string,
    currentWeight: "",
    targetWeight: "",
    activityLevel: "moderate" as string,
  });

  const [calculated, setCalculated] = useState<{ calories: number; protein: number; carbs: number; fats: number } | null>(null);

  useEffect(() => {
    if (existing) {
      setForm({
        goalType: existing.goalType || "maintenance",
        currentWeight: existing.currentWeight || "",
        targetWeight: existing.targetWeight || "",
        activityLevel: existing.activityLevel || "moderate",
      });
    }
  }, [existing]);

  const handleCalculate = () => {
    const weight = parseFloat(form.currentWeight);
    const height = parseFloat(user?.heightCm || "170");
    const age = user?.age || 25;
    const gender = user?.gender || "male";

    if (!weight || !height || !age) {
      toast({ title: "Please fill in weight and update your height/age in profile", variant: "destructive" });
      return;
    }

    const tdee = calculateTDEE(weight, height, age, gender, form.activityLevel);
    const macros = calculateMacros(tdee, weight, form.goalType);
    setCalculated(macros);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/goals", {
        userId: user!.id,
        goalType: form.goalType,
        currentWeight: form.currentWeight || null,
        targetWeight: form.targetWeight || null,
        activityLevel: form.activityLevel,
        targetCalories: calculated?.calories,
        targetProtein: calculated?.protein,
        targetCarbs: calculated?.carbs,
        targetFats: calculated?.fats,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      toast({ title: "Goals saved!" });
      setLocation("/dashboard");
    },
    onError: () => {
      toast({ title: "Failed to save goals", variant: "destructive" });
    },
  });

  return (
    <div className="space-y-4 pb-20 md:pb-0 max-w-lg">
      <h1 className="text-2xl font-bold" data-testid="text-goals-title">Fitness Goals</h1>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Target className="h-4 w-4 text-primary" />Set Your Goals</CardTitle>
          <CardDescription className="text-xs">We'll calculate your daily targets using the Mifflin-St Jeor equation</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Goal Type</Label>
            <Select value={form.goalType} onValueChange={v => setForm(f => ({ ...f, goalType: v }))}>
              <SelectTrigger data-testid="select-goal-type"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="weight_loss">Weight Loss</SelectItem>
                <SelectItem value="muscle_gain">Muscle Gain</SelectItem>
                <SelectItem value="maintenance">Maintenance</SelectItem>
                <SelectItem value="endurance">Endurance</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Current Weight (kg)</Label>
              <Input type="number" step={0.1} value={form.currentWeight} onChange={e => setForm(f => ({ ...f, currentWeight: e.target.value }))} data-testid="input-current-weight" />
            </div>
            <div className="space-y-1.5">
              <Label>Target Weight (kg)</Label>
              <Input type="number" step={0.1} value={form.targetWeight} onChange={e => setForm(f => ({ ...f, targetWeight: e.target.value }))} data-testid="input-target-weight" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Activity Level</Label>
            <Select value={form.activityLevel} onValueChange={v => setForm(f => ({ ...f, activityLevel: v }))}>
              <SelectTrigger data-testid="select-activity-level"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="sedentary">Sedentary (little/no exercise)</SelectItem>
                <SelectItem value="light">Lightly Active (1-3 days/week)</SelectItem>
                <SelectItem value="moderate">Moderately Active (3-5 days/week)</SelectItem>
                <SelectItem value="active">Very Active (6-7 days/week)</SelectItem>
                <SelectItem value="very_active">Extra Active (2x/day)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button variant="outline" className="w-full gap-2" onClick={handleCalculate} data-testid="button-calculate-tdee">
            <Calculator className="h-4 w-4" />Calculate Targets
          </Button>

          {calculated && (
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="p-4">
                <p className="text-sm font-medium mb-3">Recommended Daily Targets</p>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div>
                    <p className="text-2xl font-bold text-primary" data-testid="text-calc-calories">{calculated.calories}</p>
                    <p className="text-xs text-muted-foreground">Calories (kcal)</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold" data-testid="text-calc-protein">{calculated.protein}g</p>
                    <p className="text-xs text-muted-foreground">Protein</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold" data-testid="text-calc-carbs">{calculated.carbs}g</p>
                    <p className="text-xs text-muted-foreground">Carbs</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold" data-testid="text-calc-fats">{calculated.fats}g</p>
                    <p className="text-xs text-muted-foreground">Fats</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending || !calculated}
            className="w-full"
            data-testid="button-save-goals"
          >
            {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Goals"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
