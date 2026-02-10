import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Bell, Dumbbell, Droplets, Sun, BarChart3 } from "lucide-react";

export default function SettingsPage() {
  const { toast } = useToast();

  const { data: settings } = useQuery<any>({
    queryKey: ["/api/notifications/settings"],
  });

  const [form, setForm] = useState({
    workoutReminders: true,
    mealReminders: true,
    waterReminders: true,
    morningMotivation: true,
    weeklyReport: true,
  });

  useEffect(() => {
    if (settings) {
      setForm({
        workoutReminders: settings.workoutReminders ?? true,
        mealReminders: settings.mealReminders ?? true,
        waterReminders: settings.waterReminders ?? true,
        morningMotivation: settings.morningMotivation ?? true,
        weeklyReport: settings.weeklyReport ?? true,
      });
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PUT", "/api/notifications/settings", form);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/settings"] });
      toast({ title: "Settings saved!" });
    },
  });

  const notificationItems = [
    { key: "workoutReminders", label: "Workout Reminders", desc: "Get reminded when it's time to work out", icon: Dumbbell },
    { key: "mealReminders", label: "Meal Reminders", desc: "Reminders to log your meals", icon: Sun },
    { key: "waterReminders", label: "Water Reminders", desc: "Stay hydrated with periodic reminders", icon: Droplets },
    { key: "morningMotivation", label: "Morning Motivation", desc: "Start your day with an inspiring message", icon: Sun },
    { key: "weeklyReport", label: "Weekly Report", desc: "Receive a summary of your weekly progress", icon: BarChart3 },
  ];

  return (
    <div className="space-y-4 pb-20 md:pb-0 max-w-lg">
      <h1 className="text-2xl font-bold" data-testid="text-settings-title">Settings</h1>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />Notifications
          </CardTitle>
          <CardDescription className="text-xs">Manage your notification preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {notificationItems.map(item => (
            <div key={item.key} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <item.icon className="h-4 w-4 text-muted-foreground shrink-0" />
                <div className="min-w-0">
                  <Label className="text-sm font-medium">{item.label}</Label>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
              </div>
              <Switch
                checked={(form as any)[item.key]}
                onCheckedChange={v => setForm(f => ({ ...f, [item.key]: v }))}
                data-testid={`switch-${item.key}`}
              />
            </div>
          ))}
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className="w-full" data-testid="button-save-settings">
            {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Settings"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
