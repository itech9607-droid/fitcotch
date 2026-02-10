import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dumbbell, Plus, Calendar, ChevronRight } from "lucide-react";
import type { WorkoutPlan } from "@shared/schema";

export default function WorkoutsPage() {
  const { data: plans, isLoading } = useQuery<WorkoutPlan[]>({
    queryKey: ["/api/workouts/plans"],
  });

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
        <h1 className="text-2xl font-bold" data-testid="text-workouts-title">Workout Plans</h1>
        <div className="flex items-center gap-2">
          <Link href="/workouts/create">
            <Button size="sm" className="gap-1.5" data-testid="button-create-plan">
              <Plus className="h-4 w-4" />New Plan
            </Button>
          </Link>
          <Link href="/workouts/log">
            <Button size="sm" variant="outline" className="gap-1.5" data-testid="button-log-workout-nav">
              <Dumbbell className="h-4 w-4" />Log Workout
            </Button>
          </Link>
        </div>
      </div>

      {plans && plans.length > 0 ? (
        <div className="grid gap-3">
          {plans.map((plan) => (
            <Link key={plan.id} href={`/workouts/plan/${plan.id}`}>
              <Card className="hover-elevate cursor-pointer">
                <CardContent className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="rounded-md bg-primary/10 p-2 shrink-0">
                      <Dumbbell className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium truncate" data-testid={`text-plan-${plan.id}`}>{plan.planName}</p>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        {plan.daysPerWeek && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Calendar className="h-3 w-3" />{plan.daysPerWeek} days/week
                          </span>
                        )}
                        {plan.durationWeeks && (
                          <span className="text-xs text-muted-foreground">{plan.durationWeeks} weeks</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={plan.isActive ? "default" : "secondary"}>
                      {plan.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <Dumbbell className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold mb-1">No Workout Plans Yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Create your first plan to start tracking your workouts</p>
            <Link href="/workouts/create">
              <Button data-testid="button-create-first-plan">Create First Plan</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
          <CardTitle className="text-base">Quick Links</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Link href="/workouts/history">
            <Button variant="outline" size="sm" data-testid="link-workout-history-page">Workout History</Button>
          </Link>
          <Link href="/workouts/exercises">
            <Button variant="outline" size="sm" data-testid="link-exercise-library">Exercise Library</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
