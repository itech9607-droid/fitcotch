import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Download, Trash2, User, Target, Scale, ArrowRight } from "lucide-react";
import { Link, useLocation } from "wouter";

export default function ProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [form, setForm] = useState({
    fullName: user?.fullName || "",
    age: user?.age || "",
    gender: user?.gender || "",
    heightCm: user?.heightCm || "",
  });

  const { data: goals } = useQuery<any[]>({
    queryKey: ["/api/goals"],
  });

  const { data: latestMeasurement } = useQuery<any>({
    queryKey: ["/api/measurements/latest"],
  });

  const goal = goals?.[0];
  const currentWeight = latestMeasurement?.weightKg ? parseFloat(latestMeasurement.weightKg) : null;
  const targetWeight = goal?.targetWeight ? parseFloat(goal.targetWeight) : null;
  const accountRoleLabel = user?.userType === "trainer" ? "Trainer" : "Client";

  useEffect(() => {
    if (user) {
      setForm({
        fullName: user.fullName || "",
        age: user.age || "",
        gender: user.gender || "",
        heightCm: user.heightCm || "",
      });
    }
  }, [user]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PUT", "/api/users/profile", form);
    },
    onSuccess: () => {
      refreshUser();
      toast({ title: "Profile updated!" });
    },
    onError: () => {
      toast({ title: "Failed to update profile", variant: "destructive" });
    },
  });

  const exportMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/users/export-data", { credentials: "include" });
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fitcoach-data-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    },
    onSuccess: () => {
      toast({ title: "Data exported!" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/users/account");
    },
    onSuccess: () => {
      logout();
      setLocation("/");
      toast({ title: "Account deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete account", variant: "destructive" });
    },
  });

  return (
    <div className="space-y-4 pb-20 md:pb-0 max-w-lg">
      <h1 className="text-2xl font-bold" data-testid="text-profile-title">Profile</h1>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-primary/10 p-3">
              <User className="h-6 w-6 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base">{user?.fullName}</CardTitle>
              <CardDescription>{user?.email}</CardDescription>
              {user?.userType && (
                <div className="mt-2">
                  <Badge variant="secondary" className="text-[11px]" data-testid="badge-profile-role">
                    Role: {accountRoleLabel}
                  </Badge>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5 col-span-2">
              <Label>Full Name</Label>
              <Input value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} data-testid="input-profile-name" />
            </div>
            <div className="space-y-1.5">
              <Label>Age</Label>
              <Input type="number" min={10} max={120} value={form.age} onChange={e => setForm(f => ({ ...f, age: e.target.value }))} data-testid="input-profile-age" />
            </div>
            <div className="space-y-1.5">
              <Label>Gender</Label>
              <Select value={form.gender as string} onValueChange={v => setForm(f => ({ ...f, gender: v }))}>
                <SelectTrigger data-testid="select-profile-gender"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 col-span-2">
              <Label>Height (cm)</Label>
              <Input type="number" min={100} max={250} step={0.1} value={form.heightCm} onChange={e => setForm(f => ({ ...f, heightCm: e.target.value }))} data-testid="input-profile-height" />
            </div>
          </div>
          <Button onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending} className="w-full" data-testid="button-save-profile">
            {updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Changes"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Fitness Goals</CardTitle>
        </CardHeader>
        <CardContent>
          {goal ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" />
                  <span className="text-sm">Goal Type</span>
                </div>
                <span className="text-sm font-medium capitalize" data-testid="text-goal-type">{goal.goalType?.replace(/_/g, " ") || "Not set"}</span>
              </div>
              {currentWeight && (
                <div className="flex items-center justify-between py-2 border-b">
                  <div className="flex items-center gap-2">
                    <Scale className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">Current Weight</span>
                  </div>
                  <span className="text-sm font-medium">{currentWeight} kg</span>
                </div>
              )}
              {targetWeight && (
                <div className="flex items-center justify-between py-2 border-b">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">Target Weight</span>
                  </div>
                  <span className="text-sm font-medium">{targetWeight} kg</span>
                </div>
              )}
              {currentWeight && targetWeight && (
                <p className="text-xs text-muted-foreground">
                  {Math.abs(currentWeight - targetWeight).toFixed(1)} kg to reach your goal
                </p>
              )}
              <Link href="/profile/goals">
                <Button variant="outline" size="sm" className="w-full gap-1.5 mt-1" data-testid="link-edit-goals">
                  Edit Goals <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground mb-3">Set your fitness goals to get personalized targets</p>
              <Link href="/profile/goals">
                <Button size="sm" className="gap-1.5" data-testid="link-goals-page">
                  <Target className="h-3.5 w-3.5" /> Set Goals
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Quick Links</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Link href="/profile/goals"><Button variant="outline" size="sm" data-testid="link-goals-page-2">Goal Settings</Button></Link>
          <Link href="/settings"><Button variant="outline" size="sm" data-testid="link-settings-page">App Settings</Button></Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Data & Privacy</CardTitle>
          <CardDescription className="text-xs">GDPR compliant data management</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button variant="outline" className="w-full gap-2" onClick={() => exportMutation.mutate()} disabled={exportMutation.isPending} data-testid="button-export-data">
            {exportMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Export My Data (JSON)
          </Button>
          <Separator />
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="w-full gap-2" data-testid="button-delete-account">
                <Trash2 className="h-4 w-4" />Delete My Account
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Account?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete your account and all associated data including workouts, nutrition logs, measurements, and progress data. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => deleteMutation.mutate()} className="bg-destructive text-destructive-foreground" data-testid="button-confirm-delete">
                  Delete Everything
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
}
