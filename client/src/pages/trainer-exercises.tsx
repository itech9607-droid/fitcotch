import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Dumbbell, Plus, Loader2, Pencil, Trash2 } from "lucide-react";
import type { CustomExercise } from "@shared/schema";

const emptyForm = {
  name: "",
  description: "",
  category: "strength" as string,
  muscleGroups: "",
  equipment: "",
  imageUrl: "",
  videoUrl: "",
  instructions: "",
};

export default function TrainerExercisesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<CustomExercise | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: exercises, isLoading } = useQuery<CustomExercise[]>({
    queryKey: ["/api/exercises/custom"],
  });

  const openCreateDialog = () => {
    setEditingExercise(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEditDialog = (exercise: CustomExercise) => {
    setEditingExercise(exercise);
    setForm({
      name: exercise.name,
      description: exercise.description || "",
      category: exercise.category,
      muscleGroups: exercise.muscleGroups || "",
      equipment: exercise.equipment || "",
      imageUrl: exercise.imageUrl || "",
      videoUrl: exercise.videoUrl || "",
      instructions: exercise.instructions || "",
    });
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const url = editingExercise ? `/api/exercises/custom/${editingExercise.id}` : "/api/exercises/custom";
      const method = editingExercise ? "PUT" : "POST";
      const res = await apiRequest(method, url, {
        ...form,
        trainerId: user!.id,
        muscleGroups: form.muscleGroups,
        equipment: form.equipment,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/exercises/custom"] });
      queryClient.invalidateQueries({ queryKey: ["/api/exercises/library"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: editingExercise ? "Exercise updated!" : "Exercise created!" });
      setForm(emptyForm);
      setEditingExercise(null);
      setDialogOpen(false);
    },
    onError: () => {
      toast({ title: editingExercise ? "Failed to update exercise" : "Failed to create exercise", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/exercises/custom/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/exercises/custom"] });
      queryClient.invalidateQueries({ queryKey: ["/api/exercises/library"] });
      queryClient.invalidateQueries({ queryKey: ["/api/workouts/plans"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Exercise deleted" });
    },
  });

  return (
    <div className="space-y-4 pb-20 md:pb-0">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-bold" data-testid="text-custom-exercises-title">Custom Exercises</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5" data-testid="button-create-exercise" onClick={openCreateDialog}>
              <Plus className="h-4 w-4" />New Exercise
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[80vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{editingExercise ? "Edit Custom Exercise" : "Create Custom Exercise"}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} data-testid="input-exercise-name" />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger data-testid="select-exercise-category"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="strength">Strength</SelectItem>
                    <SelectItem value="cardio">Cardio</SelectItem>
                    <SelectItem value="flexibility">Flexibility</SelectItem>
                    <SelectItem value="balance">Balance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Muscle Groups (comma-separated)</Label>
                <Input placeholder="chest, triceps, shoulders" value={form.muscleGroups} onChange={e => setForm(f => ({ ...f, muscleGroups: e.target.value }))} data-testid="input-muscle-groups" />
              </div>
              <div className="space-y-1.5">
                <Label>Equipment (comma-separated)</Label>
                <Input placeholder="barbell, bench" value={form.equipment} onChange={e => setForm(f => ({ ...f, equipment: e.target.value }))} data-testid="input-equipment" />
              </div>
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} data-testid="input-exercise-description" />
              </div>
              <div className="space-y-1.5">
                <Label>Instructions</Label>
                <Textarea placeholder="Step by step instructions..." value={form.instructions} onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))} data-testid="input-exercise-instructions" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Image URL</Label>
                  <Input placeholder="https://..." value={form.imageUrl} onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Video URL</Label>
                  <Input placeholder="https://..." value={form.videoUrl} onChange={e => setForm(f => ({ ...f, videoUrl: e.target.value }))} />
                </div>
              </div>
              <Button onClick={() => saveMutation.mutate()} disabled={!form.name || saveMutation.isPending} className="w-full" data-testid="button-save-exercise">
                {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : editingExercise ? "Save Changes" : "Create Exercise"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {exercises && exercises.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {exercises.map(ex => (
            <Card key={ex.id}>
              <CardContent className="p-4 flex items-start gap-3">
                {ex.imageUrl ? (
                  <img src={ex.imageUrl} alt="" className="w-14 h-14 rounded-md object-cover shrink-0" />
                ) : (
                  <div className="w-14 h-14 rounded-md bg-muted flex items-center justify-center shrink-0">
                    <Dumbbell className="h-6 w-6 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{ex.name}</p>
                  <Badge variant="secondary" className="mt-1 text-[10px]">{ex.category}</Badge>
                  {ex.muscleGroups && <p className="text-xs text-muted-foreground mt-1">{ex.muscleGroups}</p>}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button size="icon" variant="ghost" onClick={() => openEditDialog(ex)} data-testid={`button-edit-exercise-${ex.id}`}>
                    <Pencil className="h-4 w-4 text-muted-foreground" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(ex.id)} data-testid={`button-delete-exercise-${ex.id}`}>
                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <Dumbbell className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold mb-1">No Custom Exercises</h3>
            <p className="text-sm text-muted-foreground">Create exercises to add to your clients' workout plans</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
