import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, boolean, timestamp, date, serial, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  userType: text("user_type").notNull().$type<"trainer" | "client">(),
  fullName: varchar("full_name", { length: 255 }),
  age: integer("age"),
  gender: text("gender").$type<"male" | "female" | "other">(),
  heightCm: decimal("height_cm", { precision: 5, scale: 2 }),
  gdprConsent: boolean("gdpr_consent").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  lastLogin: timestamp("last_login"),
});

export const trainerClients = pgTable("trainer_clients", {
  id: serial("id").primaryKey(),
  trainerId: integer("trainer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  clientId: integer("client_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: text("status").$type<"active" | "inactive" | "pending">().default("pending"),
  joinedAt: timestamp("joined_at").defaultNow(),
}, (table) => [
  uniqueIndex("trainer_client_unique").on(table.trainerId, table.clientId),
]);

export const userGoals = pgTable("user_goals", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  goalType: text("goal_type").notNull().$type<"weight_loss" | "muscle_gain" | "maintenance" | "endurance">(),
  targetWeight: decimal("target_weight", { precision: 5, scale: 2 }),
  currentWeight: decimal("current_weight", { precision: 5, scale: 2 }),
  targetCalories: integer("target_calories"),
  targetProtein: integer("target_protein"),
  targetCarbs: integer("target_carbs"),
  targetFats: integer("target_fats"),
  activityLevel: text("activity_level").$type<"sedentary" | "light" | "moderate" | "active" | "very_active">(),
  startDate: date("start_date"),
  targetDate: date("target_date"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const customExercises = pgTable("custom_exercises", {
  id: serial("id").primaryKey(),
  trainerId: integer("trainer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  category: text("category").notNull().$type<"strength" | "cardio" | "flexibility" | "balance">(),
  muscleGroups: text("muscle_groups"),
  equipment: text("equipment"),
  imageUrl: varchar("image_url", { length: 500 }),
  videoUrl: varchar("video_url", { length: 500 }),
  instructions: text("instructions"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const workoutPlans = pgTable("workout_plans", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  clientId: integer("client_id").references(() => users.id, { onDelete: "cascade" }),
  planName: varchar("plan_name", { length: 255 }).notNull(),
  description: text("description"),
  durationWeeks: integer("duration_weeks"),
  daysPerWeek: integer("days_per_week"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const workoutDays = pgTable("workout_days", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id").notNull().references(() => workoutPlans.id, { onDelete: "cascade" }),
  dayNumber: integer("day_number").notNull(),
  dayName: varchar("day_name", { length: 50 }),
  notes: text("notes"),
});

export const workoutExercises = pgTable("workout_exercises", {
  id: serial("id").primaryKey(),
  workoutDayId: integer("workout_day_id").notNull().references(() => workoutDays.id, { onDelete: "cascade" }),
  exerciseSource: text("exercise_source").notNull().$type<"exercisedb" | "custom">(),
  exerciseId: varchar("exercise_id", { length: 255 }),
  exerciseName: varchar("exercise_name", { length: 255 }),
  exerciseOrder: integer("exercise_order"),
  sets: integer("sets"),
  reps: varchar("reps", { length: 50 }),
  weightKg: decimal("weight_kg", { precision: 5, scale: 2 }),
  restSeconds: integer("rest_seconds"),
  notes: text("notes"),
});

export const workoutLogs = pgTable("workout_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  workoutDayId: integer("workout_day_id").references(() => workoutDays.id, { onDelete: "set null" }),
  completedAt: timestamp("completed_at").defaultNow(),
  durationMinutes: integer("duration_minutes"),
  notes: text("notes"),
});

export const exerciseLogs = pgTable("exercise_logs", {
  id: serial("id").primaryKey(),
  workoutLogId: integer("workout_log_id").notNull().references(() => workoutLogs.id, { onDelete: "cascade" }),
  exerciseId: varchar("exercise_id", { length: 255 }),
  exerciseName: varchar("exercise_name", { length: 255 }),
  setNumber: integer("set_number"),
  repsCompleted: integer("reps_completed"),
  weightKg: decimal("weight_kg", { precision: 5, scale: 2 }),
  completed: boolean("completed").default(true),
});

export const nutritionPlans = pgTable("nutrition_plans", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  clientId: integer("client_id").references(() => users.id, { onDelete: "cascade" }),
  planName: varchar("plan_name", { length: 255 }),
  dailyCalories: integer("daily_calories"),
  dailyProtein: integer("daily_protein"),
  dailyCarbs: integer("daily_carbs"),
  dailyFats: integer("daily_fats"),
  startDate: date("start_date"),
  endDate: date("end_date"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const mealTemplates = pgTable("meal_templates", {
  id: serial("id").primaryKey(),
  nutritionPlanId: integer("nutrition_plan_id").notNull().references(() => nutritionPlans.id, { onDelete: "cascade" }),
  mealType: text("meal_type").notNull().$type<"breakfast" | "lunch" | "dinner" | "snack">(),
  mealName: varchar("meal_name", { length: 255 }),
  description: text("description"),
  calories: integer("calories"),
  protein: integer("protein"),
  carbs: integer("carbs"),
  fats: integer("fats"),
});

export const nutritionLogs = pgTable("nutrition_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  logDate: date("log_date").notNull(),
  mealType: text("meal_type").notNull().$type<"breakfast" | "lunch" | "dinner" | "snack">(),
  foodName: varchar("food_name", { length: 255 }).notNull(),
  portionSize: varchar("portion_size", { length: 100 }),
  calories: integer("calories"),
  protein: integer("protein"),
  carbs: integer("carbs"),
  fats: integer("fats"),
  imageUrl: varchar("image_url", { length: 500 }),
  loggedAt: timestamp("logged_at").defaultNow(),
});

export const bodyMeasurements = pgTable("body_measurements", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  measurementDate: date("measurement_date").notNull(),
  weightKg: decimal("weight_kg", { precision: 5, scale: 2 }),
  bodyFatPercentage: decimal("body_fat_percentage", { precision: 4, scale: 2 }),
  chestCm: decimal("chest_cm", { precision: 5, scale: 2 }),
  waistCm: decimal("waist_cm", { precision: 5, scale: 2 }),
  hipsCm: decimal("hips_cm", { precision: 5, scale: 2 }),
  armsCm: decimal("arms_cm", { precision: 5, scale: 2 }),
  thighsCm: decimal("thighs_cm", { precision: 5, scale: 2 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const activityLogs = pgTable("activity_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  logDate: date("log_date").notNull(),
  steps: integer("steps").default(0),
  activeMinutes: integer("active_minutes").default(0),
  waterMl: integer("water_ml").default(0),
  sleepHours: decimal("sleep_hours", { precision: 3, scale: 1 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  uniqueIndex("activity_user_date").on(table.userId, table.logDate),
]);

export const notificationSettings = pgTable("notification_settings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  workoutReminders: boolean("workout_reminders").default(true),
  mealReminders: boolean("meal_reminders").default(true),
  waterReminders: boolean("water_reminders").default(true),
  morningMotivation: boolean("morning_motivation").default(true),
  weeklyReport: boolean("weekly_report").default(true),
  reminderTimes: text("reminder_times"),
});

export const usersRelations = relations(users, ({ many }) => ({
  trainerClientsAsTrainer: many(trainerClients, { relationName: "trainer" }),
  trainerClientsAsClient: many(trainerClients, { relationName: "client" }),
  goals: many(userGoals),
  customExercises: many(customExercises),
  workoutPlans: many(workoutPlans, { relationName: "creator" }),
  workoutLogs: many(workoutLogs),
  nutritionPlans: many(nutritionPlans, { relationName: "nutritionCreator" }),
  nutritionLogs: many(nutritionLogs),
  bodyMeasurements: many(bodyMeasurements),
  activityLogs: many(activityLogs),
}));

export const trainerClientsRelations = relations(trainerClients, ({ one }) => ({
  trainer: one(users, { fields: [trainerClients.trainerId], references: [users.id], relationName: "trainer" }),
  client: one(users, { fields: [trainerClients.clientId], references: [users.id], relationName: "client" }),
}));

export const userGoalsRelations = relations(userGoals, ({ one }) => ({
  user: one(users, { fields: [userGoals.userId], references: [users.id] }),
}));

export const customExercisesRelations = relations(customExercises, ({ one }) => ({
  trainer: one(users, { fields: [customExercises.trainerId], references: [users.id] }),
}));

export const workoutPlansRelations = relations(workoutPlans, ({ one, many }) => ({
  creator: one(users, { fields: [workoutPlans.creatorId], references: [users.id], relationName: "creator" }),
  client: one(users, { fields: [workoutPlans.clientId], references: [users.id] }),
  days: many(workoutDays),
}));

export const workoutDaysRelations = relations(workoutDays, ({ one, many }) => ({
  plan: one(workoutPlans, { fields: [workoutDays.planId], references: [workoutPlans.id] }),
  exercises: many(workoutExercises),
}));

export const workoutExercisesRelations = relations(workoutExercises, ({ one }) => ({
  day: one(workoutDays, { fields: [workoutExercises.workoutDayId], references: [workoutDays.id] }),
}));

export const workoutLogsRelations = relations(workoutLogs, ({ one, many }) => ({
  user: one(users, { fields: [workoutLogs.userId], references: [users.id] }),
  workoutDay: one(workoutDays, { fields: [workoutLogs.workoutDayId], references: [workoutDays.id] }),
  exerciseLogs: many(exerciseLogs),
}));

export const exerciseLogsRelations = relations(exerciseLogs, ({ one }) => ({
  workoutLog: one(workoutLogs, { fields: [exerciseLogs.workoutLogId], references: [workoutLogs.id] }),
}));

export const nutritionPlansRelations = relations(nutritionPlans, ({ one, many }) => ({
  creator: one(users, { fields: [nutritionPlans.creatorId], references: [users.id], relationName: "nutritionCreator" }),
  client: one(users, { fields: [nutritionPlans.clientId], references: [users.id] }),
  mealTemplates: many(mealTemplates),
}));

export const mealTemplatesRelations = relations(mealTemplates, ({ one }) => ({
  nutritionPlan: one(nutritionPlans, { fields: [mealTemplates.nutritionPlanId], references: [nutritionPlans.id] }),
}));

export const nutritionLogsRelations = relations(nutritionLogs, ({ one }) => ({
  user: one(users, { fields: [nutritionLogs.userId], references: [users.id] }),
}));

export const bodyMeasurementsRelations = relations(bodyMeasurements, ({ one }) => ({
  user: one(users, { fields: [bodyMeasurements.userId], references: [users.id] }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  user: one(users, { fields: [activityLogs.userId], references: [users.id] }),
}));

export const notificationSettingsRelations = relations(notificationSettings, ({ one }) => ({
  user: one(users, { fields: [notificationSettings.userId], references: [users.id] }),
}));

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, lastLogin: true });
export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
export const registerSchema = z.object({
  email: z.string().min(1, "Email is required").refine((val) => {
    // Basic email validation regex
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(val);
  }, "Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  userType: z.enum(["trainer", "client"]),
  fullName: z.string().min(1, "Full name is required"),
  gdprConsent: z.boolean().refine(v => v === true, "You must accept the privacy policy"),
});

export const insertGoalSchema = createInsertSchema(userGoals).omit({ id: true, createdAt: true });
export const insertCustomExerciseSchema = createInsertSchema(customExercises).omit({ id: true, createdAt: true });
export const insertWorkoutPlanSchema = createInsertSchema(workoutPlans).omit({ id: true, createdAt: true });
export const insertWorkoutDaySchema = createInsertSchema(workoutDays).omit({ id: true });
export const insertWorkoutExerciseSchema = createInsertSchema(workoutExercises).omit({ id: true });
export const insertWorkoutLogSchema = createInsertSchema(workoutLogs).omit({ id: true, completedAt: true });
export const insertExerciseLogSchema = createInsertSchema(exerciseLogs).omit({ id: true });
export const insertNutritionPlanSchema = createInsertSchema(nutritionPlans).omit({ id: true, createdAt: true });
export const insertMealTemplateSchema = createInsertSchema(mealTemplates).omit({ id: true });
export const insertNutritionLogSchema = createInsertSchema(nutritionLogs).omit({ id: true, loggedAt: true });
export const insertBodyMeasurementSchema = createInsertSchema(bodyMeasurements).omit({ id: true, createdAt: true });
export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({ id: true, createdAt: true });
export const insertNotificationSettingsSchema = createInsertSchema(notificationSettings).omit({ id: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UserGoal = typeof userGoals.$inferSelect;
export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type TrainerClient = typeof trainerClients.$inferSelect;
export type CustomExercise = typeof customExercises.$inferSelect;
export type InsertCustomExercise = z.infer<typeof insertCustomExerciseSchema>;
export type WorkoutPlan = typeof workoutPlans.$inferSelect;
export type InsertWorkoutPlan = z.infer<typeof insertWorkoutPlanSchema>;
export type WorkoutDay = typeof workoutDays.$inferSelect;
export type InsertWorkoutDay = z.infer<typeof insertWorkoutDaySchema>;
export type WorkoutExercise = typeof workoutExercises.$inferSelect;
export type InsertWorkoutExercise = z.infer<typeof insertWorkoutExerciseSchema>;
export type WorkoutLog = typeof workoutLogs.$inferSelect;
export type InsertWorkoutLog = z.infer<typeof insertWorkoutLogSchema>;
export type ExerciseLog = typeof exerciseLogs.$inferSelect;
export type InsertExerciseLog = z.infer<typeof insertExerciseLogSchema>;
export type NutritionPlan = typeof nutritionPlans.$inferSelect;
export type InsertNutritionPlan = z.infer<typeof insertNutritionPlanSchema>;
export type MealTemplate = typeof mealTemplates.$inferSelect;
export type InsertMealTemplate = z.infer<typeof insertMealTemplateSchema>;
export type NutritionLog = typeof nutritionLogs.$inferSelect;
export type InsertNutritionLog = z.infer<typeof insertNutritionLogSchema>;
export type BodyMeasurement = typeof bodyMeasurements.$inferSelect;
export type InsertBodyMeasurement = z.infer<typeof insertBodyMeasurementSchema>;
export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;
export type NotificationSetting = typeof notificationSettings.$inferSelect;
export type InsertNotificationSetting = z.infer<typeof insertNotificationSettingsSchema>;
