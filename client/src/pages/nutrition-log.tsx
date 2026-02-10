import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { format } from "date-fns";

export default function NutritionLogPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [form, setForm] = useState({
    logDate: format(new Date(), "yyyy-MM-dd"),
    mealType: "lunch" as "breakfast" | "lunch" | "dinner" | "snack",
    foodName: "",
    portionSize: "",
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/nutrition/logs", { ...form, userId: user!.id });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/nutrition/logs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/nutrition/logs/summary"] });
      toast({ title: "Meal logged!" });
      setLocation("/nutrition");
    },
    onError: () => {
      toast({ title: "Failed to log meal", variant: "destructive" });
    },
  });

  return (
    <div className="space-y-4 pb-20 md:pb-0 max-w-lg">
      <h1 className="text-2xl font-bold" data-testid="text-log-meal-title">Log Meal</h1>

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
