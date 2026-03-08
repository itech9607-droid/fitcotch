import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Dumbbell } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function ExerciseLibraryPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [muscle, setMuscle] = useState("all");
  const [selectedExercise, setSelectedExercise] = useState<any>(null);

  const { data: exercises, isLoading } = useQuery<any[]>({
    queryKey: ["/api/exercises/library"],
  });

  const categories = Array.from(new Set((exercises || []).map((e: any) => e.category).filter(Boolean)));
  const muscles = Array.from(new Set((exercises || []).flatMap((e: any) => e.primaryMuscles || []).filter(Boolean)));

  const filtered = (exercises || []).filter(ex => {
    if (search && !ex.name?.toLowerCase().includes(search.toLowerCase())) return false;
    if (category !== "all" && ex.category !== category) return false;
    if (muscle !== "all" && !ex.primaryMuscles?.includes(muscle)) return false;
    return true;
  });

  if (isLoading) {
    return (
      <div className="space-y-4 pb-20 md:pb-0">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20 md:pb-0">
      <h1 className="text-2xl font-bold" data-testid="text-exercise-library-title">Exercise Library</h1>

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search exercises..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" data-testid="input-search-exercises" />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-40" data-testid="select-category">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={muscle} onValueChange={setMuscle}>
          <SelectTrigger className="w-full sm:w-40" data-testid="select-muscle">
            <SelectValue placeholder="Muscle" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Muscles</SelectItem>
            {muscles.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <p className="text-sm text-muted-foreground">{filtered.length} exercises found</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.slice(0, 30).map((ex: any) => (
          <Card key={ex.id} className="hover-elevate cursor-pointer overflow-visible" onClick={() => setSelectedExercise(ex)}>
            <CardContent className="p-3">
              <div className="flex items-start gap-3">
                {ex.images?.[0] ? (
                  <img src={ex.images[0]} alt={ex.name} className="w-14 h-14 rounded-md object-cover shrink-0" />
                ) : (
                  <div className="w-14 h-14 rounded-md bg-muted flex items-center justify-center shrink-0">
                    <Dumbbell className="h-6 w-6 text-muted-foreground" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate" data-testid={`text-exercise-${ex.id}`}>{ex.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{ex.category}</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {(ex.primaryMuscles || []).slice(0, 2).map((m: string) => (
                      <Badge key={m} variant="secondary" className="text-[10px] px-1.5 py-0">{m}</Badge>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!selectedExercise} onOpenChange={() => setSelectedExercise(null)}>
        <DialogContent className="max-h-[80vh] overflow-y-auto">
          {selectedExercise && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedExercise.name}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {selectedExercise.images?.[0] && (
                  <img src={selectedExercise.images[0]} alt="" className="w-full rounded-md" />
                )}
                <div className="flex flex-wrap gap-1">
                  <Badge>{selectedExercise.category}</Badge>
                  {(selectedExercise.primaryMuscles || []).map((m: string) => (
                    <Badge key={m} variant="secondary">{m}</Badge>
                  ))}
                </div>
                {selectedExercise.equipment && (
                  <div>
                    <p className="text-sm font-medium mb-1">Equipment</p>
                    <p className="text-sm text-muted-foreground">{selectedExercise.equipment}</p>
                  </div>
                )}
                {selectedExercise.instructions && (
                  <div>
                    <p className="text-sm font-medium mb-1">Instructions</p>
                    <ol className="text-sm text-muted-foreground space-y-1 list-decimal pl-4">
                      {(Array.isArray(selectedExercise.instructions) ? selectedExercise.instructions : [selectedExercise.instructions]).map((inst: string, i: number) => (
                        <li key={i}>{inst}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
