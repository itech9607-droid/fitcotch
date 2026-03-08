import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useLocation, useRoute } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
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
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Utensils } from "lucide-react";

export default function NutritionPlanDetailPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/nutrition/plan/:id");
  const planId = params?.id;

  const { data: plan, isLoading } = useQuery<any>({
    queryKey: ["/api/nutrition/plans", planId],
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/nutrition/plans/${planId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/nutrition/plans"], exact: true });
      queryClient.removeQueries({ queryKey: ["/api/nutrition/plans", planId], exact: true });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Nutrition plan deleted!" });
      setLocation(plan?.clientId ? `/trainer/clients/${plan.clientId}/overview` : "/nutrition");
    },
    onError: (err: any) => {
      toast({ title: "Failed to delete nutrition plan", description: err.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4 pb-20 md:pb-0">
        <Skeleton className="h-8 w-48" />
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Nutrition plan not found</p>
        <Link href="/nutrition"><Button variant="outline" className="mt-4">Back to Nutrition</Button></Link>
      </div>
    );
  }

  const isTrainerOwner = user?.userType === "trainer" && plan.creatorId === user.id;
  const backHref = isTrainerOwner && plan.clientId ? `/trainer/clients/${plan.clientId}/overview` : "/nutrition";

  return (
    <div className="space-y-4 pb-20 md:pb-0 max-w-2xl">
      <Link href={backHref}>
        <Button variant="ghost" size="sm" className="gap-1.5" data-testid="button-back-nutrition-plan">
          <ArrowLeft className="h-4 w-4" />{isTrainerOwner ? "Back to Client" : "Back to Nutrition"}
        </Button>
      </Link>

      <div>
        <h1 className="text-2xl font-bold" data-testid="text-nutrition-plan-detail-title">{plan.planName || "Nutrition Plan"}</h1>
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <Badge variant={plan.isActive ? "default" : "secondary"}>
            {plan.isActive ? "Active" : "Inactive"}
          </Badge>
          {plan.dailyCalories && <Badge variant="secondary">{plan.dailyCalories} kcal/day</Badge>}
          {plan.dailyProtein && <Badge variant="secondary">{plan.dailyProtein}g protein</Badge>}
          {plan.dailyCarbs && <Badge variant="secondary">{plan.dailyCarbs}g carbs</Badge>}
          {plan.dailyFats && <Badge variant="secondary">{plan.dailyFats}g fats</Badge>}
        </div>
        {isTrainerOwner && (
          <div className="flex items-center gap-2 mt-4 flex-wrap">
            <Link href={`/nutrition/plan/${plan.id}/edit`}>
              <Button variant="outline" size="sm" data-testid="button-edit-nutrition-plan">Edit Plan</Button>
            </Link>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" data-testid="button-delete-nutrition-plan">Delete Plan</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete nutrition plan?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will remove the nutrition plan and all of its meal templates for the linked client.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => deleteMutation.mutate()}
                    className="bg-destructive text-destructive-foreground"
                    data-testid="button-confirm-delete-nutrition-plan"
                  >
                    Delete Plan
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Daily Targets</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Calories</p>
            <p className="font-semibold">{plan.dailyCalories || 0}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Protein</p>
            <p className="font-semibold">{plan.dailyProtein || 0}g</p>
          </div>
          <div>
            <p className="text-muted-foreground">Carbs</p>
            <p className="font-semibold">{plan.dailyCarbs || 0}g</p>
          </div>
          <div>
            <p className="text-muted-foreground">Fats</p>
            <p className="font-semibold">{plan.dailyFats || 0}g</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Meal Templates</CardTitle>
        </CardHeader>
        <CardContent>
          {plan.meals && plan.meals.length > 0 ? (
            <div className="space-y-3">
              {plan.meals.map((meal: any) => (
                <div key={meal.id} className="flex items-start gap-3 py-2 border-b last:border-0">
                  <div className="rounded-md bg-primary/10 p-2 shrink-0">
                    <Utensils className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium">{meal.mealName || "Meal Template"}</p>
                      <Badge variant="secondary" className="text-[10px]">{meal.mealType}</Badge>
                    </div>
                    {meal.description && <p className="text-xs text-muted-foreground mt-1">{meal.description}</p>}
                    <p className="text-xs text-muted-foreground mt-1">
                      {meal.calories || 0} kcal &middot; P: {meal.protein || 0}g &middot; C: {meal.carbs || 0}g &middot; F: {meal.fats || 0}g
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-6">No meal templates configured yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
