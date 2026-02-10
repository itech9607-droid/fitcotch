import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Dumbbell, Utensils, Scale, Activity, Plus } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from "recharts";
import { format } from "date-fns";

export default function TrainerClientOverviewPage() {
  const [, params] = useRoute("/trainer/clients/:id/overview");
  const clientId = params?.id;

  const { data: overview, isLoading } = useQuery<any>({
    queryKey: ["/api/trainer/clients", clientId, "overview"],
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
      </div>

      {weightData.length > 1 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Weight Progress</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={weightData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="weight" stroke="hsl(217, 91%, 35%)" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {overview.recentWorkouts && overview.recentWorkouts.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Recent Workouts</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {overview.recentWorkouts.map((log: any) => (
              <div key={log.id} className="flex items-center justify-between py-2 border-b last:border-0 text-sm">
                <span>{log.notes || "Workout"}</span>
                <span className="text-muted-foreground">{log.completedAt ? format(new Date(log.completedAt), "MMM d") : ""}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
