import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, Scale, Droplets, Footprints, Moon, Ruler, TrendingUp, Zap } from "lucide-react";
import { format } from "date-fns";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from "recharts";

export default function TrackingPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const today = format(new Date(), "yyyy-MM-dd");
  const [activeTab, setActiveTab] = useState("activity");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab === "measurements" || tab === "activity" || tab === "progress") {
      setActiveTab(tab);
    }
  }, []);

  const [activityForm, setActivityForm] = useState({
    logDate: today, steps: 0, activeMinutes: 0, waterMl: 0, sleepHours: 0,
  });

  const [measurementForm, setMeasurementForm] = useState({
    measurementDate: today, weightKg: "", bodyFatPercentage: "",
    chestCm: "", waistCm: "", hipsCm: "", armsCm: "", thighsCm: "", notes: "",
  });

  const { data: measurements, isLoading: measurementsLoading } = useQuery<any[]>({
    queryKey: ["/api/measurements"],
  });

  const { data: todayActivity } = useQuery<any>({
    queryKey: ["/api/activity", today],
  });

  useEffect(() => {
    if (!todayActivity) return;
    setActivityForm({
      logDate: todayActivity.logDate || today,
      steps: todayActivity.steps || 0,
      activeMinutes: todayActivity.activeMinutes || 0,
      waterMl: todayActivity.waterMl || 0,
      sleepHours: Number(todayActivity.sleepHours || 0),
    });
  }, [todayActivity, today]);

  const activityMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/activity", { ...activityForm, userId: user!.id });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/activity"] });
      toast({ title: "Activity logged!" });
    },
  });

  const measurementMutation = useMutation({
    mutationFn: async () => {
      const data: any = { ...measurementForm, userId: user!.id };
      Object.keys(data).forEach(k => { if (data[k] === "") data[k] = undefined; });
      const res = await apiRequest("POST", "/api/measurements", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/measurements"] });
      queryClient.invalidateQueries({ queryKey: ["/api/measurements/latest"] });
      toast({ title: "Measurement saved!" });
      setMeasurementForm(f => ({ ...f, weightKg: "", bodyFatPercentage: "", chestCm: "", waistCm: "", hipsCm: "", armsCm: "", thighsCm: "", notes: "" }));
    },
  });

  const weightData = (measurements || [])
    .filter((m: any) => m.weightKg)
    .map((m: any) => ({ date: format(new Date(m.measurementDate), "MMM d"), weight: parseFloat(m.weightKg) }))
    .reverse();

  const waterGlasses = Math.floor(activityForm.waterMl / 250);
  const maxGlasses = 10;

  return (
    <div className="space-y-4 pb-20 md:pb-0">
      <h1 className="text-2xl font-bold" data-testid="text-tracking-title">Tracking</h1>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full grid grid-cols-3">
          <TabsTrigger value="activity" data-testid="tab-activity">Activity</TabsTrigger>
          <TabsTrigger value="measurements" data-testid="tab-measurements">Measurements</TabsTrigger>
          <TabsTrigger value="progress" data-testid="tab-progress">Progress</TabsTrigger>
        </TabsList>

        <TabsContent value="activity" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Daily Activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><Footprints className="h-3.5 w-3.5" />Steps</Label>
                  <Input type="number" min={0} value={activityForm.steps} onChange={e => setActivityForm(f => ({ ...f, steps: Number(e.target.value) }))} data-testid="input-steps" />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><Zap className="h-3.5 w-3.5" />Active Min</Label>
                  <Input type="number" min={0} value={activityForm.activeMinutes} onChange={e => setActivityForm(f => ({ ...f, activeMinutes: Number(e.target.value) }))} data-testid="input-active-minutes" />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><Moon className="h-3.5 w-3.5" />Sleep (hrs)</Label>
                  <Input type="number" min={0} max={24} step={0.5} value={activityForm.sleepHours} onChange={e => setActivityForm(f => ({ ...f, sleepHours: Number(e.target.value) }))} data-testid="input-sleep" />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><Droplets className="h-3.5 w-3.5" />Water (ml)</Label>
                  <Input type="number" min={0} step={250} value={activityForm.waterMl} onChange={e => setActivityForm(f => ({ ...f, waterMl: Number(e.target.value) }))} data-testid="input-water" />
                </div>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground mb-2 block">Water intake ({activityForm.waterMl}ml)</Label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {Array.from({ length: maxGlasses }).map((_, i) => (
                    <div
                      key={i}
                      className={`w-6 h-8 rounded-sm border transition-colors ${i < waterGlasses ? "bg-cyan-500/80 border-cyan-500/50" : "bg-muted border-border"}`}
                      data-testid={`water-glass-${i}`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {[250, 500, 750].map(ml => (
                  <Button key={ml} variant="outline" size="sm" onClick={() => setActivityForm(f => ({ ...f, waterMl: f.waterMl + ml }))} data-testid={`button-water-${ml}`}>
                    +{ml}ml
                  </Button>
                ))}
              </div>
              <Button onClick={() => activityMutation.mutate()} disabled={activityMutation.isPending} className="w-full" data-testid="button-save-activity">
                {activityMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Activity"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="measurements" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Body Measurements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input type="date" value={measurementForm.measurementDate} onChange={e => setMeasurementForm(f => ({ ...f, measurementDate: e.target.value }))} data-testid="input-measurement-date" />
              </div>

              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Scale className="h-3.5 w-3.5" />Weight (kg)
                </Label>
                <Input
                  type="number" step={0.1} min={0}
                  placeholder="Required"
                  value={measurementForm.weightKg}
                  onChange={e => setMeasurementForm(f => ({ ...f, weightKg: e.target.value }))}
                  data-testid="input-weightKg"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "bodyFatPercentage", label: "Body Fat %", icon: "%" },
                  { key: "chestCm", label: "Chest (cm)", icon: "chest" },
                  { key: "waistCm", label: "Waist (cm)", icon: "waist" },
                  { key: "hipsCm", label: "Hips (cm)", icon: "hips" },
                  { key: "armsCm", label: "Arms (cm)", icon: "arms" },
                  { key: "thighsCm", label: "Thighs (cm)", icon: "thighs" },
                ].map(field => (
                  <div key={field.key} className="space-y-1.5">
                    <Label className="flex items-center gap-1.5 text-muted-foreground">
                      <Ruler className="h-3.5 w-3.5" />{field.label}
                      <span className="text-[10px]">(optional)</span>
                    </Label>
                    <Input
                      type="number" step={0.1} min={0}
                      value={(measurementForm as any)[field.key]}
                      onChange={e => setMeasurementForm(f => ({ ...f, [field.key]: e.target.value }))}
                      data-testid={`input-${field.key}`}
                    />
                  </div>
                ))}
              </div>
              <Button
                onClick={() => measurementMutation.mutate()}
                disabled={measurementMutation.isPending || !measurementForm.weightKg}
                variant={!measurementForm.weightKg ? "secondary" : "default"}
                className="w-full"
                data-testid="button-save-measurement"
              >
                {measurementMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Measurement"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="progress" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Weight Progress</CardTitle>
            </CardHeader>
            <CardContent>
              {weightData.length > 1 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={weightData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} className="text-muted-foreground" />
                    <YAxis domain={["auto", "auto"]} tick={{ fontSize: 12 }} className="text-muted-foreground" />
                    <Tooltip />
                    <Line type="monotone" dataKey="weight" stroke="hsl(4, 78%, 56%)" strokeWidth={2} dot={{ r: 4, fill: "hsl(4, 78%, 56%)" }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-8">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                    <TrendingUp className="h-5 w-5 text-primary" />
                  </div>
                  <p className="text-sm font-medium mb-1">Track your transformation</p>
                  <p className="text-xs text-muted-foreground mb-4">
                    {measurements?.length === 1
                      ? "One more to go! Log another measurement to see your progress chart."
                      : "Log at least 2 weight measurements to see your progress chart."}
                  </p>
                  <Button size="sm" variant="outline" onClick={() => setActiveTab("measurements")} data-testid="button-start-measuring">
                    {measurements?.length === 1 ? "Add Second Measurement" : "Start First Measurement"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {measurementsLoading ? (
            <Skeleton className="h-40" />
          ) : measurements && measurements.length > 0 ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Measurement History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {measurements.slice(0, 10).map((m: any, idx: number) => {
                    const prevWeight = idx < measurements.length - 1 && measurements[idx + 1]?.weightKg ? parseFloat(measurements[idx + 1].weightKg) : null;
                    const curWeight = m.weightKg ? parseFloat(m.weightKg) : null;
                    const weightDiff = curWeight && prevWeight ? curWeight - prevWeight : null;
                    return (
                      <div key={m.id} className="flex items-center justify-between py-2 border-b last:border-0 text-sm">
                        <span className="text-muted-foreground">{format(new Date(m.measurementDate), "MMM d, yyyy")}</span>
                        <div className="flex items-center gap-3">
                          {curWeight && <span className="font-medium">{curWeight} kg</span>}
                          {weightDiff !== null && (
                            <span className={`text-xs ${weightDiff > 0 ? "text-red-500" : weightDiff < 0 ? "text-green-500" : "text-muted-foreground"}`}>
                              {weightDiff > 0 ? "+" : ""}{weightDiff.toFixed(1)}
                            </span>
                          )}
                          {m.bodyFatPercentage && <span className="text-muted-foreground">{parseFloat(m.bodyFatPercentage)}%</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}
