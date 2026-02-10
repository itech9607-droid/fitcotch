import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Trash2, Check } from "lucide-react";

interface SetData {
  exerciseName: string;
  setNumber: number;
  repsCompleted: number;
  weightKg: number;
  completed: boolean;
}

export default function WorkoutLogPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [notes, setNotes] = useState("");
  const [exerciseSets, setExerciseSets] = useState<{ name: string; sets: SetData[] }[]>([]);
  const [newExerciseName, setNewExerciseName] = useState("");

  const addExercise = () => {
    if (!newExerciseName.trim()) return;
    setExerciseSets(prev => [...prev, {
      name: newExerciseName.trim(),
      sets: [{ exerciseName: newExerciseName.trim(), setNumber: 1, repsCompleted: 10, weightKg: 0, completed: false }],
    }]);
    setNewExerciseName("");
  };

  const addSet = (exIdx: number) => {
    setExerciseSets(prev => prev.map((ex, i) => {
      if (i !== exIdx) return ex;
      return {
        ...ex,
        sets: [...ex.sets, {
          exerciseName: ex.name,
          setNumber: ex.sets.length + 1,
          repsCompleted: ex.sets[ex.sets.length - 1]?.repsCompleted || 10,
          weightKg: ex.sets[ex.sets.length - 1]?.weightKg || 0,
          completed: false,
        }],
      };
    }));
  };

  const updateSet = (exIdx: number, setIdx: number, field: keyof SetData, value: any) => {
    setExerciseSets(prev => prev.map((ex, i) => {
      if (i !== exIdx) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s, j) => j === setIdx ? { ...s, [field]: value } : s),
      };
    }));
  };

  const removeExercise = (exIdx: number) => {
    setExerciseSets(prev => prev.filter((_, i) => i !== exIdx));
  };

  const logMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/workouts/logs", {
        userId: user!.id,
        durationMinutes,
        notes,
        exerciseLogs: exerciseSets.flatMap(ex => ex.sets),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workouts/logs"] });
      toast({ title: "Workout logged!" });
      setLocation("/workouts/history");
    },
    onError: (err: any) => {
      toast({ title: "Failed to log workout", variant: "destructive" });
    },
  });

  return (
    <div className="space-y-4 pb-20 md:pb-0 max-w-2xl">
      <h1 className="text-2xl font-bold" data-testid="text-log-workout-title">Log Workout</h1>

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Duration (min)</Label>
              <Input type="number" min={1} value={durationMinutes} onChange={e => setDurationMinutes(Number(e.target.value))} data-testid="input-duration" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea placeholder="How was your workout?" value={notes} onChange={e => setNotes(e.target.value)} data-testid="input-workout-notes" />
          </div>
        </CardContent>
      </Card>

      {exerciseSets.map((exercise, exIdx) => (
        <Card key={exIdx}>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-base">{exercise.name}</CardTitle>
            <Button size="icon" variant="ghost" onClick={() => removeExercise(exIdx)}>
              <Trash2 className="h-4 w-4 text-muted-foreground" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid grid-cols-12 gap-2 text-xs text-muted-foreground font-medium px-1">
              <span className="col-span-2">Set</span>
              <span className="col-span-3">Weight (kg)</span>
              <span className="col-span-3">Reps</span>
              <span className="col-span-4">Done</span>
            </div>
            {exercise.sets.map((set, setIdx) => (
              <div key={setIdx} className="grid grid-cols-12 gap-2 items-center">
                <span className="col-span-2 text-sm text-center font-medium">{set.setNumber}</span>
                <Input
                  type="number" min={0} step={0.5}
                  value={set.weightKg}
                  onChange={e => updateSet(exIdx, setIdx, "weightKg", Number(e.target.value))}
                  className="col-span-3 h-9"
                  data-testid={`input-weight-${exIdx}-${setIdx}`}
                />
                <Input
                  type="number" min={0}
                  value={set.repsCompleted}
                  onChange={e => updateSet(exIdx, setIdx, "repsCompleted", Number(e.target.value))}
                  className="col-span-3 h-9"
                  data-testid={`input-reps-${exIdx}-${setIdx}`}
                />
                <div className="col-span-4 flex items-center gap-1">
                  <Button
                    size="icon"
                    variant={set.completed ? "default" : "outline"}
                    onClick={() => updateSet(exIdx, setIdx, "completed", !set.completed)}
                    data-testid={`button-complete-${exIdx}-${setIdx}`}
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            <Button variant="ghost" size="sm" onClick={() => addSet(exIdx)} className="gap-1 w-full" data-testid={`button-add-set-${exIdx}`}>
              <Plus className="h-3.5 w-3.5" />Add Set
            </Button>
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2">
            <Input
              placeholder="Exercise name..."
              value={newExerciseName}
              onChange={e => setNewExerciseName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addExercise()}
              data-testid="input-new-exercise"
            />
            <Button onClick={addExercise} disabled={!newExerciseName.trim()} data-testid="button-add-exercise">
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <Button
        onClick={() => logMutation.mutate()}
        disabled={logMutation.isPending || exerciseSets.length === 0}
        className="w-full gap-1.5"
        data-testid="button-save-workout-log"
      >
        {logMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Save Workout
      </Button>
    </div>
  );
}
