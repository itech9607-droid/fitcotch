import { db } from "./db";
import { eq, and, desc, sql, gte, lte, asc } from "drizzle-orm";
import {
  users, userGoals, trainerClients, customExercises,
  workoutPlans, workoutDays, workoutExercises, workoutLogs, exerciseLogs,
  nutritionPlans, mealTemplates, nutritionLogs,
  bodyMeasurements, activityLogs, notificationSettings,
  type User, type InsertUser, type UserGoal, type InsertGoal,
  type TrainerClient, type CustomExercise, type InsertCustomExercise,
  type WorkoutPlan, type InsertWorkoutPlan, type WorkoutDay, type InsertWorkoutDay,
  type WorkoutExercise, type InsertWorkoutExercise,
  type WorkoutLog, type InsertWorkoutLog, type ExerciseLog, type InsertExerciseLog,
  type NutritionPlan, type InsertNutritionPlan,
  type MealTemplate, type InsertMealTemplate,
  type NutritionLog, type InsertNutritionLog,
  type BodyMeasurement, type InsertBodyMeasurement,
  type ActivityLog, type InsertActivityLog,
  type NotificationSetting, type InsertNotificationSetting,
} from "@shared/schema";

export interface IStorage {
  getUserById(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: { email: string; passwordHash: string; userType: string; fullName: string; gdprConsent: boolean }): Promise<User>;
  updateUser(id: number, data: Partial<User>): Promise<User | undefined>;
  deleteUser(id: number): Promise<void>;
  exportUserData(userId: number): Promise<any>;

  getGoalsByUser(userId: number): Promise<UserGoal[]>;
  createGoal(goal: any): Promise<UserGoal>;
  deleteGoalsByUser(userId: number): Promise<void>;

  getTrainerClients(trainerId: number): Promise<any[]>;
  getClientTrainer(clientId: number): Promise<TrainerClient | undefined>;
  connectTrainerClient(trainerId: number, clientId: number): Promise<TrainerClient>;
  getTrainerClientCount(trainerId: number): Promise<number>;

  getCustomExercises(trainerId: number): Promise<CustomExercise[]>;
  createCustomExercise(exercise: any): Promise<CustomExercise>;
  deleteCustomExercise(id: number): Promise<void>;

  getWorkoutPlans(userId: number): Promise<WorkoutPlan[]>;
  getWorkoutPlanById(id: number): Promise<any>;
  createWorkoutPlan(plan: any, days: any[]): Promise<WorkoutPlan>;

  getWorkoutLogs(userId: number): Promise<any[]>;
  createWorkoutLog(log: any, exerciseLogs: any[]): Promise<WorkoutLog>;

  getNutritionLogsByDate(userId: number, date: string): Promise<NutritionLog[]>;
  getNutritionSummaryByDate(userId: number, date: string): Promise<any>;
  createNutritionLog(log: any): Promise<NutritionLog>;

  getBodyMeasurements(userId: number): Promise<BodyMeasurement[]>;
  getLatestMeasurement(userId: number): Promise<BodyMeasurement | undefined>;
  createBodyMeasurement(m: any): Promise<BodyMeasurement>;

  getActivityLog(userId: number, date: string): Promise<ActivityLog | undefined>;
  upsertActivityLog(log: any): Promise<ActivityLog>;

  getNotificationSettings(userId: number): Promise<NotificationSetting | undefined>;
  upsertNotificationSettings(userId: number, settings: any): Promise<NotificationSetting>;

  getWeeklyReport(userId: number): Promise<any>;
  getMonthlyReport(userId: number): Promise<any>;
  getProgressData(userId: number): Promise<any>;

  getClientOverview(clientId: number): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  async getUserById(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return user;
  }

  async createUser(data: { email: string; passwordHash: string; userType: string; fullName: string; gdprConsent: boolean }): Promise<User> {
    const [user] = await db.insert(users).values({
      email: data.email,
      passwordHash: data.passwordHash,
      userType: data.userType as "trainer" | "client",
      fullName: data.fullName,
      gdprConsent: data.gdprConsent,
    }).returning();
    return user;
  }

  async updateUser(id: number, data: Partial<User>): Promise<User | undefined> {
    const { id: _, createdAt, ...updateData } = data as any;
    const [user] = await db.update(users).set(updateData).where(eq(users.id, id)).returning();
    return user;
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async exportUserData(userId: number): Promise<any> {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const goals = await db.select().from(userGoals).where(eq(userGoals.userId, userId));
    const wLogs = await db.select().from(workoutLogs).where(eq(workoutLogs.userId, userId));
    const nLogs = await db.select().from(nutritionLogs).where(eq(nutritionLogs.userId, userId));
    const measurements = await db.select().from(bodyMeasurements).where(eq(bodyMeasurements.userId, userId));
    const activity = await db.select().from(activityLogs).where(eq(activityLogs.userId, userId));

    const { passwordHash, ...safeUser } = user || {} as any;
    return { user: safeUser, goals, workoutLogs: wLogs, nutritionLogs: nLogs, bodyMeasurements: measurements, activityLogs: activity };
  }

  async getGoalsByUser(userId: number): Promise<UserGoal[]> {
    return db.select().from(userGoals).where(eq(userGoals.userId, userId)).orderBy(desc(userGoals.createdAt));
  }

  async createGoal(goal: any): Promise<UserGoal> {
    await db.delete(userGoals).where(eq(userGoals.userId, goal.userId));
    const [result] = await db.insert(userGoals).values(goal).returning();
    return result;
  }

  async deleteGoalsByUser(userId: number): Promise<void> {
    await db.delete(userGoals).where(eq(userGoals.userId, userId));
  }

  async getTrainerClients(trainerId: number): Promise<any[]> {
    const results = await db
      .select()
      .from(trainerClients)
      .where(eq(trainerClients.trainerId, trainerId))
      .orderBy(desc(trainerClients.joinedAt));

    const enriched = [];
    for (const tc of results) {
      const [client] = await db.select().from(users).where(eq(users.id, tc.clientId)).limit(1);
      enriched.push({ ...tc, client: client ? { id: client.id, email: client.email, fullName: client.fullName, age: client.age, gender: client.gender } : null });
    }
    return enriched;
  }

  async getClientTrainer(clientId: number): Promise<TrainerClient | undefined> {
    const [tc] = await db.select().from(trainerClients)
      .where(and(eq(trainerClients.clientId, clientId), eq(trainerClients.status, "active")))
      .limit(1);
    return tc;
  }

  async connectTrainerClient(trainerId: number, clientId: number): Promise<TrainerClient> {
    const [tc] = await db.insert(trainerClients).values({ trainerId, clientId, status: "active" }).returning();
    return tc;
  }

  async getTrainerClientCount(trainerId: number): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(trainerClients)
      .where(and(eq(trainerClients.trainerId, trainerId), eq(trainerClients.status, "active")));
    return Number(result[0]?.count || 0);
  }

  async getCustomExercises(trainerId: number): Promise<CustomExercise[]> {
    return db.select().from(customExercises).where(eq(customExercises.trainerId, trainerId)).orderBy(desc(customExercises.createdAt));
  }

  async createCustomExercise(exercise: any): Promise<CustomExercise> {
    const [result] = await db.insert(customExercises).values(exercise).returning();
    return result;
  }

  async deleteCustomExercise(id: number): Promise<void> {
    await db.delete(customExercises).where(eq(customExercises.id, id));
  }

  async getWorkoutPlans(userId: number): Promise<WorkoutPlan[]> {
    return db.select().from(workoutPlans)
      .where(eq(workoutPlans.creatorId, userId))
      .orderBy(desc(workoutPlans.createdAt));
  }

  async getWorkoutPlanById(id: number): Promise<any> {
    const [plan] = await db.select().from(workoutPlans).where(eq(workoutPlans.id, id)).limit(1);
    if (!plan) return null;

    const days = await db.select().from(workoutDays)
      .where(eq(workoutDays.planId, id))
      .orderBy(asc(workoutDays.dayNumber));

    const daysWithExercises = [];
    for (const day of days) {
      const exercises = await db.select().from(workoutExercises)
        .where(eq(workoutExercises.workoutDayId, day.id))
        .orderBy(asc(workoutExercises.exerciseOrder));
      daysWithExercises.push({ ...day, exercises });
    }

    return { ...plan, days: daysWithExercises };
  }

  async createWorkoutPlan(planData: any, daysData: any[]): Promise<WorkoutPlan> {
    const [plan] = await db.insert(workoutPlans).values({
      creatorId: planData.creatorId,
      clientId: planData.clientId || null,
      planName: planData.planName,
      description: planData.description || null,
      durationWeeks: planData.durationWeeks || null,
      daysPerWeek: planData.daysPerWeek || null,
    }).returning();

    for (const dayData of daysData) {
      const [day] = await db.insert(workoutDays).values({
        planId: plan.id,
        dayNumber: dayData.dayNumber,
        dayName: dayData.dayName || null,
      }).returning();

      if (dayData.exercises) {
        for (const ex of dayData.exercises) {
          await db.insert(workoutExercises).values({
            workoutDayId: day.id,
            exerciseSource: ex.exerciseSource || "exercisedb",
            exerciseId: ex.exerciseId || null,
            exerciseName: ex.exerciseName || null,
            exerciseOrder: ex.exerciseOrder || null,
            sets: ex.sets || null,
            reps: ex.reps || null,
            restSeconds: ex.restSeconds || null,
            notes: ex.notes || null,
          });
        }
      }
    }

    return plan;
  }

  async getWorkoutLogs(userId: number): Promise<any[]> {
    const logs = await db.select().from(workoutLogs)
      .where(eq(workoutLogs.userId, userId))
      .orderBy(desc(workoutLogs.completedAt));

    const enriched = [];
    for (const log of logs) {
      const eLogs = await db.select().from(exerciseLogs).where(eq(exerciseLogs.workoutLogId, log.id));
      enriched.push({ ...log, exerciseLogs: eLogs });
    }
    return enriched;
  }

  async createWorkoutLog(logData: any, exerciseLogData: any[]): Promise<WorkoutLog> {
    const [log] = await db.insert(workoutLogs).values({
      userId: logData.userId,
      workoutDayId: logData.workoutDayId || null,
      durationMinutes: logData.durationMinutes || null,
      notes: logData.notes || null,
    }).returning();

    for (const el of exerciseLogData) {
      await db.insert(exerciseLogs).values({
        workoutLogId: log.id,
        exerciseId: el.exerciseId || null,
        exerciseName: el.exerciseName || null,
        setNumber: el.setNumber || null,
        repsCompleted: el.repsCompleted || null,
        weightKg: el.weightKg ? String(el.weightKg) : null,
        completed: el.completed ?? true,
      });
    }

    return log;
  }

  async getNutritionLogsByDate(userId: number, date: string): Promise<NutritionLog[]> {
    return db.select().from(nutritionLogs)
      .where(and(eq(nutritionLogs.userId, userId), eq(nutritionLogs.logDate, date)))
      .orderBy(desc(nutritionLogs.loggedAt));
  }

  async getNutritionSummaryByDate(userId: number, date: string): Promise<any> {
    const logs = await this.getNutritionLogsByDate(userId, date);
    return {
      totalCalories: logs.reduce((s, l) => s + (l.calories || 0), 0),
      totalProtein: logs.reduce((s, l) => s + (l.protein || 0), 0),
      totalCarbs: logs.reduce((s, l) => s + (l.carbs || 0), 0),
      totalFats: logs.reduce((s, l) => s + (l.fats || 0), 0),
    };
  }

  async createNutritionLog(log: any): Promise<NutritionLog> {
    const [result] = await db.insert(nutritionLogs).values({
      userId: log.userId,
      logDate: log.logDate,
      mealType: log.mealType,
      foodName: log.foodName,
      portionSize: log.portionSize || null,
      calories: log.calories || null,
      protein: log.protein || null,
      carbs: log.carbs || null,
      fats: log.fats || null,
      imageUrl: log.imageUrl || null,
    }).returning();
    return result;
  }

  async getBodyMeasurements(userId: number): Promise<BodyMeasurement[]> {
    return db.select().from(bodyMeasurements)
      .where(eq(bodyMeasurements.userId, userId))
      .orderBy(desc(bodyMeasurements.measurementDate));
  }

  async getLatestMeasurement(userId: number): Promise<BodyMeasurement | undefined> {
    const [m] = await db.select().from(bodyMeasurements)
      .where(eq(bodyMeasurements.userId, userId))
      .orderBy(desc(bodyMeasurements.measurementDate))
      .limit(1);
    return m;
  }

  async createBodyMeasurement(m: any): Promise<BodyMeasurement> {
    const [result] = await db.insert(bodyMeasurements).values({
      userId: m.userId,
      measurementDate: m.measurementDate,
      weightKg: m.weightKg || null,
      bodyFatPercentage: m.bodyFatPercentage || null,
      chestCm: m.chestCm || null,
      waistCm: m.waistCm || null,
      hipsCm: m.hipsCm || null,
      armsCm: m.armsCm || null,
      thighsCm: m.thighsCm || null,
      notes: m.notes || null,
    }).returning();
    return result;
  }

  async getActivityLog(userId: number, date: string): Promise<ActivityLog | undefined> {
    const [log] = await db.select().from(activityLogs)
      .where(and(eq(activityLogs.userId, userId), eq(activityLogs.logDate, date)))
      .limit(1);
    return log;
  }

  async upsertActivityLog(log: any): Promise<ActivityLog> {
    const existing = await this.getActivityLog(log.userId, log.logDate);
    if (existing) {
      const [result] = await db.update(activityLogs).set({
        steps: log.steps,
        activeMinutes: log.activeMinutes,
        waterMl: log.waterMl,
        sleepHours: log.sleepHours ? String(log.sleepHours) : null,
        notes: log.notes || null,
      }).where(eq(activityLogs.id, existing.id)).returning();
      return result;
    }
    const [result] = await db.insert(activityLogs).values({
      userId: log.userId,
      logDate: log.logDate,
      steps: log.steps || 0,
      activeMinutes: log.activeMinutes || 0,
      waterMl: log.waterMl || 0,
      sleepHours: log.sleepHours ? String(log.sleepHours) : null,
      notes: log.notes || null,
    }).returning();
    return result;
  }

  async getNotificationSettings(userId: number): Promise<NotificationSetting | undefined> {
    const [settings] = await db.select().from(notificationSettings)
      .where(eq(notificationSettings.userId, userId))
      .limit(1);
    return settings;
  }

  async upsertNotificationSettings(userId: number, settings: any): Promise<NotificationSetting> {
    const existing = await this.getNotificationSettings(userId);
    if (existing) {
      const [result] = await db.update(notificationSettings).set(settings).where(eq(notificationSettings.userId, userId)).returning();
      return result;
    }
    const [result] = await db.insert(notificationSettings).values({ userId, ...settings }).returning();
    return result;
  }

  async getWeeklyReport(userId: number): Promise<any> {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekAgoStr = weekAgo.toISOString().split("T")[0];

    const logs = await db.select().from(workoutLogs)
      .where(and(eq(workoutLogs.userId, userId), gte(workoutLogs.completedAt, weekAgo)));

    const nLogs = await db.select().from(nutritionLogs)
      .where(and(eq(nutritionLogs.userId, userId), gte(nutritionLogs.logDate, weekAgoStr)));

    const measurements = await db.select().from(bodyMeasurements)
      .where(and(eq(bodyMeasurements.userId, userId), gte(bodyMeasurements.measurementDate, weekAgoStr)))
      .orderBy(asc(bodyMeasurements.measurementDate));

    const dailyCalMap: Record<string, number> = {};
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    for (const log of nLogs) {
      const d = new Date(log.logDate);
      const key = dayNames[d.getDay()];
      dailyCalMap[key] = (dailyCalMap[key] || 0) + (log.calories || 0);
    }

    const totalCalories = nLogs.reduce((s, l) => s + (l.calories || 0), 0);
    const avgCalories = nLogs.length > 0 ? totalCalories / 7 : 0;

    let weightChange: number | null = null;
    if (measurements.length >= 2) {
      const first = parseFloat(measurements[0].weightKg as string);
      const last = parseFloat(measurements[measurements.length - 1].weightKg as string);
      if (!isNaN(first) && !isNaN(last)) weightChange = last - first;
    }

    const goals = await db.select().from(userGoals).where(eq(userGoals.userId, userId)).limit(1);
    const goal = goals[0];
    let adherencePercent = 0;
    if (goal?.targetCalories && avgCalories > 0) {
      adherencePercent = Math.min(100, (avgCalories / goal.targetCalories) * 100);
    }

    return {
      workoutsCompleted: logs.length,
      avgCalories,
      weightChange,
      adherencePercent,
      dailyCalories: dayNames.map(day => ({ day, calories: dailyCalMap[day] || 0 })),
    };
  }

  async getMonthlyReport(userId: number): Promise<any> {
    const now = new Date();
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const monthAgoStr = monthAgo.toISOString().split("T")[0];

    const logs = await db.select().from(workoutLogs)
      .where(and(eq(workoutLogs.userId, userId), gte(workoutLogs.completedAt, monthAgo)));

    const nLogs = await db.select().from(nutritionLogs)
      .where(and(eq(nutritionLogs.userId, userId), gte(nutritionLogs.logDate, monthAgoStr)));

    const totalCalories = nLogs.reduce((s, l) => s + (l.calories || 0), 0);
    const avgCalories = nLogs.length > 0 ? totalCalories / 30 : 0;

    const measurements = await db.select().from(bodyMeasurements)
      .where(and(eq(bodyMeasurements.userId, userId), gte(bodyMeasurements.measurementDate, monthAgoStr)))
      .orderBy(asc(bodyMeasurements.measurementDate));

    let weightChange: number | null = null;
    if (measurements.length >= 2) {
      const first = parseFloat(measurements[0].weightKg as string);
      const last = parseFloat(measurements[measurements.length - 1].weightKg as string);
      if (!isNaN(first) && !isNaN(last)) weightChange = last - first;
    }

    const goals = await db.select().from(userGoals).where(eq(userGoals.userId, userId)).limit(1);
    const goal = goals[0];
    let adherencePercent = 0;
    if (goal?.targetCalories && avgCalories > 0) {
      adherencePercent = Math.min(100, (avgCalories / goal.targetCalories) * 100);
    }

    return {
      totalWorkouts: logs.length,
      avgCalories,
      weightChange,
      adherencePercent,
    };
  }

  async getProgressData(userId: number): Promise<any> {
    const measurements = await db.select().from(bodyMeasurements)
      .where(eq(bodyMeasurements.userId, userId))
      .orderBy(asc(bodyMeasurements.measurementDate))
      .limit(90);

    const nLogs = await db.select().from(nutritionLogs)
      .where(eq(nutritionLogs.userId, userId))
      .orderBy(asc(nutritionLogs.logDate));

    const weightOverTime = measurements
      .filter(m => m.weightKg)
      .map(m => {
        const d = new Date(m.measurementDate);
        return { date: `${d.getMonth() + 1}/${d.getDate()}`, weight: parseFloat(m.weightKg as string) };
      });

    const calByDate: Record<string, number> = {};
    for (const l of nLogs) {
      calByDate[l.logDate] = (calByDate[l.logDate] || 0) + (l.calories || 0);
    }
    const caloriesOverTime = Object.entries(calByDate).slice(-30).map(([date, calories]) => {
      const d = new Date(date);
      return { date: `${d.getMonth() + 1}/${d.getDate()}`, calories };
    });

    return { weightOverTime, caloriesOverTime };
  }

  async getClientOverview(clientId: number): Promise<any> {
    const [client] = await db.select().from(users).where(eq(users.id, clientId)).limit(1);
    if (!client) return null;

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekAgoStr = weekAgo.toISOString().split("T")[0];

    const wLogs = await db.select().from(workoutLogs)
      .where(and(eq(workoutLogs.userId, clientId), gte(workoutLogs.completedAt, weekAgo)))
      .orderBy(desc(workoutLogs.completedAt));

    const nLogs = await db.select().from(nutritionLogs)
      .where(and(eq(nutritionLogs.userId, clientId), gte(nutritionLogs.logDate, weekAgoStr)));

    const totalCalories = nLogs.reduce((s, l) => s + (l.calories || 0), 0);
    const avgCalories = nLogs.length > 0 ? totalCalories / 7 : 0;

    const latestM = await this.getLatestMeasurement(clientId);
    const measurements = await this.getBodyMeasurements(clientId);
    const goals = await this.getGoalsByUser(clientId);

    const { passwordHash, ...safeClient } = client as any;

    return {
      client: safeClient,
      weeklyWorkouts: wLogs.length,
      avgCalories,
      latestWeight: latestM?.weightKg ? parseFloat(latestM.weightKg as string) : null,
      goal: goals[0] || null,
      measurements: measurements.slice(0, 20),
      recentWorkouts: wLogs.slice(0, 5),
    };
  }
}

export const storage = new DatabaseStorage();
