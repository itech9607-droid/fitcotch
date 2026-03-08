import { useEffect, useState } from "react";
import { useLocation, useRoute } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Loader2, GripVertical, Search } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

interface DayData {
  dayNumber: number;
  dayName: string;
  exercises: ExerciseData[];
}

interface ExerciseData {
  exerciseSource: "exercisedb" | "custom";
  exerciseId: string;
  exerciseName: string;
  sets: number;
  reps: string;
  weightKg: string;
  restSeconds: number;
  notes: string;
}

export default function WorkoutCreatePage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [, editParams] = useRoute("/workouts/plan/:id/edit");
  const { toast } = useToast();
  const params = new URLSearchParams(window.location.search);
  const clientId = params.get("clientId");
  const planId = editParams?.id;
  const [planName, setPlanName] = useState("");
  const [description, setDescription] = useState("");
  const [durationWeeks, setDurationWeeks] = useState(4);
  const [days, setDays] = useState<DayData[]>([
    { dayNumber: 1, dayName: "Day 1", exercises: [] },
  ]);
  const [searchTerm, setSearchTerm] = useState("");
  const [addingToDay, setAddingToDay] = useState<number | null>(null);

  const { data: exerciseLibrary } = useQuery<any[]>({
    queryKey: ["/api/exercises/library"],
  });

  const { data: existingPlan } = useQuery<any>({
    queryKey: ["/api/workouts/plans", planId],
    enabled: Boolean(planId),
  });

  useEffect(() => {
    if (!existingPlan) return;

    setPlanName(existingPlan.planName || "");
    setDescription(existingPlan.description || "");
    setDurationWeeks(existingPlan.durationWeeks || 4);
    setDays(
      (existingPlan.days || []).map((day: any, dayIdx: number) => ({
        dayNumber: day.dayNumber || dayIdx + 1,
        dayName: day.dayName || `Day ${dayIdx + 1}`,
        exercises: (day.exercises || []).map((ex: any) => ({
          exerciseSource: ex.exerciseSource || "exercisedb",
          exerciseId: String(ex.exerciseId || ""),
          exerciseName: ex.exerciseName || "",
          sets: ex.sets || 3,
          reps: ex.reps || "10",
          weightKg: ex.weightKg ? String(ex.weightKg) : "",
          restSeconds: ex.restSeconds || 60,
          notes: ex.notes || "",
        })),
      })),
    );
  }, [existingPlan]);

  const filteredExercises = (exerciseLibrary || [])
    .filter((ex: any) =>
      ex.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ex.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ex.primaryMuscles?.some((m: string) => m.toLowerCase().includes(searchTerm.toLowerCase())),
    )
    .slice(0, 20);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        clientId: clientId ? Number(clientId) : existingPlan?.clientId || null,
        planName,
        description,
        durationWeeks,
        daysPerWeek: days.length,
        creatorId: user!.id,
        days: days.map((day) => ({
          dayNumber: day.dayNumber,
          dayName: day.dayName,
          exercises: day.exercises.map((ex, idx) => ({
            ...ex,
            weightKg: ex.weightKg ? Number(ex.weightKg) : null,
            exerciseOrder: idx + 1,
          })),
        })),
      };

      const res = planId
        ? await apiRequest("PUT", `/api/workouts/plans/${planId}`, payload)
        : await apiRequest("POST", "/api/workouts/plans", payload);
      return res.json();
    },
    onSuccess: async (plan) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/workouts/plans"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/workouts/plans", planId] }),
        queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] }),
      ]);
      toast({ title: planId ? "Workout plan updated!" : "Workout plan created!" });
      setLocation(`/workouts/plan/${plan.id}`);
    },
    onError: (err: any) => {
      toast({
        title: planId ? "Failed to update plan" : "Failed to create plan",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const addDay = () => {
    setDays((prev) => [
      ...prev,
      {
        dayNumber: prev.length + 1,
        dayName: `Day ${prev.length + 1}`,
        exercises: [],
      },
    ]);
  };

  const removeDay = (idx: number) => {
    setDays((prev) => prev.filter((_, i) => i !== idx).map((day, i) => ({ ...day, dayNumber: i + 1 })));
  };

  const addExerciseToDay = (dayIdx: number, exercise: any) => {
    setDays((prev) =>
      prev.map((day, i) => {
        if (i !== dayIdx) return day;
        return {
          ...day,
          exercises: [
            ...day.exercises,
            {
              exerciseSource: exercise.source || "exercisedb",
              exerciseId: String(exercise.id),
              exerciseName: exercise.name,
              sets: 3,
              reps: "10",
              weightKg: "",
              restSeconds: 60,
              notes: "",
            },
          ],
        };
      }),
    );
    setAddingToDay(null);
    setSearchTerm("");
  };

  const removeExercise = (dayIdx: number, exIdx: number) => {
    setDays((prev) =>
      prev.map((day, i) => {
        if (i !== dayIdx) return day;
        return { ...day, exercises: day.exercises.filter((_, j) => j !== exIdx) };
      }),
    );
  };

  const updateExercise = (dayIdx: number, exIdx: number, field: keyof ExerciseData, value: string | number) => {
    setDays((prev) =>
      prev.map((day, i) => {
        if (i !== dayIdx) return day;
        return {
          ...day,
          exercises: day.exercises.map((ex, j) => (j === exIdx ? { ...ex, [field]: value } : ex)),
        };
      }),
    );
  };

  return (
    <div className="space-y-4 pb-20 md:pb-0 max-w-3xl">
      <h1 className="text-2xl font-bold" data-testid="text-create-plan-title">
        {planId ? "Edit Workout Plan" : "Create Workout Plan"}
      </h1>
      {(clientId || existingPlan?.clientId) && (
        <p className="text-sm text-muted-foreground" data-testid="text-create-workout-client-target">
          Assigning this plan to client #{clientId || existingPlan?.clientId}
        </p>
      )}

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Plan Name</Label>
              <Input
                placeholder="e.g., Push Pull Legs"
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                data-testid="input-plan-name"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Duration (weeks)</Label>
              <Input
                type="number"
                min={1}
                max={52}
                value={durationWeeks}
                onChange={(e) => setDurationWeeks(Number(e.target.value))}
                data-testid="input-duration-weeks"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea
              placeholder="Describe your workout plan..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              data-testid="input-plan-description"
            />
          </div>
        </CardContent>
      </Card>

      {days.map((day, dayIdx) => (
        <Card key={dayIdx}>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <Input
                value={day.dayName}
                onChange={(e) =>
                  setDays((prev) => prev.map((d, i) => (i === dayIdx ? { ...d, dayName: e.target.value } : d)))
                }
                className="font-semibold border-none shadow-none px-0 h-auto text-base focus-visible:ring-0"
                data-testid={`input-day-name-${dayIdx}`}
              />
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Dialog
                open={addingToDay === dayIdx}
                onOpenChange={(open) => {
                  setAddingToDay(open ? dayIdx : null);
                  if (!open) setSearchTerm("");
                }}
              >
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline" className="gap-1" data-testid={`button-add-exercise-${dayIdx}`}>
                    <Plus className="h-3.5 w-3.5" />Add
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Add Exercise</DialogTitle>
                  </DialogHeader>
                  <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search exercises..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9"
                      data-testid="input-search-exercise"
                    />
                  </div>
                  <div className="space-y-1 max-h-[50vh] overflow-y-auto">
                    {filteredExercises.map((ex: any) => (
                      <button
                        key={ex.id}
                        onClick={() => addExerciseToDay(dayIdx, ex)}
                        className="w-full text-left p-3 rounded-md hover-elevate flex items-center gap-3"
                        data-testid={`exercise-option-${ex.id}`}
                      >
                        {ex.images?.[0] && (
                          <img src={ex.images[0]} alt="" className="w-10 h-10 rounded-md object-cover" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{ex.name}</p>
                          <p className="text-xs text-muted-foreground">{ex.category} · {ex.primaryMuscles?.join(", ")}</p>
                        </div>
                      </button>
                    ))}
                    {filteredExercises.length === 0 && (
                      <p className="text-center text-sm text-muted-foreground py-6">No exercises found</p>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
              {days.length > 1 && (
                <Button size="icon" variant="ghost" onClick={() => removeDay(dayIdx)} data-testid={`button-remove-day-${dayIdx}`}>
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {day.exercises.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No exercises added yet</p>
            ) : (
              day.exercises.map((ex, exIdx) => (
                <div key={exIdx} className="flex items-start gap-2 p-3 rounded-md bg-muted/30 border">
                  <GripVertical className="h-4 w-4 mt-2.5 text-muted-foreground shrink-0" />
                  <div className="flex-1 space-y-2 min-w-0">
                    <p className="text-sm font-medium truncate">{ex.exerciseName}</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      <div>
                        <Label className="text-xs">Sets</Label>
                        <Input
                          type="number"
                          min={1}
                          value={ex.sets}
                          onChange={(e) => updateExercise(dayIdx, exIdx, "sets", Number(e.target.value))}
                          className="h-8 text-sm"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Reps</Label>
                        <Input
                          value={ex.reps}
                          onChange={(e) => updateExercise(dayIdx, exIdx, "reps", e.target.value)}
                          className="h-8 text-sm"
                          placeholder="e.g., 8-12"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Weight (kg)</Label>
                        <Input
                          value={ex.weightKg}
                          onChange={(e) => updateExercise(dayIdx, exIdx, "weightKg", e.target.value)}
                          className="h-8 text-sm"
                          placeholder="optional"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Rest (s)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={ex.restSeconds}
                          onChange={(e) => updateExercise(dayIdx, exIdx, "restSeconds", Number(e.target.value))}
                          className="h-8 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => removeExercise(dayIdx, exIdx)}>
                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ))}

      <div className="flex items-center gap-3 flex-wrap">
        <Button variant="outline" onClick={addDay} className="gap-1.5" data-testid="button-add-day">
          <Plus className="h-4 w-4" />Add Day
        </Button>
        <Button
          onClick={() => saveMutation.mutate()}
          disabled={!planName || saveMutation.isPending}
          className="gap-1.5"
          data-testid="button-save-plan"
        >
          {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {planId ? "Save Changes" : "Save Plan"}
        </Button>
      </div>
    </div>
  );
}
