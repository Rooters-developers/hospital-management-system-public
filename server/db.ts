import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, clinicUsers, patients, patientTokens, consultations, medicines, prescriptions, sales, saleItems, notifications, cronJobs, type InsertClinicUser, type InsertPatient, type InsertPatientToken, type InsertConsultation, type InsertMedicine, type InsertPrescription, type InsertSale, type InsertSaleItem, type InsertNotification } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── OAuth Users (template) ───────────────────────────────────────────────────
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
    if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
    else if (user.openId === ENV.ownerOpenId) { values.role = 'admin'; updateSet.role = 'admin'; }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) { console.error("[Database] Failed to upsert user:", error); throw error; }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── Clinic Auth ──────────────────────────────────────────────────────────────
export async function getClinicUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(clinicUsers).where(eq(clinicUsers.email, email)).limit(1);
  return result[0] ?? undefined;
}

export async function getClinicUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(clinicUsers).where(eq(clinicUsers.id, id)).limit(1);
  return result[0] ?? undefined;
}

export async function createClinicUser(data: InsertClinicUser) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const result = await db.insert(clinicUsers).values(data);
  return result;
}

export async function getAllClinicUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(clinicUsers).orderBy(desc(clinicUsers.createdAt));
}

export async function updateClinicUser(id: number, data: Partial<InsertClinicUser>) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.update(clinicUsers).set(data).where(eq(clinicUsers.id, id));
}

export async function getDoctors() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(clinicUsers).where(and(eq(clinicUsers.role, 'doctor'), eq(clinicUsers.isApproved, true), eq(clinicUsers.isActive, true)));
}

// ─── Patients ─────────────────────────────────────────────────────────────────
export async function getPatientByCnic(cnic: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(patients).where(eq(patients.cnic, cnic)).limit(1);
  return result[0] ?? undefined;
}

export async function createPatient(data: InsertPatient) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const result = await db.insert(patients).values(data);
  return result;
}

export async function getPatientById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(patients).where(eq(patients.id, id)).limit(1);
  return result[0] ?? undefined;
}

// ─── Patient Tokens ───────────────────────────────────────────────────────────
export async function getTodayTokenCount() {
  const db = await getDb();
  if (!db) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const result = await db.select({ count: sql<number>`count(*)` }).from(patientTokens)
    .where(and(gte(patientTokens.date, today), lt(patientTokens.date, tomorrow)));
  return Number(result[0]?.count ?? 0);
}

export async function createPatientToken(data: InsertPatientToken) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const result = await db.insert(patientTokens).values(data);
  return result;
}

const tokenWithPatientFields = {
  id: patientTokens.id,
  tokenNumber: patientTokens.tokenNumber,
  patientId: patientTokens.patientId,
  doctorId: patientTokens.doctorId,
  status: patientTokens.status,
  visitType: patientTokens.visitType,
  consultationType: patientTokens.consultationType,
  date: patientTokens.date,
  createdAt: patientTokens.createdAt,
  patientName: patients.name,
  patientAge: patients.age,
  patientContact: patients.contact,
};

export async function getTokensByDoctor(doctorId: number, status?: string) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [eq(patientTokens.doctorId, doctorId)];
  if (status) conditions.push(eq(patientTokens.status, status as any));
  return db.select(tokenWithPatientFields).from(patientTokens)
    .leftJoin(patients, eq(patientTokens.patientId, patients.id))
    .where(and(...conditions)).orderBy(patientTokens.tokenNumber);
}
export async function getTokensByStatus(status: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select(tokenWithPatientFields).from(patientTokens)
    .leftJoin(patients, eq(patientTokens.patientId, patients.id))
    .where(eq(patientTokens.status, status as any)).orderBy(patientTokens.tokenNumber);
}

export async function getAllTokensToday() {
  const db = await getDb();
  if (!db) return [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return db.select(tokenWithPatientFields).from(patientTokens)
    .leftJoin(patients, eq(patientTokens.patientId, patients.id))
    .where(and(gte(patientTokens.date, today), lt(patientTokens.date, tomorrow)))
    .orderBy(patientTokens.tokenNumber);
}

export async function updateTokenStatus(id: number, status: string) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.update(patientTokens).set({ status: status as any }).where(eq(patientTokens.id, id));
}

export async function getTokenById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(patientTokens).where(eq(patientTokens.id, id)).limit(1);
  return result[0] ?? undefined;
}

// ─── Consultations ────────────────────────────────────────────────────────────
export async function createConsultation(data: InsertConsultation) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.insert(consultations).values(data);
}

export async function getConsultationByTokenId(tokenId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(consultations).where(eq(consultations.tokenId, tokenId)).limit(1);
  return result[0] ?? undefined;
}

export async function updateConsultation(id: number, data: Partial<InsertConsultation>) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.update(consultations).set(data).where(eq(consultations.id, id));
}

export async function getConsultationById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(consultations).where(eq(consultations.id, id)).limit(1);
  return result[0] ?? undefined;
}

export async function getConsultationsByDoctor(doctorId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(consultations).where(eq(consultations.doctorId, doctorId)).orderBy(desc(consultations.createdAt));
}

// ─── Medicines ────────────────────────────────────────────────────────────────
export async function getAllMedicines(activeOnly = false) {
  const db = await getDb();
  if (!db) return [];
  if (activeOnly) return db.select().from(medicines).where(eq(medicines.status, 'active')).orderBy(medicines.name);
  return db.select().from(medicines).orderBy(medicines.name);
}

export async function getMedicineById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(medicines).where(eq(medicines.id, id)).limit(1);
  return result[0] ?? undefined;
}

export async function createMedicine(data: InsertMedicine) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.insert(medicines).values(data);
}

export async function updateMedicine(id: number, data: Partial<InsertMedicine>) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.update(medicines).set(data).where(eq(medicines.id, id));
}

export async function deleteMedicine(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.update(medicines).set({ status: 'inactive' }).where(eq(medicines.id, id));
}

export async function getLowStockMedicines() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(medicines).where(and(eq(medicines.status, 'active'), sql`${medicines.stock} <= ${medicines.lowStockThreshold}`));
}

export async function deductMedicineStock(id: number, quantity: number) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.update(medicines).set({ stock: sql`${medicines.stock} - ${quantity}` }).where(eq(medicines.id, id));
}

// ─── Prescriptions ────────────────────────────────────────────────────────────
export async function createPrescription(data: InsertPrescription) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.insert(prescriptions).values(data);
}

export async function getPrescriptionsByConsultation(consultationId: number) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select().from(prescriptions).where(eq(prescriptions.consultationId, consultationId));
  // Join medicine data
  const enriched = await Promise.all(rows.map(async (p) => {
    const med = await getMedicineById(p.medicineId);
    return { ...p, medicine: med ?? null };
  }));
  return enriched;
}

// ─── Sales ────────────────────────────────────────────────────────────────────
export async function createSale(data: InsertSale) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.insert(sales).values(data);
}

export async function createSaleItem(data: InsertSaleItem) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.insert(saleItems).values(data);
}

export async function getSaleByTokenId(tokenId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(sales).where(eq(sales.tokenId, tokenId)).limit(1);
  return result[0] ?? undefined;
}

export async function getSaleItemsBySaleId(saleId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(saleItems).where(eq(saleItems.saleId, saleId));
}

export async function updateSaleStatus(id: number, status: string, dispensedAt?: Date) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.update(sales).set({ status: status as any, dispensedAt: dispensedAt ?? null }).where(eq(sales.id, id));
}

export async function getTodayRevenue() {
  const db = await getDb();
  if (!db) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const result = await db.select({ total: sql<number>`COALESCE(SUM(totalAmount), 0)` }).from(sales)
    .where(and(eq(sales.status, 'dispensed'), gte(sales.createdAt, today), lt(sales.createdAt, tomorrow)));
  return Number(result[0]?.total ?? 0);
}

export async function getRecentSales(limit = 10) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(sales).orderBy(desc(sales.createdAt)).limit(limit);
}

// ─── Notifications ────────────────────────────────────────────────────────────
export async function createNotification(data: InsertNotification) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.insert(notifications).values(data);
}

export async function getNotificationsForUser(recipientId: number, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(notifications).where(eq(notifications.recipientId, recipientId)).orderBy(desc(notifications.createdAt)).limit(limit);
}

export async function markNotificationRead(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
}

export async function markAllNotificationsRead(recipientId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.update(notifications).set({ isRead: true }).where(and(eq(notifications.recipientId, recipientId), eq(notifications.isRead, false)));
}

export async function getUnreadNotificationCount(recipientId: number) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.select({ count: sql<number>`count(*)` }).from(notifications)
    .where(and(eq(notifications.recipientId, recipientId), eq(notifications.isRead, false)));
  return Number(result[0]?.count ?? 0);
}

// ─── Cron Jobs ────────────────────────────────────────────────────────────────
export async function getCronJob(name: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(cronJobs).where(eq(cronJobs.name, name)).limit(1);
  return result[0] ?? undefined;
}

export async function upsertCronJob(name: string, taskUid: string) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.insert(cronJobs).values({ name, taskUid }).onDuplicateKeyUpdate({ set: { taskUid, updatedAt: new Date() } });
}

export async function updateCronJobLastRun(name: string) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.update(cronJobs).set({ lastRunAt: new Date() }).where(eq(cronJobs.name, name));
}

// ─── Dashboard Stats ──────────────────────────────────────────────────────────
export async function getDashboardStats() {
  const db = await getDb();
  if (!db) return { todayPatients: 0, pendingConsultations: 0, lowStockCount: 0, todayRevenue: 0 };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [todayPatientsResult, pendingResult, lowStockResult, revenueResult] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(patientTokens).where(and(gte(patientTokens.date, today), lt(patientTokens.date, tomorrow))),
    db.select({ count: sql<number>`count(*)` }).from(consultations).where(eq(consultations.status, 'pending')),
    db.select({ count: sql<number>`count(*)` }).from(medicines).where(and(eq(medicines.status, 'active'), sql`${medicines.stock} <= ${medicines.lowStockThreshold}`)),
    db.select({ total: sql<number>`COALESCE(SUM(totalAmount), 0)` }).from(sales).where(and(eq(sales.status, 'dispensed'), gte(sales.createdAt, today), lt(sales.createdAt, tomorrow))),
  ]);

  return {
    todayPatients: Number(todayPatientsResult[0]?.count ?? 0),
    pendingConsultations: Number(pendingResult[0]?.count ?? 0),
    lowStockCount: Number(lowStockResult[0]?.count ?? 0),
    todayRevenue: Number(revenueResult[0]?.total ?? 0),
  };
}
