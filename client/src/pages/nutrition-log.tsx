import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, Clock, Utensils, Search, ScanBarcode, Camera,
  X, ChevronRight, Sparkles, ArrowLeft
} from "lucide-react";
import { format } from "date-fns";

interface FoodProduct {
  name: string;
  brand: string;
  barcode: string;
  servingSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

interface NutritionBaseline {
  portionSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

const QUICK_FOODS = [
  { name: "Grilled Chicken Breast", portion: "150g", calories: 248, protein: 46, carbs: 0, fats: 5 },
  { name: "Brown Rice", portion: "1 cup (195g)", calories: 216, protein: 5, carbs: 45, fats: 2 },
  { name: "Greek Yogurt", portion: "200g", calories: 130, protein: 20, carbs: 8, fats: 3 },
  { name: "Banana", portion: "1 medium", calories: 105, protein: 1, carbs: 27, fats: 0 },
  { name: "Eggs (2)", portion: "2 large", calories: 143, protein: 13, carbs: 1, fats: 10 },
  { name: "Oatmeal", portion: "1 cup cooked", calories: 154, protein: 5, carbs: 27, fats: 3 },
  { name: "Salmon Fillet", portion: "150g", calories: 280, protein: 35, carbs: 0, fats: 15 },
  { name: "Mixed Salad", portion: "1 bowl", calories: 50, protein: 3, carbs: 8, fats: 1 },
  { name: "Whey Protein Shake", portion: "1 scoop", calories: 120, protein: 24, carbs: 3, fats: 1 },
  { name: "Peanut Butter Toast", portion: "1 slice + 2 tbsp", calories: 290, protein: 10, carbs: 20, fats: 18 },
  { name: "Avocado", portion: "1/2 medium", calories: 120, protein: 1, carbs: 6, fats: 11 },
  { name: "Tuna Can", portion: "1 can (140g)", calories: 180, protein: 40, carbs: 0, fats: 2 },
];

function BarcodeScanner({ onResult, onClose }: { onResult: (code: string) => void; onClose: () => void }) {
  const scannerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let html5QrCode: any = null;
    let mounted = true;
    let stoppingPromise: Promise<unknown> | null = null;
    let scannerRunning = false;

    const stopScanner = async () => {
      if (!scannerRef.current || !scannerRunning) return;
      if (!stoppingPromise) {
        stoppingPromise = scannerRef.current
          .stop()
          .catch(() => {})
          .finally(() => {
            scannerRunning = false;
            stoppingPromise = null;
            scannerRef.current = null;
          });
      }
      await stoppingPromise;
    };

    async function startScanner() {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (!mounted || !containerRef.current) return;
        html5QrCode = new Html5Qrcode("barcode-reader");
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 280, height: 150 },
            aspectRatio: 1.5,
          },
          (decodedText: string) => {
            stopScanner().finally(() => onResult(decodedText));
          },
          () => {}
        );
        scannerRunning = true;
      } catch (err: any) {
        if (mounted) {
          setError(err?.message || "Camera access denied. Please allow camera permissions.");
        }
      }
    }

    startScanner();

    return () => {
      mounted = false;
      void stopScanner();
    };
  }, [onResult]);

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center">
      <div className="w-full max-w-md px-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-semibold text-lg">Scan Barcode</h3>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-white" data-testid="button-close-scanner">
            <X className="h-5 w-5" />
          </Button>
        </div>
        {error ? (
          <Card>
            <CardContent className="p-6 text-center space-y-3">
              <ScanBarcode className="h-10 w-10 text-muted-foreground mx-auto" />
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button variant="outline" onClick={onClose} data-testid="button-scanner-error-close">Close</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            <div
              id="barcode-reader"
              ref={containerRef}
              className="rounded-lg overflow-hidden"
            />
            <p className="text-white/70 text-center text-sm">
              Point your camera at a product barcode
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function FoodSearchPanel({ onSelect, onClose }: { onSelect: (product: FoodProduct) => void; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<FoodProduct[]>([]);
  const timerRef = useRef<NodeJS.Timeout>();

  const handleSearch = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const res = await fetch(`/api/food/search?q=${encodeURIComponent(q)}`, { credentials: "include" });
      const data = await res.json();
      setResults(data.products || []);
    } catch {
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setDebouncedQuery(query);
      handleSearch(query);
    }, 400);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [query, handleSearch]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={onClose} data-testid="button-close-search">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search foods... e.g., oat milk, chicken"
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="pl-9"
            autoFocus
            data-testid="input-food-search"
          />
        </div>
      </div>

      {isSearching && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="ml-2 text-sm text-muted-foreground">Searching...</span>
        </div>
      )}

      {!isSearching && results.length > 0 && (
        <div className="space-y-1.5 max-h-[400px] overflow-y-auto">
          {results.map((product, i) => (
            <Card
              key={`${product.barcode || i}`}
              className="hover-elevate cursor-pointer"
              onClick={() => onSelect(product)}
              data-testid={`food-result-${i}`}
            >
              <CardContent className="p-3 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{product.name}</p>
                  {product.brand && (
                    <p className="text-xs text-muted-foreground truncate">{product.brand}</p>
                  )}
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary" className="text-xs">{product.calories} kcal</Badge>
                    <span className="text-xs text-muted-foreground">
                      P:{product.protein}g C:{product.carbs}g F:{product.fats}g
                    </span>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!isSearching && debouncedQuery.length >= 2 && results.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <Search className="h-8 w-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No results for "{debouncedQuery}"</p>
          <p className="text-xs mt-1">Try a different search term or add manually</p>
        </div>
      )}

      {query.length < 2 && (
        <div className="text-center py-8 text-muted-foreground">
          <Search className="h-8 w-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">Search our food database</p>
          <p className="text-xs mt-1">Over 3 million products with nutrition info</p>
        </div>
      )}
    </div>
  );
}

export default function NutritionLogPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const today = format(new Date(), "yyyy-MM-dd");

  const [activeMode, setActiveMode] = useState<"default" | "search" | "scanner">("default");
  const [nutritionBaseline, setNutritionBaseline] = useState<NutritionBaseline | null>(null);
  const [form, setForm] = useState({
    logDate: today,
    mealType: "lunch" as "breakfast" | "lunch" | "dinner" | "snack",
    foodName: "",
    portionSize: "",
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
  });

  const { data: recentLogs } = useQuery<any[]>({
    queryKey: ["/api/nutrition/logs", today],
  });

  const { data: goals } = useQuery<any[]>({
    queryKey: ["/api/goals"],
  });

  const { data: todaySummary } = useQuery<any>({
    queryKey: ["/api/nutrition/logs/summary", today],
  });

  const goal = goals?.[0];
  const calorieTarget = goal?.targetCalories || 2000;
  const currentCalories = todaySummary?.totalCalories || 0;
  const formIsValid =
    !!form.foodName.trim() &&
    form.calories >= 0 && form.calories <= 10000 &&
    form.protein >= 0 && form.protein <= 1000 &&
    form.carbs >= 0 && form.carbs <= 1000 &&
    form.fats >= 0 && form.fats <= 1000;

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        ...form,
        userId: user!.id,
        calories: Math.round(form.calories),
        protein: Math.round(form.protein),
        carbs: Math.round(form.carbs),
        fats: Math.round(form.fats),
      };
      const res = await apiRequest("POST", "/api/nutrition/logs", payload);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/nutrition/logs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/nutrition/logs/summary"] });
      const remaining = Math.max(0, calorieTarget - currentCalories - form.calories);
      toast({
        title: "Meal logged!",
        description: remaining > 0 ? `${remaining} kcal remaining for today` : "You've reached your calorie goal!",
      });
      setLocation("/nutrition");
    },
    onError: () => {
      toast({ title: "Failed to log meal", variant: "destructive" });
    },
  });

  const parsePortionValue = useCallback((value: string) => {
    const normalized = value.trim().toLowerCase();
    const match = normalized.match(/(\d+(?:\.\d+)?)/);
    if (!match) return null;
    return Number(match[1]);
  }, []);

  const recalculateFromBaseline = useCallback((nextPortion: string) => {
    if (!nutritionBaseline) return;
    const baselineValue = parsePortionValue(nutritionBaseline.portionSize);
    const nextValue = parsePortionValue(nextPortion);

    if (!baselineValue || !nextValue || baselineValue <= 0 || nextValue <= 0) {
      setForm((current) => ({
        ...current,
        portionSize: nextPortion,
      }));
      return;
    }

    const ratio = nextValue / baselineValue;
    setForm((current) => ({
      ...current,
      portionSize: nextPortion,
      calories: Math.round(nutritionBaseline.calories * ratio),
      protein: Math.round(nutritionBaseline.protein * ratio),
      carbs: Math.round(nutritionBaseline.carbs * ratio),
      fats: Math.round(nutritionBaseline.fats * ratio),
    }));
  }, [nutritionBaseline, parsePortionValue]);

  const applyProduct = (product: FoodProduct) => {
    const baseline = {
      portionSize: product.servingSize || "100g",
      calories: Math.round(product.calories),
      protein: Math.round(product.protein),
      carbs: Math.round(product.carbs),
      fats: Math.round(product.fats),
    };
    setNutritionBaseline(baseline);
    setForm(f => ({
      ...f,
      foodName: product.brand ? `${product.name} (${product.brand})` : product.name,
      ...baseline,
    }));
    setActiveMode("default");
    toast({ title: "Food selected", description: product.name });
  };

  const applyQuickFood = (food: typeof QUICK_FOODS[0]) => {
    setNutritionBaseline({
      portionSize: food.portion,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fats: food.fats,
    });
    setForm(f => ({
      ...f,
      foodName: food.name,
      portionSize: food.portion,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fats: food.fats,
    }));
  };

  const applyRecentMeal = (log: any) => {
    setNutritionBaseline({
      portionSize: log.portionSize || "",
      calories: log.calories || 0,
      protein: log.protein || 0,
      carbs: log.carbs || 0,
      fats: log.fats || 0,
    });
    setForm(f => ({
      ...f,
      foodName: log.foodName || "",
      portionSize: log.portionSize || "",
      calories: log.calories || 0,
      protein: log.protein || 0,
      carbs: log.carbs || 0,
      fats: log.fats || 0,
      mealType: log.mealType || "lunch",
    }));
  };

  const handleBarcodeResult = async (code: string) => {
    setActiveMode("default");
    toast({ title: "Barcode scanned", description: `Looking up ${code}...` });
    try {
      const res = await fetch(`/api/food/barcode/${code}`, { credentials: "include" });
      const data = await res.json();
      if (data.found && data.product) {
        applyProduct(data.product);
      } else {
        toast({ title: "Product not found", description: "Try searching by name instead", variant: "destructive" });
      }
    } catch {
      toast({ title: "Lookup failed", description: "Try searching by name instead", variant: "destructive" });
    }
  };

  if (activeMode === "scanner") {
    return <BarcodeScanner onResult={handleBarcodeResult} onClose={() => setActiveMode("default")} />;
  }

  return (
    <div className="space-y-4 pb-24 md:pb-0 max-w-lg">
      <h1 className="text-2xl font-bold" data-testid="text-log-meal-title">Log Meal</h1>

      <div className="grid grid-cols-3 gap-2">
        <Button
          variant="outline"
          className="flex flex-col items-center gap-1.5 h-auto py-3"
          onClick={() => setActiveMode("search")}
          data-testid="button-food-search"
        >
          <Search className="h-5 w-5 text-primary" />
          <span className="text-xs">Search Food</span>
        </Button>
        <Button
          variant="outline"
          className="flex flex-col items-center gap-1.5 h-auto py-3"
          onClick={() => setActiveMode("scanner")}
          data-testid="button-barcode-scan"
        >
          <ScanBarcode className="h-5 w-5 text-primary" />
          <span className="text-xs">Scan Barcode</span>
        </Button>
        <Button
          variant="outline"
          className="flex flex-col items-center gap-1.5 h-auto py-3 relative"
          disabled
          data-testid="button-ai-recognize"
        >
          <Camera className="h-5 w-5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">AI Recognize</span>
          <Badge variant="secondary" className="absolute -top-1.5 -right-1.5 text-[10px] px-1.5 py-0">
            <Sparkles className="h-2.5 w-2.5 mr-0.5" />
            Soon
          </Badge>
        </Button>
      </div>

      {activeMode === "search" && (
        <Card>
          <CardContent className="p-4">
            <FoodSearchPanel onSelect={applyProduct} onClose={() => setActiveMode("default")} />
          </CardContent>
        </Card>
      )}

      {activeMode === "default" && (
        <>
          {recentLogs && recentLogs.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" /> Recent Meals — tap to re-log
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                {recentLogs.slice(0, 6).map((log: any) => (
                  <Button
                    key={log.id}
                    variant="outline"
                    size="sm"
                    onClick={() => applyRecentMeal(log)}
                    data-testid={`button-recent-meal-${log.id}`}
                  >
                    {log.foodName}
                  </Button>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Utensils className="h-3.5 w-3.5" /> Quick Add — common foods
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              {QUICK_FOODS.slice(0, 8).map(food => (
                <Button
                  key={food.name}
                  variant="secondary"
                  size="sm"
                  onClick={() => applyQuickFood(food)}
                  data-testid={`button-quick-food-${food.name.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  {food.name}
                </Button>
              ))}
            </CardContent>
          </Card>
        </>
      )}

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={form.logDate} onChange={e => setForm(f => ({ ...f, logDate: e.target.value }))} data-testid="input-meal-date" />
            </div>
            <div className="space-y-1.5">
              <Label>Meal Type</Label>
              <Select value={form.mealType} onValueChange={(v: any) => setForm(f => ({ ...f, mealType: v }))}>
                <SelectTrigger data-testid="select-meal-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="breakfast">Breakfast</SelectItem>
                  <SelectItem value="lunch">Lunch</SelectItem>
                  <SelectItem value="dinner">Dinner</SelectItem>
                  <SelectItem value="snack">Snack</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Food Name</Label>
            <Input placeholder="e.g., Grilled chicken breast" value={form.foodName} onChange={e => setForm(f => ({ ...f, foodName: e.target.value }))} data-testid="input-food-name" />
          </div>

          <div className="space-y-1.5">
            <Label>Portion Size</Label>
              <Input
                placeholder="e.g., 200g, 1 cup"
                value={form.portionSize}
              onChange={e => {
                const nextPortion = e.target.value;
                if (nutritionBaseline) {
                  recalculateFromBaseline(nextPortion);
                  return;
                }
                setForm(f => ({ ...f, portionSize: nextPortion }));
              }}
              data-testid="input-portion-size"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Calories (kcal)</Label>
              <Input type="number" min={0} max={10000} value={form.calories} onChange={e => setForm(f => ({ ...f, calories: Number(e.target.value) }))} data-testid="input-calories" />
            </div>
            <div className="space-y-1.5">
              <Label>Protein (g)</Label>
              <Input type="number" min={0} max={1000} value={form.protein} onChange={e => setForm(f => ({ ...f, protein: Number(e.target.value) }))} data-testid="input-protein" />
            </div>
            <div className="space-y-1.5">
              <Label>Carbs (g)</Label>
              <Input type="number" min={0} max={1000} value={form.carbs} onChange={e => setForm(f => ({ ...f, carbs: Number(e.target.value) }))} data-testid="input-carbs" />
            </div>
            <div className="space-y-1.5">
              <Label>Fats (g)</Label>
              <Input type="number" min={0} max={1000} value={form.fats} onChange={e => setForm(f => ({ ...f, fats: Number(e.target.value) }))} data-testid="input-fats" />
            </div>
          </div>

          {form.calories > 0 && (
            <div className="bg-muted/50 rounded-md p-3 text-center">
              <p className="text-xs text-muted-foreground">
                After this meal: <span className="font-medium text-foreground">{currentCalories + form.calories}</span> / {calorieTarget} kcal
                {calorieTarget - currentCalories - form.calories > 0 && (
                  <span> &middot; {calorieTarget - currentCalories - form.calories} remaining</span>
                )}
              </p>
            </div>
          )}

          <Button
            onClick={() => mutation.mutate()}
            disabled={!formIsValid || mutation.isPending}
            className="w-full"
            data-testid="button-save-meal"
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Meal"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
