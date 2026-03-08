import { useMutation, useQuery } from "@tanstack/react-query";
import { useRoute, Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, Dumbbell, Clock, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";

export default function WorkoutPlanDetailPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/workouts/plan/:id");
  const planId = params?.id;

  const { data: plan, isLoading } = useQuery<any>({
    queryKey: ["/api/workouts/plans", planId],
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/workouts/plans/${planId}`);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/workouts/plans"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] }),
      ]);
      toast({ title: "Workout plan deleted" });
      setLocation("/workouts");
    },
    onError: (err: any) => {
      toast({ title: "Failed to delete plan", description: err.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4 pb-20 md:pb-0">
        <Skeleton className="h-8 w-48" />
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40" />)}
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Plan not found</p>
        <Link href="/workouts"><Button variant="outline" className="mt-4">Back to Workouts</Button></Link>
      </div>
    );
  }

  const isTrainerOwner = user?.userType === "trainer" && plan.creatorId === user.id;

  return (
    <div className="space-y-4 pb-20 md:pb-0 max-w-2xl">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Link href="/workouts">
          <Button variant="ghost" size="sm" className="gap-1.5" data-testid="button-back-workouts">
            <ArrowLeft className="h-4 w-4" />Back to Plans
          </Button>
        </Link>

        {isTrainerOwner && (
          <div className="flex items-center gap-2">
            <Link href={`/workouts/plan/${planId}/edit`}>
              <Button variant="outline" size="sm" className="gap-1.5" data-testid="button-edit-workout-plan">
                <Pencil className="h-4 w-4" />Edit
              </Button>
            </Link>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" className="gap-1.5" data-testid="button-delete-workout-plan">
                  <Trash2 className="h-4 w-4" />Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete workout plan?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This removes the assigned plan from both trainer and client views.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => deleteMutation.mutate()} data-testid="button-confirm-delete-workout-plan">
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      <div>
        <h1 className="text-2xl font-bold" data-testid="text-plan-detail-title">{plan.planName}</h1>
        {plan.description && <p className="text-sm text-muted-foreground mt-1">{plan.description}</p>}
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <Badge variant={plan.isActive ? "default" : "secondary"}>
            {plan.isActive ? "Active" : "Inactive"}
          </Badge>
          {plan.daysPerWeek && <Badge variant="secondary">{plan.daysPerWeek} days/week</Badge>}
          {plan.durationWeeks && <Badge variant="secondary">{plan.durationWeeks} weeks</Badge>}
        </div>
      </div>

      {plan.days && plan.days.length > 0 ? (
        plan.days.map((day: any) => (
          <Card key={day.id}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{day.dayName || `Day ${day.dayNumber}`}</CardTitle>
            </CardHeader>
            <CardContent>
              {day.exercises && day.exercises.length > 0 ? (
                <div className="space-y-2">
                  {day.exercises
                    .sort((a: any, b: any) => (a.exerciseOrder || 0) - (b.exerciseOrder || 0))
                    .map((ex: any) => (
                      <div key={ex.id} className="flex items-center gap-3 py-2 border-b last:border-0">
                        <div className="rounded-md bg-muted p-2 shrink-0">
                          <Dumbbell className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{ex.exerciseName}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
                            <span>{ex.sets} sets</span>
                            <span>{ex.reps} reps</span>
                            {ex.weightKg && <span>{ex.weightKg} kg</span>}
                            {ex.restSeconds && (
                              <span className="flex items-center gap-0.5">
                                <Clock className="h-3 w-3" />{ex.restSeconds}s rest
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">No exercises in this day</p>
              )}
            </CardContent>
          </Card>
        ))
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No workout days configured yet
          </CardContent>
        </Card>
      )}
    </div>
  );
}
