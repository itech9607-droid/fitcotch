import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dumbbell, Clock } from "lucide-react";
import { format } from "date-fns";

export default function WorkoutHistoryPage() {
  const { data: logs, isLoading } = useQuery<any[]>({
    queryKey: ["/api/workouts/logs"],
  });

  if (isLoading) {
    return (
      <div className="space-y-4 pb-20 md:pb-0">
        <Skeleton className="h-8 w-48" />
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20" />)}
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20 md:pb-0 max-w-2xl">
      <h1 className="text-2xl font-bold" data-testid="text-workout-history-title">Workout History</h1>

      {logs && logs.length > 0 ? (
        <div className="space-y-2">
          {logs.map((log: any) => {
            const exerciseCount = new Set((log.exerciseLogs || []).map((entry: any) => entry.exerciseName || entry.exerciseId)).size;
            return (
            <Card key={log.id}>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="rounded-md bg-primary/10 p-2.5 shrink-0">
                  <Dumbbell className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{log.notes || "Workout Session"}</p>
                  <p className="text-xs text-muted-foreground">
                    {log.completedAt ? format(new Date(log.completedAt), "EEEE, MMM d 'at' h:mm a") : ""}
                  </p>
                  {log.exerciseLogs && log.exerciseLogs.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {exerciseCount} exercise{exerciseCount === 1 ? "" : "s"} logged
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 text-sm text-muted-foreground shrink-0">
                  <Clock className="h-3.5 w-3.5" />
                  {log.durationMinutes || 0}m
                </div>
              </CardContent>
            </Card>
          )})}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <Dumbbell className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold mb-1">No Workouts Logged</h3>
            <p className="text-sm text-muted-foreground">Start logging your workouts to see your history here</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
