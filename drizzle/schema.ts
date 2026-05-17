import {
  boolean,
  float,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

// ─── Users ────────────────────────────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Clinic Staff (HMS-specific user profiles) ────────────────────────────────
export const clinicUsers = mysqlTable("clinic_users", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  role: mysqlEnum("role", ["admin", "doctor", "receptionist", "pharmacist"]).notNull(),
  specialization: varchar("specialization", { length: 255 }),
  qualification: varchar("qualification", { length: 255 }),
  cnic: varchar("cnic", { length: 20 }),
  fee: float("fee"),
  isApproved: boolean("isApproved").default(false).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ClinicUser = typeof clinicUsers.$inferSelect;
export type InsertClinicUser = typeof clinicUsers.$inferInsert;

// ─── Patients ─────────────────────────────────────────────────────────────────
export const patients = mysqlTable("patients", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  age: int("age").notNull(),
  cnic: varchar("cnic", { length: 20 }).notNull(),
  contact: varchar("contact", { length: 20 }),
  address: text("address"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Patient = typeof patients.$inferSelect;
export type InsertPatient = typeof patients.$inferInsert;

// ─── Patient Tokens (Queue) ───────────────────────────────────────────────────
export const patientTokens = mysqlTable("patient_tokens", {
  id: int("id").autoincrement().primaryKey(),
  tokenNumber: int("tokenNumber").notNull(),
  patientId: int("patientId").notNull(),
  doctorId: int("doctorId").notNull(),
  consultationType: mysqlEnum("consultationType", ["general", "follow_up", "emergency"]).default("general").notNull(),
  visitType: mysqlEnum("visitType", ["new", "follow_up"]).default("new").notNull(),
  status: mysqlEnum("status", ["waiting", "in_progress", "completed", "cancelled"]).default("waiting").notNull(),
  date: timestamp("date").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PatientToken = typeof patientTokens.$inferSelect;
export type InsertPatientToken = typeof patientTokens.$inferInsert;

// ─── Consultations ────────────────────────────────────────────────────────────
export const consultations = mysqlTable("consultations", {
  id: int("id").autoincrement().primaryKey(),
  tokenId: int("tokenId").notNull(),
  patientId: int("patientId").notNull(),
  doctorId: int("doctorId").notNull(),
  notes: text("notes"),
  diagnosis: text("diagnosis"),
  followUpDate: timestamp("followUpDate"),
  status: mysqlEnum("status", ["pending", "completed"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Consultation = typeof consultations.$inferSelect;
export type InsertConsultation = typeof consultations.$inferInsert;

// ─── Medicines ────────────────────────────────────────────────────────────────
export const medicines = mysqlTable("medicines", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  genericName: varchar("genericName", { length: 255 }),
  brandName: varchar("brandName", { length: 255 }),
  strength: varchar("strength", { length: 100 }),
  dosageForm: mysqlEnum("dosageForm", ["tablet", "capsule", "syrup", "injection", "cream", "drops", "inhaler", "other"]).notNull(),
  category: varchar("category", { length: 100 }),
  requiresRx: boolean("requiresRx").default(false).notNull(),
  baseUnit: mysqlEnum("baseUnit", ["tablet", "capsule", "ml", "mg", "unit"]).default("tablet").notNull(),
  stock: int("stock").default(0).notNull(),
  lowStockThreshold: int("lowStockThreshold").default(10).notNull(),
  price: float("price").notNull(),
  expiryDate: timestamp("expiryDate"),
  status: mysqlEnum("status", ["active", "inactive"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Medicine = typeof medicines.$inferSelect;
export type InsertMedicine = typeof medicines.$inferInsert;

// ─── Prescriptions ────────────────────────────────────────────────────────────
export const prescriptions = mysqlTable("prescriptions", {
  id: int("id").autoincrement().primaryKey(),
  consultationId: int("consultationId").notNull(),
  medicineId: int("medicineId").notNull(),
  quantity: int("quantity").notNull(),
  dosage: varchar("dosage", { length: 255 }).notNull(),
  instructions: text("instructions"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Prescription = typeof prescriptions.$inferSelect;
export type InsertPrescription = typeof prescriptions.$inferInsert;

// ─── Sales / Dispensing ───────────────────────────────────────────────────────
export const sales = mysqlTable("sales", {
  id: int("id").autoincrement().primaryKey(),
  tokenId: int("tokenId").notNull(),
  patientId: int("patientId").notNull(),
  pharmacistId: int("pharmacistId").notNull(),
  subtotal: float("subtotal").notNull(),
  tax: float("tax").default(0).notNull(),
  totalAmount: float("totalAmount").notNull(),
  status: mysqlEnum("status", ["pending", "dispensed"]).default("pending").notNull(),
  dispensedAt: timestamp("dispensedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Sale = typeof sales.$inferSelect;
export type InsertSale = typeof sales.$inferInsert;

// ─── Sale Items ───────────────────────────────────────────────────────────────
export const saleItems = mysqlTable("sale_items", {
  id: int("id").autoincrement().primaryKey(),
  saleId: int("saleId").notNull(),
  medicineId: int("medicineId").notNull(),
  quantity: int("quantity").notNull(),
  unitPrice: float("unitPrice").notNull(),
  total: float("total").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SaleItem = typeof saleItems.$inferSelect;
export type InsertSaleItem = typeof saleItems.$inferInsert;

// ─── Notifications ────────────────────────────────────────────────────────────
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  recipientId: int("recipientId").notNull(), // clinicUser id
  type: mysqlEnum("type", [
    "new_token",
    "prescription_ready",
    "low_stock",
    "user_registered",
    "consultation_complete",
  ]).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  relatedId: int("relatedId"), // tokenId, consultationId, medicineId, etc.
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

// ─── Inventory Cron Config ────────────────────────────────────────────────────
export const cronJobs = mysqlTable("cron_jobs", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  taskUid: varchar("taskUid", { length: 65 }),
  isActive: boolean("isActive").default(true).notNull(),
  lastRunAt: timestamp("lastRunAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CronJob = typeof cronJobs.$inferSelect;
