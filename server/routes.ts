import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { exerciseLibrary } from "./exercises";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { registerSchema, loginSchema } from "@shared/schema";

const JWT_SECRET = process.env.SESSION_SECRET || (process.env.NODE_ENV === "production" ? "" : "fitcoach-dev-session-secret");
if (!JWT_SECRET) {
  throw new Error("SESSION_SECRET must be set in production");
}
const BCRYPT_ROUNDS = 10;
const JWT_EXPIRY = "24h";

interface JwtPayload {
  userId: number;
  email: string;
  userType: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

function createToken(user: { id: number; email: string; userType: string }): string {
  return jwt.sign({ userId: user.id, email: user.email, userType: user.userType }, JWT_SECRET, { expiresIn: JWT_EXPIRY });
}

function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace("Bearer ", "") || req.cookies?.token;
  if (!token) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

function trainerOnly(req: Request, res: Response, next: NextFunction) {
  if (req.user?.userType !== "trainer") {
    return res.status(403).json({ message: "Trainer access required" });
  }
  next();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const cookieParser = (await import("cookie-parser")).default;
  app.use(cookieParser());

  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const data = registerSchema.parse(req.body);
      const existing = await storage.getUserByEmail(data.email);
      if (existing) {
        return res.status(400).json({ message: "Email already registered" });
      }
      const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
      const user = await storage.createUser({
        email: data.email,
        passwordHash,
        userType: data.userType,
        fullName: data.fullName,
        gdprConsent: data.gdprConsent,
      });
      const token = createToken(user);
      res.cookie("token", token, { httpOnly: true, sameSite: "lax", maxAge: 24 * 60 * 60 * 1000 });
      const { passwordHash: _, ...safeUser } = user;
      res.json({ user: safeUser, token });
    } catch (err: any) {
      console.error("Registration error:", err);
      if (err.issues) {
        return res.status(400).json({ 
          message: err.issues[0]?.message || "Invalid data",
          details: err.issues
        });
      }
      res.status(500).json({ message: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const data = loginSchema.parse(req.body);
      const user = await storage.getUserByEmail(data.email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      const valid = await bcrypt.compare(data.password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      await storage.updateUser(user.id, { lastLogin: new Date() });
      const token = createToken(user);
      res.cookie("token", token, { httpOnly: true, sameSite: "lax", maxAge: 24 * 60 * 60 * 1000 });
      const { passwordHash: _, ...safeUser } = user;
      res.json({ user: safeUser, token });
    } catch (err: any) {
      if (err.issues) return res.status(400).json({ message: err.issues[0]?.message || "Invalid data" });
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (_req: Request, res: Response) => {
    res.clearCookie("token");
    res.json({ message: "Logged out" });
  });

  app.get("/api/auth/me", async (req: Request, res: Response) => {
    const token = req.headers.authorization?.replace("Bearer ", "") || req.cookies?.token;
    if (!token) return res.status(401).json({ message: "Not authenticated" });
    try {
      const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
      const user = await storage.getUserById(payload.userId);
      if (!user) return res.status(401).json({ message: "User not found" });
      const { passwordHash: _, ...safeUser } = user;
      res.json({ user: safeUser });
    } catch {
      res.status(401).json({ message: "Invalid token" });
    }
  });

  app.put("/api/users/profile", authMiddleware, async (req: Request, res: Response) => {
    try {
      const { fullName, age, gender, heightCm } = req.body;
      const updated = await storage.updateUser(req.user!.userId, {
        fullName, age: age ? Number(age) : undefined, gender, heightCm,
      } as any);
      if (!updated) return res.status(404).json({ message: "User not found" });
      const { passwordHash: _, ...safeUser } = updated;
      res.json(safeUser);
    } catch {
      res.status(500).json({ message: "Update failed" });
    }
  });

  app.get("/api/users/export-data", authMiddleware, async (req: Request, res: Response) => {
    const data = await storage.exportUserData(req.user!.userId);
    res.json(data);
  });

  app.delete("/api/users/account", authMiddleware, async (req: Request, res: Response) => {
    await storage.deleteUser(req.user!.userId);
    res.clearCookie("token");
    res.json({ message: "Account deleted" });
  });

  app.get("/api/goals", authMiddleware, async (req: Request, res: Response) => {
    const goals = await storage.getGoalsByUser(req.user!.userId);
    res.json(goals);
  });

  app.post("/api/goals", authMiddleware, async (req: Request, res: Response) => {
    try {
      const goal = await storage.createGoal({ ...req.body, userId: req.user!.userId });
      res.json(goal);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to save goals" });
    }
  });

  app.get("/api/trainer/clients", authMiddleware, trainerOnly, async (req: Request, res: Response) => {
    const clients = await storage.getTrainerClients(req.user!.userId);
    res.json(clients);
  });

  app.post("/api/trainer/clients/connect", authMiddleware, trainerOnly, async (req: Request, res: Response) => {
    try {
      const { email } = req.body;
      const client = await storage.getUserByEmail(email);
      if (!client || client.userType !== "client") {
        return res.status(404).json({ message: "Client not found" });
      }
      const count = await storage.getTrainerClientCount(req.user!.userId);
      if (count >= 10) {
        return res.status(400).json({ message: "Maximum 10 clients allowed" });
      }
      const tc = await storage.connectTrainerClient(req.user!.userId, client.id);
      res.json(tc);
    } catch (err: any) {
      if (err.code === "23505" || err.code === "ALREADY_CONNECTED") {
        return res.status(400).json({ message: "Client already connected" });
      }
      res.status(500).json({ message: "Failed to connect client" });
    }
  });

  app.delete("/api/trainer/clients/:id", authMiddleware, trainerOnly, async (req: Request, res: Response) => {
    const clientId = Number(req.params.id);
    const isLinked = await storage.isTrainerLinkedToClient(req.user!.userId, clientId);
    if (!isLinked) {
      return res.status(404).json({ message: "Client not found" });
    }

    await storage.disconnectTrainerClient(req.user!.userId, clientId);
    res.json({ message: "Client removed" });
  });

  app.get("/api/trainer/clients/:id/overview", authMiddleware, trainerOnly, async (req: Request, res: Response) => {
    const clientId = Number(req.params.id);
    const isLinked = await storage.isTrainerLinkedToClient(req.user!.userId, clientId);
    if (!isLinked) {
      return res.status(404).json({ message: "Client not found" });
    }

    const overview = await storage.getClientOverview(clientId);
    if (!overview) return res.status(404).json({ message: "Client not found" });
    res.json(overview);
  });

  app.get("/api/exercises/custom", authMiddleware, async (req: Request, res: Response) => {
    const exercises = await storage.getCustomExercises(req.user!.userId);
    res.json(exercises);
  });

  app.post("/api/exercises/custom", authMiddleware, trainerOnly, async (req: Request, res: Response) => {
    try {
      const exercise = await storage.createCustomExercise({ ...req.body, trainerId: req.user!.userId });
      res.json(exercise);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to create exercise" });
    }
  });

  app.put("/api/exercises/custom/:id", authMiddleware, trainerOnly, async (req: Request, res: Response) => {
    try {
      const exercise = await storage.updateCustomExercise(Number(req.params.id), req.user!.userId, req.body);
      if (!exercise) {
        return res.status(404).json({ message: "Exercise not found" });
      }
      res.json(exercise);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to update exercise" });
    }
  });

  app.delete("/api/exercises/custom/:id", authMiddleware, trainerOnly, async (req: Request, res: Response) => {
    await storage.deleteCustomExercise(Number(req.params.id), req.user!.userId);
    res.json({ message: "Deleted" });
  });

  app.get("/api/workouts/plans", authMiddleware, async (req: Request, res: Response) => {
    const plans = await storage.getWorkoutPlans(req.user!.userId, req.user!.userType as "trainer" | "client");
    res.json(plans);
  });

  app.get("/api/workouts/plans/:id", authMiddleware, async (req: Request, res: Response) => {
    const plan = await storage.getWorkoutPlanById(Number(req.params.id));
    if (!plan) return res.status(404).json({ message: "Plan not found" });

    const isTrainerOwner = req.user!.userType === "trainer" && plan.creatorId === req.user!.userId;
    const isClientOwner = req.user!.userType === "client" && plan.clientId === req.user!.userId;
    if (!isTrainerOwner && !isClientOwner) {
      return res.status(404).json({ message: "Plan not found" });
    }

    res.json(plan);
  });

  app.post("/api/workouts/plans", authMiddleware, async (req: Request, res: Response) => {
    try {
      const { days, ...planData } = req.body;
      if (req.user!.userType === "trainer") {
        if (!planData.clientId) {
          return res.status(400).json({ message: "Client is required" });
        }

        const client = await storage.getUserById(Number(planData.clientId));
        if (!client || client.userType !== "client") {
          return res.status(404).json({ message: "Client not found" });
        }

        const trainerClient = await storage.getTrainerClients(req.user!.userId);
        const isLinked = trainerClient.some(tc => tc.clientId === Number(planData.clientId) && tc.status === "active");
        if (!isLinked) {
          return res.status(403).json({ message: "Client is not linked to this trainer" });
        }
      }

      const plan = await storage.createWorkoutPlan(
        {
          ...planData,
          creatorId: req.user!.userId,
          clientId: planData.clientId ? Number(planData.clientId) : null,
        },
        days || []
      );
      res.json(plan);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to create plan" });
    }
  });

  app.put("/api/workouts/plans/:id", authMiddleware, trainerOnly, async (req: Request, res: Response) => {
    try {
      const { days, ...planData } = req.body;
      const existingPlan = await storage.getWorkoutPlanById(Number(req.params.id));
      if (!existingPlan || existingPlan.creatorId !== req.user!.userId) {
        return res.status(404).json({ message: "Plan not found" });
      }

      const targetClientId = planData.clientId ? Number(planData.clientId) : existingPlan.clientId;
      if (!targetClientId) {
        return res.status(400).json({ message: "Client is required" });
      }

      const trainerClients = await storage.getTrainerClients(req.user!.userId);
      const isLinked = trainerClients.some(tc => tc.clientId === targetClientId && tc.status === "active");
      if (!isLinked) {
        return res.status(403).json({ message: "Client is not linked to this trainer" });
      }

      const updatedPlan = await storage.updateWorkoutPlan(
        Number(req.params.id),
        req.user!.userId,
        {
          ...planData,
          clientId: targetClientId,
        },
        days || [],
      );

      if (!updatedPlan) {
        return res.status(404).json({ message: "Plan not found" });
      }

      res.json(updatedPlan);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to update plan" });
    }
  });

  app.delete("/api/workouts/plans/:id", authMiddleware, trainerOnly, async (req: Request, res: Response) => {
    await storage.deleteWorkoutPlan(Number(req.params.id), req.user!.userId);
    res.json({ message: "Deleted" });
  });

  app.get("/api/workouts/logs", authMiddleware, async (req: Request, res: Response) => {
    const logs = await storage.getWorkoutLogs(req.user!.userId);
    res.json(logs);
  });

  app.post("/api/workouts/logs", authMiddleware, async (req: Request, res: Response) => {
    try {
      const { exerciseLogs: eLogs, ...logData } = req.body;
      const log = await storage.createWorkoutLog(
        { ...logData, userId: req.user!.userId },
        eLogs || []
      );
      res.json(log);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to log workout" });
    }
  });

  app.get("/api/nutrition/logs", authMiddleware, async (req: Request, res: Response) => {
    const date = req.query.date as string || new Date().toISOString().split("T")[0];
    const logs = await storage.getNutritionLogsByDate(req.user!.userId, date);
    res.json(logs);
  });

  app.get("/api/nutrition/plans", authMiddleware, async (req: Request, res: Response) => {
    const plans = await storage.getNutritionPlans(req.user!.userId, req.user!.userType as "trainer" | "client");
    res.json(plans);
  });

  app.get("/api/nutrition/plans/:id", authMiddleware, async (req: Request, res: Response) => {
    const plan = await storage.getNutritionPlanById(Number(req.params.id));
    if (!plan) return res.status(404).json({ message: "Nutrition plan not found" });

    const isTrainerOwner = req.user!.userType === "trainer" && plan.creatorId === req.user!.userId;
    const isClientOwner = req.user!.userType === "client" && plan.clientId === req.user!.userId;
    if (!isTrainerOwner && !isClientOwner) {
      return res.status(404).json({ message: "Nutrition plan not found" });
    }

    res.json(plan);
  });

  app.post("/api/nutrition/plans", authMiddleware, trainerOnly, async (req: Request, res: Response) => {
    try {
      const { meals, ...planData } = req.body;
      if (!planData.clientId) {
        return res.status(400).json({ message: "Client is required" });
      }

      const client = await storage.getUserById(Number(planData.clientId));
      if (!client || client.userType !== "client") {
        return res.status(404).json({ message: "Client not found" });
      }

      const trainerClient = await storage.getTrainerClients(req.user!.userId);
      const isLinked = trainerClient.some(tc => tc.clientId === Number(planData.clientId) && tc.status === "active");
      if (!isLinked) {
        return res.status(403).json({ message: "Client is not linked to this trainer" });
      }

      const plan = await storage.createNutritionPlan(
        { ...planData, creatorId: req.user!.userId, clientId: Number(planData.clientId) },
        meals || []
      );
      res.json(plan);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to create nutrition plan" });
    }
  });

  app.put("/api/nutrition/plans/:id", authMiddleware, trainerOnly, async (req: Request, res: Response) => {
    try {
      const planId = Number(req.params.id);
      const existingPlan = await storage.getNutritionPlanById(planId);
      if (!existingPlan || existingPlan.creatorId !== req.user!.userId) {
        return res.status(404).json({ message: "Nutrition plan not found" });
      }

      const { meals, ...planData } = req.body;
      const targetClientId = Number(planData.clientId || existingPlan.clientId);
      if (!targetClientId) {
        return res.status(400).json({ message: "Client is required" });
      }

      const client = await storage.getUserById(targetClientId);
      if (!client || client.userType !== "client") {
        return res.status(404).json({ message: "Client not found" });
      }

      const trainerClient = await storage.getTrainerClients(req.user!.userId);
      const isLinked = trainerClient.some(tc => tc.clientId === targetClientId && tc.status === "active");
      if (!isLinked) {
        return res.status(403).json({ message: "Client is not linked to this trainer" });
      }

      const updatedPlan = await storage.updateNutritionPlan(
        planId,
        req.user!.userId,
        { ...planData, clientId: targetClientId },
        meals || []
      );

      if (!updatedPlan) {
        return res.status(404).json({ message: "Nutrition plan not found" });
      }

      res.json(updatedPlan);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to update nutrition plan" });
    }
  });

  app.delete("/api/nutrition/plans/:id", authMiddleware, trainerOnly, async (req: Request, res: Response) => {
    const planId = Number(req.params.id);
    const existingPlan = await storage.getNutritionPlanById(planId);
    if (!existingPlan || existingPlan.creatorId !== req.user!.userId) {
      return res.status(404).json({ message: "Nutrition plan not found" });
    }

    await storage.deleteNutritionPlan(planId, req.user!.userId);
    res.json({ success: true });
  });

  app.get("/api/nutrition/logs/summary/:date", authMiddleware, async (req: Request, res: Response) => {
    const summary = await storage.getNutritionSummaryByDate(req.user!.userId, req.params.date as string);
    res.json(summary);
  });

  app.post("/api/nutrition/logs", authMiddleware, async (req: Request, res: Response) => {
    try {
      const log = await storage.createNutritionLog({ ...req.body, userId: req.user!.userId });
      res.json(log);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to log meal" });
    }
  });

  app.get("/api/measurements", authMiddleware, async (req: Request, res: Response) => {
    const measurements = await storage.getBodyMeasurements(req.user!.userId);
    res.json(measurements);
  });

  app.get("/api/measurements/latest", authMiddleware, async (req: Request, res: Response) => {
    const measurement = await storage.getLatestMeasurement(req.user!.userId);
    res.json(measurement || null);
  });

  app.post("/api/measurements", authMiddleware, async (req: Request, res: Response) => {
    try {
      const m = await storage.createBodyMeasurement({ ...req.body, userId: req.user!.userId });
      res.json(m);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to save measurement" });
    }
  });

  app.get("/api/activity/:date", authMiddleware, async (req: Request, res: Response) => {
    const log = await storage.getActivityLog(req.user!.userId, req.params.date as string);
    res.json(log || null);
  });

  app.post("/api/activity", authMiddleware, async (req: Request, res: Response) => {
    try {
      const log = await storage.upsertActivityLog({ ...req.body, userId: req.user!.userId });
      res.json(log);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to save activity" });
    }
  });

  app.get("/api/notifications/settings", authMiddleware, async (req: Request, res: Response) => {
    const settings = await storage.getNotificationSettings(req.user!.userId);
    res.json(settings || {});
  });

  app.put("/api/notifications/settings", authMiddleware, async (req: Request, res: Response) => {
    const settings = await storage.upsertNotificationSettings(req.user!.userId, req.body);
    res.json(settings);
  });

  app.get("/api/reports/weekly", authMiddleware, async (req: Request, res: Response) => {
    const report = await storage.getWeeklyReport(req.user!.userId);
    res.json(report);
  });

  app.get("/api/reports/monthly", authMiddleware, async (req: Request, res: Response) => {
    const report = await storage.getMonthlyReport(req.user!.userId);
    res.json(report);
  });

  app.get("/api/reports/progress", authMiddleware, async (req: Request, res: Response) => {
    const data = await storage.getProgressData(req.user!.userId);
    res.json(data);
  });

  app.get("/api/exercises/library", authMiddleware, async (req: Request, res: Response) => {
    const custom = await storage.getCustomExercises(req.user!.userId);
    const normalizedCustom = custom.map((exercise) => ({
      id: String(exercise.id),
      source: "custom" as const,
      name: exercise.name,
      category: exercise.category,
      primaryMuscles: exercise.muscleGroups
        ? exercise.muscleGroups.split(",").map((m) => m.trim()).filter(Boolean)
        : [],
      equipment: exercise.equipment || "",
      instructions: exercise.instructions
        ? exercise.instructions.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
        : [],
      images: exercise.imageUrl ? [exercise.imageUrl] : [],
      videoUrl: exercise.videoUrl || "",
      description: exercise.description || "",
    }));

    res.json([
      ...exerciseLibrary.map((exercise) => ({ ...exercise, source: "exercisedb" as const })),
      ...normalizedCustom,
    ]);
  });

  app.get("/api/nutrition/logs/:date", authMiddleware, async (req: Request, res: Response) => {
    const logs = await storage.getNutritionLogsByDate(req.user!.userId, req.params.date as string);
    res.json(logs);
  });

  app.get("/api/dashboard", authMiddleware, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.userId;
      if (req.user!.userType === "trainer") {
        const trainerDashboard = await storage.getTrainerDashboard(userId);
        return res.json({
          role: "trainer",
          ...trainerDashboard,
        });
      }

      const today = new Date().toISOString().split("T")[0];
      const goals = await storage.getGoalsByUser(userId);
      const todaySummary = await storage.getNutritionSummaryByDate(userId, today);
      const latestMeasurement = await storage.getLatestMeasurement(userId);
      const activityToday = await storage.getActivityLog(userId, today);
      const plans = await storage.getWorkoutPlans(userId, req.user!.userType as "trainer" | "client");
      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      let weeklyWorkouts = 0;
      try {
        const logs = await storage.getWorkoutLogs(userId);
        weeklyWorkouts = logs.filter(l => l.completedAt && new Date(l.completedAt) >= weekAgo).length;
      } catch {}

      res.json({
        role: "client",
        goal: goals[0] || null,
        todayNutrition: todaySummary,
        latestWeight: latestMeasurement?.weightKg ? parseFloat(latestMeasurement.weightKg as string) : null,
        todayActivity: activityToday,
        activePlan: plans.find(p => p.isActive) || null,
        weeklyWorkouts,
      });
    } catch (err: any) {
      res.status(500).json({ message: "Failed to load dashboard" });
    }
  });

  app.get("/api/food/search", authMiddleware, async (req: Request, res: Response) => {
    try {
      const query = req.query.q as string;
      if (!query || query.length < 2) {
        return res.json({ products: [] });
      }
      const url = `https://world.openfoodfacts.net/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=15&fields=product_name,brands,nutriments,serving_size,code`;
      const response = await fetch(url, {
        headers: { "User-Agent": "FitCoach/1.0 (fitness coaching app)" },
      });
      const data = await response.json();
      const products = (data.products || [])
        .filter((p: any) => p.product_name)
        .map((p: any) => ({
          name: p.product_name,
          brand: p.brands || "",
          barcode: p.code || "",
          servingSize: p.serving_size || "",
          calories: Math.round(p.nutriments?.["energy-kcal_100g"] || p.nutriments?.["energy-kcal"] || 0),
          protein: Math.round((p.nutriments?.proteins_100g || 0) * 10) / 10,
          carbs: Math.round((p.nutriments?.carbohydrates_100g || 0) * 10) / 10,
          fats: Math.round((p.nutriments?.fat_100g || 0) * 10) / 10,
        }));
      res.json({ products });
    } catch (error) {
      res.json({ products: [] });
    }
  });

  app.get("/api/food/barcode/:code", authMiddleware, async (req: Request, res: Response) => {
    try {
      const { code } = req.params;
      const url = `https://world.openfoodfacts.net/api/v2/product/${code}?fields=product_name,brands,nutriments,serving_size,code`;
      const response = await fetch(url, {
        headers: { "User-Agent": "FitCoach/1.0 (fitness coaching app)" },
      });
      const data = await response.json();
      if (data.status === 1 && data.product) {
        const p = data.product;
        res.json({
          found: true,
          product: {
            name: p.product_name || "Unknown Product",
            brand: p.brands || "",
            barcode: p.code || code,
            servingSize: p.serving_size || "100g",
            calories: Math.round(p.nutriments?.["energy-kcal_100g"] || p.nutriments?.["energy-kcal"] || 0),
            protein: Math.round((p.nutriments?.proteins_100g || 0) * 10) / 10,
            carbs: Math.round((p.nutriments?.carbohydrates_100g || 0) * 10) / 10,
            fats: Math.round((p.nutriments?.fat_100g || 0) * 10) / 10,
          },
        });
      } else {
        res.json({ found: false });
      }
    } catch (error) {
      res.json({ found: false });
    }
  });

  return httpServer;
}
