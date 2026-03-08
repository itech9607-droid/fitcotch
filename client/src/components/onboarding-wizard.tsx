import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Dumbbell, Target, Flame, ArrowRight, ArrowLeft, Check, Sparkles,
  Scale, Ruler, Activity
} from "lucide-react";

interface OnboardingData {
  goalType: string;
  targetWeight: string;
  currentWeight: string;
  heightCm: string;
  age: string;
  gender: string;
  activityLevel: string;
}

const ACTIVITY_MULTIPLIERS: Record<string, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

function calculateTDEE(weight: number, height: number, age: number, gender: string, activity: string): number {
  const bmr = gender === "female"
    ? (10 * weight) + (6.25 * height) - (5 * age) - 161
    : (10 * weight) + (6.25 * height) - (5 * age) + 5;

  return Math.round(bmr * (ACTIVITY_MULTIPLIERS[activity] || 1.55));
}

function calculateMacros(tdee: number, weight: number, goalType: string) {
  let calories = tdee;
  let proteinPerKg = 1.6;

  if (goalType === "weight_loss") {
    calories = tdee - 500;
  } else if (goalType === "muscle_gain") {
    calories = tdee + 400;
    proteinPerKg = 2.0;
  }

  const protein = Math.round(weight * proteinPerKg);
  const fatCalories = calories * 0.275;
  const fats = Math.round(fatCalories / 9);
  const proteinCalories = protein * 4;
  const carbCalories = calories - proteinCalories - fatCalories;
  const carbs = Math.round(carbCalories / 4);

  return { calories: Math.round(calories), protein, carbs, fats };
}

const STEPS = [
  { title: "Welcome", icon: Sparkles },
  { title: "Your Goal", icon: Target },
  { title: "Body Info", icon: Scale },
  { title: "Activity", icon: Activity },
  { title: "All Set", icon: Check },
];

const getActivityLevelLabel = (level: string): string => {
  const labels: Record<string, string> = {
    sedentary: "Sedentary",
    light: "Lightly Active",
    moderate: "Moderately Active",
    active: "Very Active",
    very_active: "Extra Active",
  };
  return labels[level] || level;
};

export default function OnboardingWizard({ onComplete }: { onComplete: () => void }) {
  const { user, refreshUser } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<OnboardingData>({
    goalType: "",
    targetWeight: "",
    currentWeight: "",
    heightCm: user?.heightCm || "",
    age: user?.age?.toString() || "",
    gender: user?.gender || "",
    activityLevel: "moderate",
  });

  const updateProfile = useMutation({
    mutationFn: async () => {
      await apiRequest("PUT", "/api/users/profile", {
        age: data.age ? Number(data.age) : null,
        gender: data.gender || null,
        heightCm: data.heightCm || null,
      });
    },
  });

  const createGoal = useMutation({
    mutationFn: async () => {
      const weight = Number(data.currentWeight);
      const height = Number(data.heightCm);
      const age = Number(data.age);
      const gender = data.gender || "male";
      const activityLevel = data.activityLevel || "moderate";
      const goalType = data.goalType || "maintenance";
      const tdee = calculateTDEE(weight, height, age, gender, activityLevel);
      const macros = calculateMacros(tdee, weight, goalType);

      await apiRequest("POST", "/api/goals", {
        goalType,
        targetWeight: data.targetWeight ? Number(data.targetWeight) : null,
        currentWeight: weight || null,
        heightCm: height || null,
        age: age || null,
        gender,
        activityLevel,
        targetCalories: macros.calories,
        targetProtein: macros.protein,
        targetCarbs: macros.carbs,
        targetFats: macros.fats,
      });
    },
  });

  const handleFinish = async () => {
    try {
      await updateProfile.mutateAsync();
      await createGoal.mutateAsync();
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      await refreshUser();
      localStorage.setItem(`fitcoach_onboarded_${user?.id}`, "true");
      onComplete();
      setLocation("/dashboard");
    } catch {
      toast({
        title: "Couldn't finish onboarding",
        description: "Please review your details and try again.",
        variant: "destructive",
      });
    }
  };

  const canProceed = () => {
    switch (step) {
      case 1: return !!data.goalType;
      case 2: return !!data.currentWeight && !!data.heightCm && !!data.age && !!data.gender;
      case 3: return !!data.activityLevel;
      default: return true;
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-6">
          {STEPS.map((s, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i <= step ? "bg-primary w-10" : "bg-muted w-6"
              }`}
            />
          ))}
        </div>

        {step === 0 && (
          <div className="text-center space-y-6">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Dumbbell className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold" data-testid="text-onboarding-welcome">
                Welcome to FitCoach!
              </h1>
              <p className="text-muted-foreground mt-2">
                Let's set up your profile in 30 seconds so we can personalize your experience.
              </p>
            </div>
            <Button onClick={() => setStep(1)} className="gap-2" data-testid="button-onboarding-start">
              Get Started <ArrowRight className="h-4 w-4" />
            </Button>
            <div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  localStorage.setItem(`fitcoach_onboarded_${user?.id}`, "true");
                  onComplete();
                }}
                className="text-muted-foreground"
                data-testid="button-onboarding-skip"
              >
                Skip for now
              </Button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <div className="mx-auto w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
                <Target className="h-6 w-6 text-primary" />
              </div>
              <h2 className="text-xl font-bold" data-testid="text-onboarding-goal">What's your goal?</h2>
              <p className="text-sm text-muted-foreground mt-1">This helps us calculate your daily targets</p>
            </div>
            <div className="space-y-2">
              {[
                { value: "weight_loss", label: "Lose Weight", desc: "Calorie deficit for fat loss", Icon: Flame },
                { value: "muscle_gain", label: "Build Muscle", desc: "Calorie surplus for muscle growth", Icon: Dumbbell },
                { value: "maintenance", label: "Stay Fit", desc: "Maintain current weight", Icon: Scale },
              ].map((option) => (
                <Card
                  key={option.value}
                  className={`cursor-pointer hover-elevate transition-all ${
                    data.goalType === option.value ? "ring-2 ring-primary" : ""
                  }`}
                  onClick={() => setData(d => ({ ...d, goalType: option.value }))}
                  data-testid={`button-goal-${option.value}`}
                >
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <option.Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{option.label}</p>
                      <p className="text-xs text-muted-foreground">{option.desc}</p>
                    </div>
                    {data.goalType === option.value && (
                      <Check className="h-5 w-5 text-primary ml-auto" />
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <div className="mx-auto w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
                <Scale className="h-6 w-6 text-primary" />
              </div>
              <h2 className="text-xl font-bold" data-testid="text-onboarding-body">About You</h2>
              <p className="text-sm text-muted-foreground mt-1">Used to calculate your TDEE and macros</p>
            </div>
            <Card>
              <CardContent className="p-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="flex items-center gap-1.5">
                      <Scale className="h-3.5 w-3.5" /> Current Weight (kg)
                    </Label>
                    <Input
                      type="number"
                      min={30}
                      max={300}
                      placeholder="75"
                      value={data.currentWeight}
                      onChange={e => setData(d => ({ ...d, currentWeight: e.target.value }))}
                      data-testid="input-onboarding-weight"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="flex items-center gap-1.5">
                      <Target className="h-3.5 w-3.5" /> Target Weight (kg)
                    </Label>
                    <Input
                      type="number"
                      min={30}
                      max={300}
                      placeholder="70"
                      value={data.targetWeight}
                      onChange={e => setData(d => ({ ...d, targetWeight: e.target.value }))}
                      data-testid="input-onboarding-target-weight"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="flex items-center gap-1.5">
                      <Ruler className="h-3.5 w-3.5" /> Height (cm)
                    </Label>
                    <Input
                      type="number"
                      min={100}
                      max={250}
                      placeholder="175"
                      value={data.heightCm}
                      onChange={e => setData(d => ({ ...d, heightCm: e.target.value }))}
                      data-testid="input-onboarding-height"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Age</Label>
                    <Input
                      type="number"
                      min={13}
                      max={100}
                      placeholder="25"
                      value={data.age}
                      onChange={e => setData(d => ({ ...d, age: e.target.value }))}
                      data-testid="input-onboarding-age"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Gender</Label>
                  <Select value={data.gender} onValueChange={v => setData(d => ({ ...d, gender: v }))}>
                    <SelectTrigger data-testid="select-onboarding-gender">
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <div className="mx-auto w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
                <Activity className="h-6 w-6 text-primary" />
              </div>
              <h2 className="text-xl font-bold" data-testid="text-onboarding-activity">Activity Level</h2>
              <p className="text-sm text-muted-foreground mt-1">How active are you on a typical day?</p>
            </div>
            <div className="space-y-2">
              {[
                { value: "sedentary", label: "Sedentary", desc: "Desk job, little exercise" },
                { value: "light", label: "Lightly Active", desc: "Light exercise 1-3 days/week" },
                { value: "moderate", label: "Moderately Active", desc: "Moderate exercise 3-5 days/week" },
                { value: "active", label: "Very Active", desc: "Hard exercise 6-7 days/week" },
                { value: "very_active", label: "Extra Active", desc: "Very hard exercise, physical job" },
              ].map((option) => (
                <Card
                  key={option.value}
                  className={`cursor-pointer hover-elevate transition-all ${
                    data.activityLevel === option.value ? "ring-2 ring-primary" : ""
                  }`}
                  onClick={() => setData(d => ({ ...d, activityLevel: option.value }))}
                  data-testid={`button-activity-${option.value}`}
                >
                  <CardContent className="p-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-sm">{option.label}</p>
                      <p className="text-xs text-muted-foreground">{option.desc}</p>
                    </div>
                    {data.activityLevel === option.value && (
                      <Check className="h-5 w-5 text-primary flex-shrink-0" />
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="text-center space-y-6">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-green-500/10 flex items-center justify-center">
              <Check className="h-8 w-8 text-green-500" />
            </div>
            <div>
              <h2 className="text-2xl font-bold" data-testid="text-onboarding-done">You're All Set!</h2>
              <p className="text-muted-foreground mt-2">
                We've calculated your personalized daily targets. Start tracking to see results!
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Card>
                <CardContent className="p-3 text-center">
                  <Flame className="h-5 w-5 text-orange-500 mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground">Goal</p>
                  <p className="text-sm font-semibold capitalize">{data.goalType.replace("_", " ") || "maintenance"}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 text-center">
                  <Scale className="h-5 w-5 text-blue-500 mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground">Weight</p>
                  <p className="text-sm font-semibold">{data.currentWeight || "—"} kg</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 text-center">
                  <Activity className="h-5 w-5 text-green-500 mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground">Activity</p>
                  <p className="text-sm font-semibold">{getActivityLevelLabel(data.activityLevel || "moderate")}</p>
                </CardContent>
              </Card>
            </div>
            <Button
              onClick={handleFinish}
              className="gap-2 w-full"
              disabled={updateProfile.isPending || createGoal.isPending}
              data-testid="button-onboarding-finish"
            >
              {updateProfile.isPending || createGoal.isPending ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Setting up...
                </span>
              ) : (
                <>Go to Dashboard <ArrowRight className="h-4 w-4" /></>
              )}
            </Button>
          </div>
        )}

        {step > 0 && step < 4 && (
          <div className="flex items-center justify-between mt-6">
            <Button variant="ghost" onClick={() => setStep(s => s - 1)} data-testid="button-onboarding-back">
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Button>
            <Button
              onClick={() => setStep(s => s + 1)}
              disabled={!canProceed()}
              data-testid="button-onboarding-next"
            >
              Next <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
