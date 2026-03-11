import { db } from "./db";
import { eq, and, desc, sql, gte, lte, asc, isNotNull, inArray } from "drizzle-orm";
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
  disconnectTrainerClient(trainerId: number, clientId: number): Promise<void>;
  getTrainerClientCount(trainerId: number): Promise<number>;
  isTrainerLinkedToClient(trainerId: number, clientId: number): Promise<boolean>;

  getCustomExercises(trainerId: number): Promise<CustomExercise[]>;
  createCustomExercise(exercise: any): Promise<CustomExercise>;
  updateCustomExercise(id: number, trainerId: number, exercise: any): Promise<CustomExercise | undefined>;
  deleteCustomExercise(id: number, trainerId: number): Promise<void>;

  getWorkoutPlans(userId: number, userType: "trainer" | "client"): Promise<WorkoutPlan[]>;
  getWorkoutPlanById(id: number): Promise<any>;
  createWorkoutPlan(plan: any, days: any[]): Promise<WorkoutPlan>;
  updateWorkoutPlan(id: number, trainerId: number, plan: any, days: any[]): Promise<WorkoutPlan | undefined>;
  deleteWorkoutPlan(id: number, trainerId: number): Promise<void>;

  getWorkoutLogs(userId: number): Promise<any[]>;
  createWorkoutLog(log: any, exerciseLogs: any[]): Promise<WorkoutLog>;

  getNutritionLogsByDate(userId: number, date: string): Promise<NutritionLog[]>;
  getNutritionSummaryByDate(userId: number, date: string): Promise<any>;
  createNutritionLog(log: any): Promise<NutritionLog>;
  getNutritionPlans(userId: number, userType: "trainer" | "client"): Promise<NutritionPlan[]>;
  getNutritionPlanById(id: number): Promise<any>;
  createNutritionPlan(plan: any, meals: any[]): Promise<NutritionPlan>;
  updateNutritionPlan(id: number, trainerId: number, plan: any, meals: any[]): Promise<NutritionPlan | undefined>;
  deleteNutritionPlan(id: number, trainerId: number): Promise<void>;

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

  getTrainerDashboard(trainerId: number): Promise<any>;
  getClientOverview(clientId: number): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  private async getClientSummaryMap(clientIds: number[]) {
    if (clientIds.length === 0) {
      return new Map<number, {
        client: { id: number; email: string; fullName: string; age: number | null; gender: string | null } | null;
        currentWeight: number | null;
        weeklyWorkouts: number;
        avgCalories: number;
        goal: string;
      }>();
    }

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekAgoStr = weekAgo.toISOString().split("T")[0];

    const [clientRows, goalRows, measurementRows, workoutCountRows, nutritionRows] = await Promise.all([
      db.select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        age: users.age,
        gender: users.gender,
      }).from(users).where(inArray(users.id, clientIds)),
      db.select({
        userId: userGoals.userId,
        goalType: userGoals.goalType,
        createdAt: userGoals.createdAt,
      }).from(userGoals).where(inArray(userGoals.userId, clientIds)).orderBy(desc(userGoals.createdAt)),
      db.select({
        userId: bodyMeasurements.userId,
        weightKg: bodyMeasurements.weightKg,
        measurementDate: bodyMeasurements.measurementDate,
      }).from(bodyMeasurements)
        .where(inArray(bodyMeasurements.userId, clientIds))
        .orderBy(desc(bodyMeasurements.measurementDate), desc(bodyMeasurements.id)),
      db.select({
        userId: workoutLogs.userId,
        count: sql<number>`count(*)`,
      }).from(workoutLogs)
        .where(and(inArray(workoutLogs.userId, clientIds), gte(workoutLogs.completedAt, weekAgo)))
        .groupBy(workoutLogs.userId),
      db.select({
        userId: nutritionLogs.userId,
        calories: nutritionLogs.calories,
      }).from(nutritionLogs)
        .where(and(inArray(nutritionLogs.userId, clientIds), gte(nutritionLogs.logDate, weekAgoStr))),
    ]);

    const latestGoalByUser = new Map<number, string>();
    for (const row of goalRows) {
      if (!latestGoalByUser.has(row.userId)) {
        latestGoalByUser.set(row.userId, row.goalType.replace("_", " "));
      }
    }

    const latestWeightByUser = new Map<number, number | null>();
    for (const row of measurementRows) {
      if (!latestWeightByUser.has(row.userId)) {
        latestWeightByUser.set(row.userId, row.weightKg ? parseFloat(row.weightKg as string) : null);
      }
    }

    // Fallback: if no body measurement, use currentWeight from goals
    const goalWeightByUser = new Map<number, number | null>();
    const goalWeightRows = await db.select({
      userId: userGoals.userId,
      currentWeight: userGoals.currentWeight,
    }).from(userGoals).where(inArray(userGoals.userId, clientIds)).orderBy(desc(userGoals.createdAt));
    for (const row of goalWeightRows) {
      if (!goalWeightByUser.has(row.userId)) {
        goalWeightByUser.set(row.userId, row.currentWeight ? parseFloat(row.currentWeight as string) : null);
      }
    }

    const workoutCountByUser = new Map<number, number>();
    for (const row of workoutCountRows) {
      workoutCountByUser.set(row.userId, Number(row.count || 0));
    }

    const caloriesByUser = new Map<number, number>();
    for (const row of nutritionRows) {
      caloriesByUser.set(row.userId, (caloriesByUser.get(row.userId) || 0) + (row.calories || 0));
    }

    const summaryMap = new Map<number, {
      client: { id: number; email: string; fullName: string | null; age: number | null; gender: string | null } | null;
      currentWeight: number | null;
      weeklyWorkouts: number;
      avgCalories: number;
      goal: string;
    }>();

    for (const client of clientRows) {
      summaryMap.set(client.id, {
        client,
        currentWeight: latestWeightByUser.get(client.id) ?? goalWeightByUser.get(client.id) ?? null,
        weeklyWorkouts: workoutCountByUser.get(client.id) || 0,
        avgCalories: Math.round((caloriesByUser.get(client.id) || 0) / 7),
        goal: latestGoalByUser.get(client.id) || "Not set",
      });
    }

    return summaryMap;
  }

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

    const summaryMap = await this.getClientSummaryMap(results.map((tc) => tc.clientId));
    const enriched = [];
    for (const tc of results) {
      const summary = summaryMap.get(tc.clientId);
      enriched.push({
        ...tc,
        client: summary?.client || null,
        currentWeight: tc.status === "active" ? summary?.currentWeight ?? null : null,
        weeklyWorkouts: tc.status === "active" ? summary?.weeklyWorkouts || 0 : 0,
        avgCalories: tc.status === "active" ? summary?.avgCalories || 0 : 0,
        goal: tc.status === "active" ? summary?.goal || "Not set" : "Not set",
      });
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
    const [existing] = await db.select().from(trainerClients)
      .where(and(eq(trainerClients.trainerId, trainerId), eq(trainerClients.clientId, clientId)))
      .limit(1);

    if (existing) {
      if (existing.status === "active") {
        const err = new Error("Client already connected") as Error & { code?: string };
        err.code = "ALREADY_CONNECTED";
        throw err;
      }

      const [reactivated] = await db.update(trainerClients)
        .set({ status: "active", joinedAt: new Date() })
        .where(eq(trainerClients.id, existing.id))
        .returning();
      return reactivated;
    }

    const [tc] = await db.insert(trainerClients).values({ trainerId, clientId, status: "active" }).returning();
    return tc;
  }

  async disconnectTrainerClient(trainerId: number, clientId: number): Promise<void> {
    await db.delete(trainerClients)
      .where(and(
        eq(trainerClients.trainerId, trainerId),
        eq(trainerClients.clientId, clientId),
      ));
  }

  async getTrainerClientCount(trainerId: number): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(trainerClients)
      .where(and(eq(trainerClients.trainerId, trainerId), eq(trainerClients.status, "active")));
    return Number(result[0]?.count || 0);
  }

  async isTrainerLinkedToClient(trainerId: number, clientId: number): Promise<boolean> {
    const [tc] = await db.select({ id: trainerClients.id })
      .from(trainerClients)
      .where(and(
        eq(trainerClients.trainerId, trainerId),
        eq(trainerClients.clientId, clientId),
        eq(trainerClients.status, "active"),
      ))
      .limit(1);

    return Boolean(tc);
  }

  async getCustomExercises(trainerId: number): Promise<CustomExercise[]> {
    return db.select().from(customExercises).where(eq(customExercises.trainerId, trainerId)).orderBy(desc(customExercises.createdAt));
  }

  async createCustomExercise(exercise: any): Promise<CustomExercise> {
    const [result] = await db.insert(customExercises).values(exercise).returning();
    return result;
  }

  async updateCustomExercise(id: number, trainerId: number, exercise: any): Promise<CustomExercise | undefined> {
    const [result] = await db.update(customExercises)
      .set({
        name: exercise.name,
        description: exercise.description || null,
        category: exercise.category,
        muscleGroups: exercise.muscleGroups || null,
        equipment: exercise.equipment || null,
        imageUrl: exercise.imageUrl || null,
        videoUrl: exercise.videoUrl || null,
        instructions: exercise.instructions || null,
      })
      .where(and(eq(customExercises.id, id), eq(customExercises.trainerId, trainerId)))
      .returning();

    return result;
  }

  async deleteCustomExercise(id: number, trainerId: number): Promise<void> {
    const exerciseId = String(id);
    const linkedPlanExercises = await db.select({
      id: workoutExercises.id,
      workoutDayId: workoutExercises.workoutDayId,
    })
      .from(workoutExercises)
      .innerJoin(workoutDays, eq(workoutExercises.workoutDayId, workoutDays.id))
      .innerJoin(workoutPlans, eq(workoutDays.planId, workoutPlans.id))
      .where(and(
        eq(workoutPlans.creatorId, trainerId),
        eq(workoutExercises.exerciseSource, "custom"),
        eq(workoutExercises.exerciseId, exerciseId),
      ));

    if (linkedPlanExercises.length > 0) {
      await db.delete(workoutExercises)
        .where(inArray(workoutExercises.id, linkedPlanExercises.map((exercise) => exercise.id)));

      const affectedDayIds = Array.from(new Set(linkedPlanExercises.map((exercise) => exercise.workoutDayId)));
      for (const dayId of affectedDayIds) {
        const remainingExercises = await db.select({
          id: workoutExercises.id,
        })
          .from(workoutExercises)
          .where(eq(workoutExercises.workoutDayId, dayId))
          .orderBy(asc(workoutExercises.exerciseOrder), asc(workoutExercises.id));

        for (let index = 0; index < remainingExercises.length; index++) {
          await db.update(workoutExercises)
            .set({ exerciseOrder: index + 1 })
            .where(eq(workoutExercises.id, remainingExercises[index].id));
        }
      }
    }

    await db.delete(customExercises)
      .where(and(eq(customExercises.id, id), eq(customExercises.trainerId, trainerId)));
  }

  async getWorkoutPlans(userId: number, userType: "trainer" | "client"): Promise<WorkoutPlan[]> {
    const whereClause = userType === "trainer"
      ? eq(workoutPlans.creatorId, userId)
      : eq(workoutPlans.clientId, userId);

    return db.select().from(workoutPlans)
      .where(whereClause)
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
            weightKg: ex.weightKg ? String(ex.weightKg) : null,
            restSeconds: ex.restSeconds || null,
            notes: ex.notes || null,
          });
        }
      }
    }

    return plan;
  }

  async updateWorkoutPlan(id: number, trainerId: number, planData: any, daysData: any[]): Promise<WorkoutPlan | undefined> {
    const [existingPlan] = await db.select().from(workoutPlans)
      .where(and(eq(workoutPlans.id, id), eq(workoutPlans.creatorId, trainerId)))
      .limit(1);

    if (!existingPlan) return undefined;

    const [updatedPlan] = await db.update(workoutPlans)
      .set({
        clientId: planData.clientId || null,
        planName: planData.planName,
        description: planData.description || null,
        durationWeeks: planData.durationWeeks || null,
        daysPerWeek: planData.daysPerWeek || null,
        isActive: planData.isActive ?? existingPlan.isActive,
      })
      .where(eq(workoutPlans.id, id))
      .returning();

    const existingDays = await db.select({ id: workoutDays.id })
      .from(workoutDays)
      .where(eq(workoutDays.planId, id));

    if (existingDays.length > 0) {
      await db.delete(workoutDays).where(inArray(workoutDays.id, existingDays.map((day) => day.id)));
    }

    for (const dayData of daysData) {
      const [day] = await db.insert(workoutDays).values({
        planId: id,
        dayNumber: dayData.dayNumber,
        dayName: dayData.dayName || null,
      }).returning();

      for (const ex of dayData.exercises || []) {
        await db.insert(workoutExercises).values({
          workoutDayId: day.id,
          exerciseSource: ex.exerciseSource || "exercisedb",
          exerciseId: ex.exerciseId || null,
          exerciseName: ex.exerciseName || null,
          exerciseOrder: ex.exerciseOrder || null,
          sets: ex.sets || null,
          reps: ex.reps || null,
          weightKg: ex.weightKg ? String(ex.weightKg) : null,
          restSeconds: ex.restSeconds || null,
          notes: ex.notes || null,
        });
      }
    }

    return updatedPlan;
  }

  async deleteWorkoutPlan(id: number, trainerId: number): Promise<void> {
    await db.delete(workoutPlans)
      .where(and(eq(workoutPlans.id, id), eq(workoutPlans.creatorId, trainerId)));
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

  async getNutritionPlans(userId: number, userType: "trainer" | "client"): Promise<NutritionPlan[]> {
    const whereClause = userType === "trainer"
      ? eq(nutritionPlans.creatorId, userId)
      : eq(nutritionPlans.clientId, userId);

    return db.select().from(nutritionPlans)
      .where(whereClause)
      .orderBy(desc(nutritionPlans.createdAt));
  }

  async getNutritionPlanById(id: number): Promise<any> {
    const [plan] = await db.select().from(nutritionPlans).where(eq(nutritionPlans.id, id)).limit(1);
    if (!plan) return null;

    const meals = await db.select().from(mealTemplates)
      .where(eq(mealTemplates.nutritionPlanId, id))
      .orderBy(asc(mealTemplates.id));

    return { ...plan, meals };
  }

  async createNutritionPlan(planData: any, mealsData: any[]): Promise<NutritionPlan> {
    const [plan] = await db.insert(nutritionPlans).values({
      creatorId: planData.creatorId,
      clientId: planData.clientId || null,
      planName: planData.planName || null,
      dailyCalories: planData.dailyCalories || null,
      dailyProtein: planData.dailyProtein || null,
      dailyCarbs: planData.dailyCarbs || null,
      dailyFats: planData.dailyFats || null,
      startDate: planData.startDate || null,
      endDate: planData.endDate || null,
      isActive: planData.isActive ?? true,
    }).returning();

    for (const meal of mealsData) {
      await db.insert(mealTemplates).values({
        nutritionPlanId: plan.id,
        mealType: meal.mealType,
        mealName: meal.mealName || null,
        description: meal.description || null,
        calories: meal.calories || null,
        protein: meal.protein || null,
        carbs: meal.carbs || null,
        fats: meal.fats || null,
      });
    }

    return plan;
  }

  async updateNutritionPlan(id: number, trainerId: number, planData: any, mealsData: any[]): Promise<NutritionPlan | undefined> {
    const [plan] = await db.update(nutritionPlans).set({
      clientId: planData.clientId || null,
      planName: planData.planName || null,
      dailyCalories: planData.dailyCalories || null,
      dailyProtein: planData.dailyProtein || null,
      dailyCarbs: planData.dailyCarbs || null,
      dailyFats: planData.dailyFats || null,
      startDate: planData.startDate || null,
      endDate: planData.endDate || null,
      isActive: planData.isActive ?? true,
    }).where(and(eq(nutritionPlans.id, id), eq(nutritionPlans.creatorId, trainerId))).returning();

    if (!plan) {
      return undefined;
    }

    await db.delete(mealTemplates).where(eq(mealTemplates.nutritionPlanId, id));

    for (const meal of mealsData) {
      await db.insert(mealTemplates).values({
        nutritionPlanId: id,
        mealType: meal.mealType,
        mealName: meal.mealName || null,
        description: meal.description || null,
        calories: meal.calories || null,
        protein: meal.protein || null,
        carbs: meal.carbs || null,
        fats: meal.fats || null,
      });
    }

    return plan;
  }

  async deleteNutritionPlan(id: number, trainerId: number): Promise<void> {
    await db.delete(nutritionPlans).where(and(eq(nutritionPlans.id, id), eq(nutritionPlans.creatorId, trainerId)));
  }

  async getBodyMeasurements(userId: number): Promise<BodyMeasurement[]> {
    return db.select().from(bodyMeasurements)
      .where(eq(bodyMeasurements.userId, userId))
      .orderBy(desc(bodyMeasurements.measurementDate), desc(bodyMeasurements.id));
  }

  async getLatestMeasurement(userId: number): Promise<BodyMeasurement | undefined> {
    const [m] = await db.select().from(bodyMeasurements)
      .where(eq(bodyMeasurements.userId, userId))
      .orderBy(desc(bodyMeasurements.measurementDate), desc(bodyMeasurements.id))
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

  async getTrainerDashboard(trainerId: number): Promise<any> {
    const linkedClients = await this.getTrainerClients(trainerId);
    const activeClients = linkedClients.filter(tc => tc.status === "active" && tc.client);
    const activeClientIds = activeClients.map(tc => tc.clientId);
    const today = new Date().toISOString().split("T")[0];
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      workoutPlansForActiveClients,
      nutritionPlansForActiveClients,
      customExerciseCounts,
      trainerWorkoutCountThisWeek,
      trainerWorkoutLogs,
      trainerNutritionSummary,
    ] = await Promise.all([
      activeClientIds.length > 0
        ? db.select().from(workoutPlans)
          .where(and(
            eq(workoutPlans.creatorId, trainerId),
            isNotNull(workoutPlans.clientId),
            inArray(workoutPlans.clientId, activeClientIds),
            eq(workoutPlans.isActive, true),
          ))
        : Promise.resolve([]),
      activeClientIds.length > 0
        ? db.select().from(nutritionPlans)
          .where(and(
            eq(nutritionPlans.creatorId, trainerId),
            isNotNull(nutritionPlans.clientId),
            inArray(nutritionPlans.clientId, activeClientIds),
            eq(nutritionPlans.isActive, true),
          ))
        : Promise.resolve([]),
      db.select({ count: sql<number>`count(*)` })
        .from(customExercises)
        .where(eq(customExercises.trainerId, trainerId)),
      db.select({ count: sql<number>`count(*)` })
        .from(workoutLogs)
        .where(and(eq(workoutLogs.userId, trainerId), gte(workoutLogs.completedAt, weekAgo))),
      db.select().from(workoutLogs)
        .where(eq(workoutLogs.userId, trainerId))
        .orderBy(desc(workoutLogs.completedAt))
        .limit(3),
      this.getNutritionSummaryByDate(trainerId, today),
    ]);

    const clientSummaries = await Promise.all(activeClients.map(async (tc) => {
      const overview = await this.getClientOverview(tc.clientId);
      return {
        clientId: tc.clientId,
        name: overview?.client?.fullName || tc.client?.fullName || tc.client?.email || `Client #${tc.clientId}`,
        email: overview?.client?.email || tc.client?.email || "",
        currentWeight: overview?.latestWeight ?? null,
        weeklyWorkouts: overview?.weeklyWorkouts || 0,
        avgCalories: Math.round(overview?.avgCalories || 0),
        goal: overview?.goal?.goalType ? overview.goal.goalType.replace("_", " ") : "Not set",
      };
    }));

    const recentActivity = [];
    for (const tc of activeClients) {
      const clientName = tc.client?.fullName || tc.client?.email || `Client #${tc.clientId}`;
      const [latestWorkout, latestMeal, latestMeasurement] = await Promise.all([
        db.select().from(workoutLogs)
          .where(eq(workoutLogs.userId, tc.clientId))
          .orderBy(desc(workoutLogs.completedAt))
          .limit(1),
        db.select().from(nutritionLogs)
          .where(eq(nutritionLogs.userId, tc.clientId))
          .orderBy(desc(nutritionLogs.loggedAt))
          .limit(1),
        db.select().from(bodyMeasurements)
          .where(eq(bodyMeasurements.userId, tc.clientId))
          .orderBy(desc(bodyMeasurements.measurementDate))
          .limit(1),
      ]);

      const workout = latestWorkout[0];
      if (workout?.completedAt) {
        recentActivity.push({
          id: `workout-${tc.clientId}-${workout.id}`,
          type: "workout",
          clientId: tc.clientId,
          clientName,
          title: workout.notes || "Completed a workout",
          occurredAt: workout.completedAt,
        });
      }

      const meal = latestMeal[0];
      if (meal?.loggedAt) {
        recentActivity.push({
          id: `nutrition-${tc.clientId}-${meal.id}`,
          type: "nutrition",
          clientId: tc.clientId,
          clientName,
          title: meal.foodName || `${meal.mealType} logged`,
          occurredAt: meal.loggedAt,
        });
      }

      const measurement = latestMeasurement[0];
      if (measurement?.measurementDate && measurement.weightKg) {
        recentActivity.push({
          id: `measurement-${tc.clientId}-${measurement.id}`,
          type: "measurement",
          clientId: tc.clientId,
          clientName,
          title: `Updated weight to ${parseFloat(measurement.weightKg as string)} kg`,
          occurredAt: measurement.measurementDate,
        });
      }
    }

    recentActivity.sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());

    return {
      activeClientCount: activeClients.length,
      clientLimit: 10,
      assignedWorkoutPlanCount: workoutPlansForActiveClients.length,
      assignedNutritionPlanCount: nutritionPlansForActiveClients.length,
      customExerciseCount: Number(customExerciseCounts[0]?.count || 0),
      personalStats: {
        workoutsThisWeek: Number(trainerWorkoutCountThisWeek[0]?.count || 0),
        caloriesToday: trainerNutritionSummary.totalCalories || 0,
        proteinToday: trainerNutritionSummary.totalProtein || 0,
        carbsToday: trainerNutritionSummary.totalCarbs || 0,
        fatsToday: trainerNutritionSummary.totalFats || 0,
        recentWorkouts: trainerWorkoutLogs,
      },
      recentActivity: recentActivity.slice(0, 6),
      clientSummaries,
    };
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
    const workoutPlansForClient = await this.getWorkoutPlans(clientId, "client");
    const nutritionPlansForClient = await this.getNutritionPlans(clientId, "client");
    const activeWorkoutPlan = workoutPlansForClient.find((plan) => plan.isActive) || workoutPlansForClient[0] || null;
    const activeNutritionPlanBase = nutritionPlansForClient.find((plan) => plan.isActive) || nutritionPlansForClient[0] || null;
    const activeNutritionPlan = activeNutritionPlanBase
      ? await this.getNutritionPlanById(activeNutritionPlanBase.id)
      : null;
    const recentNutritionLogs = await db.select().from(nutritionLogs)
      .where(eq(nutritionLogs.userId, clientId))
      .orderBy(desc(nutritionLogs.loggedAt))
      .limit(6);

    const { passwordHash, ...safeClient } = client as any;

    return {
      client: safeClient,
      weeklyWorkouts: wLogs.length,
      avgCalories,
      latestWeight: latestM?.weightKg ? parseFloat(latestM.weightKg as string) : (goals[0]?.currentWeight ? parseFloat(goals[0].currentWeight as string) : null),
      goal: goals[0] || null,
      measurements: measurements.slice(0, 20),
      assignedWorkoutPlans: workoutPlansForClient.slice(0, 6),
      assignedNutritionPlans: nutritionPlansForClient.slice(0, 6),
      activeWorkoutPlan,
      activeNutritionPlan,
      recentWorkouts: wLogs.slice(0, 5),
      recentNutritionLogs,
    };
  }
}

export const storage = new DatabaseStorage();
