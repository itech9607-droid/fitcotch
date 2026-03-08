import { useMutation, useQuery } from "@tanstack/react-query";
import { useRoute, Link, useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Dumbbell, Utensils, Scale, Activity, Plus, UserMinus } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from "recharts";
import { format } from "date-fns";

export default function TrainerClientOverviewPage() {
  const [, params] = useRoute("/trainer/clients/:id/overview");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const clientId = params?.id;

  const { data: overview, isLoading } = useQuery<any>({
    queryKey: ["/api/trainer/clients", clientId, "overview"],
  });

  const removeClientMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/trainer/clients/${clientId}`);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/trainer/clients"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] }),
      ]);
      toast({ title: "Client removed from your list" });
      setLocation("/trainer/clients");
    },
    onError: (err: any) => {
      toast({
        title: "Failed to remove client",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4 pb-20 md:pb-0">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Client not found</p>
        <Link href="/trainer/clients"><Button variant="outline" className="mt-4">Back to Clients</Button></Link>
      </div>
    );
  }

  const initials = overview.client?.fullName?.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) || "?";
  const weightData = (overview.measurements || [])
    .filter((m: any) => m.weightKg)
    .map((m: any) => ({ date: format(new Date(m.measurementDate), "MMM d"), weight: parseFloat(m.weightKg) }))
    .reverse();
  const assignedWorkoutPlans = overview.assignedWorkoutPlans || [];
  const assignedNutritionPlans = overview.assignedNutritionPlans || [];
  const recentNutritionLogs = overview.recentNutritionLogs || [];

  return (
    <div className="space-y-4 pb-20 md:pb-0">
      <Link href="/trainer/clients">
        <Button variant="ghost" size="sm" className="gap-1.5" data-testid="button-back-clients">
          <ArrowLeft className="h-4 w-4" />Back to Clients
        </Button>
      </Link>

      <Card>
        <CardContent className="p-4 flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarFallback className="bg-primary text-primary-foreground">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-lg" data-testid="text-client-name">{overview.client?.fullName}</p>
            <p className="text-sm text-muted-foreground">{overview.client?.email}</p>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              {overview.client?.age && <Badge variant="secondary">{overview.client.age} years</Badge>}
              {overview.client?.gender && <Badge variant="secondary">{overview.client.gender}</Badge>}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Dumbbell className="h-4 w-4 text-primary" />
              <span className="text-xs text-muted-foreground">Workouts (7d)</span>
            </div>
            <p className="text-2xl font-bold">{overview.weeklyWorkouts || 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Utensils className="h-4 w-4 text-orange-500" />
              <span className="text-xs text-muted-foreground">Avg Calories</span>
            </div>
            <p className="text-2xl font-bold">{Math.round(overview.avgCalories || 0)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Scale className="h-4 w-4 text-blue-500" />
              <span className="text-xs text-muted-foreground">Current Weight</span>
            </div>
            <p className="text-2xl font-bold">{overview.latestWeight ? `${overview.latestWeight} kg` : "N/A"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Activity className="h-4 w-4 text-green-500" />
              <span className="text-xs text-muted-foreground">Goal</span>
            </div>
            <p className="text-sm font-bold capitalize">{overview.goal?.goalType?.replace("_", " ") || "Not set"}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href={`/workouts/create?clientId=${clientId}`}>
          <Button size="sm" className="gap-1.5" data-testid="button-create-client-workout">
            <Plus className="h-4 w-4" />Workout Plan
          </Button>
        </Link>
        <Link href={`/nutrition/plan/create?clientId=${clientId}`}>
          <Button size="sm" variant="outline" className="gap-1.5" data-testid="button-create-client-nutrition">
            <Plus className="h-4 w-4" />Nutrition Plan
          </Button>
        </Link>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="destructive" className="gap-1.5" data-testid="button-remove-client">
              <UserMinus className="h-4 w-4" />Remove Client
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove this client?</AlertDialogTitle>
              <AlertDialogDescription>
                This only removes the client from your coach list. Their account and logged data will remain intact.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-remove-client">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => removeClientMutation.mutate()}
                className="bg-destructive text-destructive-foreground"
                data-testid="button-confirm-remove-client"
              >
                Remove Client
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <Tabs defaultValue="workouts" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3" data-testid="tabs-client-overview">
          <TabsTrigger value="workouts" data-testid="tab-client-workouts">Workouts</TabsTrigger>
          <TabsTrigger value="nutrition" data-testid="tab-client-nutrition">Nutrition</TabsTrigger>
          <TabsTrigger value="measurements" data-testid="tab-client-measurements">Measurements</TabsTrigger>
        </TabsList>

        <TabsContent value="workouts" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Assigned Workout Plans</CardTitle>
            </CardHeader>
            <CardContent>
              {assignedWorkoutPlans.length > 0 ? (
                <div className="space-y-3">
                  {assignedWorkoutPlans.map((plan: any) => (
                    <Link key={plan.id} href={`/workouts/plan/${plan.id}`}>
                      <div className="flex items-center justify-between gap-3 rounded-lg border p-3 hover:bg-muted/40 transition-colors cursor-pointer">
                        <div className="min-w-0">
                          <p className="font-medium truncate" data-testid={`text-client-workout-plan-${plan.id}`}>{plan.planName}</p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap text-xs text-muted-foreground">
                            {plan.daysPerWeek ? <span>{plan.daysPerWeek} days/week</span> : null}
                            {plan.durationWeeks ? <span>{plan.durationWeeks} weeks</span> : null}
                          </div>
                        </div>
                        <Badge variant={plan.isActive ? "default" : "secondary"}>
                          {plan.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Dumbbell className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="font-medium">No workout plans assigned yet</p>
                  <p className="text-sm text-muted-foreground mt-1">Use the `Workout Plan` action above to assign the first plan.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Recent Workouts</CardTitle>
            </CardHeader>
            <CardContent>
              {overview.recentWorkouts && overview.recentWorkouts.length > 0 ? (
                <div className="space-y-2">
                  {overview.recentWorkouts.map((log: any) => (
                    <div key={log.id} className="flex items-center justify-between py-2 border-b last:border-0 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium truncate">{log.notes || "Workout"}</p>
                        {log.durationMinutes ? <p className="text-xs text-muted-foreground">{log.durationMinutes} min</p> : null}
                      </div>
                      <span className="text-muted-foreground shrink-0">{log.completedAt ? format(new Date(log.completedAt), "MMM d") : ""}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <p className="font-medium">No recent workouts</p>
                  <p className="text-sm text-muted-foreground mt-1">Workout logs will appear here once the client completes sessions.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="nutrition" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Assigned Nutrition Plans</CardTitle>
            </CardHeader>
            <CardContent>
              {assignedNutritionPlans.length > 0 ? (
                <div className="space-y-3">
                  {assignedNutritionPlans.map((plan: any) => (
                    <Link key={plan.id} href={`/nutrition/plan/${plan.id}`}>
                      <div className="flex items-center justify-between gap-3 rounded-lg border p-3 hover:bg-muted/40 transition-colors cursor-pointer">
                        <div className="min-w-0">
                          <p className="font-medium truncate" data-testid={`text-client-nutrition-plan-${plan.id}`}>{plan.planName || "Nutrition Plan"}</p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap text-xs text-muted-foreground">
                            <span>{plan.dailyCalories || 0} kcal/day</span>
                            <span>P: {plan.dailyProtein || 0}g</span>
                            <span>C: {plan.dailyCarbs || 0}g</span>
                            <span>F: {plan.dailyFats || 0}g</span>
                          </div>
                        </div>
                        <Badge variant={plan.isActive ? "default" : "secondary"}>
                          {plan.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Utensils className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="font-medium">No nutrition plans assigned yet</p>
                  <p className="text-sm text-muted-foreground mt-1">Use the `Nutrition Plan` action above to assign the first plan.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Recent Nutrition Logs</CardTitle>
            </CardHeader>
            <CardContent>
              {recentNutritionLogs.length > 0 ? (
                <div className="space-y-2">
                  {recentNutritionLogs.map((log: any) => (
                    <div key={log.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-0 text-sm">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium truncate">{log.foodName}</p>
                          <Badge variant="secondary" className="text-[10px] capitalize">{log.mealType}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {log.calories || 0} kcal · P: {log.protein || 0}g · C: {log.carbs || 0}g · F: {log.fats || 0}g
                        </p>
                      </div>
                      <span className="text-muted-foreground shrink-0">{log.logDate ? format(new Date(log.logDate), "MMM d") : ""}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <p className="font-medium">No nutrition logs yet</p>
                  <p className="text-sm text-muted-foreground mt-1">Client meal entries will appear here once they start logging.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="measurements" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Weight Progress</CardTitle>
            </CardHeader>
            <CardContent>
              {weightData.length > 1 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={weightData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="weight" stroke="hsl(217, 91%, 35%)" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-8">
                  <p className="font-medium">Not enough data for a chart</p>
                  <p className="text-sm text-muted-foreground mt-1">At least two measurements are needed to plot progress.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Measurement History</CardTitle>
            </CardHeader>
            <CardContent>
              {overview.measurements && overview.measurements.length > 0 ? (
                <div className="space-y-2">
                  {overview.measurements.map((measurement: any) => (
                    <div key={measurement.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-0 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium">{format(new Date(measurement.measurementDate), "MMM d, yyyy")}</p>
                        <p className="text-xs text-muted-foreground">
                          Weight: {measurement.weightKg ? `${parseFloat(measurement.weightKg)} kg` : "N/A"}
                          {measurement.bodyFatPercentage ? ` · Body Fat: ${parseFloat(measurement.bodyFatPercentage)}%` : ""}
                        </p>
                      </div>
                      {measurement.notes ? <span className="text-xs text-muted-foreground truncate max-w-40">{measurement.notes}</span> : null}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <p className="font-medium">No measurements logged yet</p>
                  <p className="text-sm text-muted-foreground mt-1">Client body measurements will appear here once recorded.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
