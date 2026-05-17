import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, adminProcedure, router } from "./_core/trpc";
import { notifyOwner } from "./_core/notification";
import * as db from "./db";
import * as bcrypt from "bcryptjs";
import * as jose from "jose";
import { ENV } from "./_core/env";

// ─── HMS JWT helpers ──────────────────────────────────────────────────────────
const HMS_SECRET = new TextEncoder().encode(ENV.cookieSecret || "hms-secret-key-change-in-prod");
const HMS_COOKIE = "hms_session";

async function signHmsToken(payload: { id: number; email: string; role: string; name: string }) {
  return new jose.SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(HMS_SECRET);
}

async function verifyHmsToken(token: string) {
  try {
    const { payload } = await jose.jwtVerify(token, HMS_SECRET);
    return payload as { id: number; email: string; role: string; name: string };
  } catch {
    return null;
  }
}

// Middleware to get HMS user from cookie
const hmsUserProcedure = publicProcedure.use(async ({ ctx, next }) => {
  const cookieHeader = ctx.req.headers.cookie ?? "";
  const cookies = Object.fromEntries(cookieHeader.split(";").map(c => c.trim().split("=").map(decodeURIComponent)));
  const token = cookies[HMS_COOKIE];
  if (!token) throw new TRPCError({ code: "UNAUTHORIZED", message: "Not authenticated" });
  const payload = await verifyHmsToken(token);
  if (!payload) throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid session" });
  const user = await db.getClinicUserById(payload.id);
  if (!user || !user.isActive) throw new TRPCError({ code: "UNAUTHORIZED", message: "Account inactive" });
  if (!user.isApproved) throw new TRPCError({ code: "FORBIDDEN", message: "Account pending approval" });
  return next({ ctx: { ...ctx, hmsUser: user } });
});

// Role-specific procedures
const adminHmsProcedure = hmsUserProcedure.use(({ ctx, next }) => {
  if (ctx.hmsUser.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
  return next({ ctx });
});
const doctorProcedure = hmsUserProcedure.use(({ ctx, next }) => {
  if (ctx.hmsUser.role !== "doctor") throw new TRPCError({ code: "FORBIDDEN" });
  return next({ ctx });
});
const receptionistProcedure = hmsUserProcedure.use(({ ctx, next }) => {
  if (!["receptionist", "admin"].includes(ctx.hmsUser.role)) throw new TRPCError({ code: "FORBIDDEN" });
  return next({ ctx });
});
const pharmacistProcedure = hmsUserProcedure.use(({ ctx, next }) => {
  if (!["pharmacist", "admin"].includes(ctx.hmsUser.role)) throw new TRPCError({ code: "FORBIDDEN" });
  return next({ ctx });
});

// ─── Auth Router ──────────────────────────────────────────────────────────────
const hmsAuthRouter = router({
  login: publicProcedure
    .input(z.object({ email: z.string().email(), password: z.string().min(1) }))
    .mutation(async ({ input, ctx }) => {
      const user = await db.getClinicUserByEmail(input.email);
      if (!user) throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid credentials" });
      const valid = await bcrypt.compare(input.password, user.passwordHash);
      if (!valid) throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid credentials" });
      if (!user.isActive) throw new TRPCError({ code: "FORBIDDEN", message: "Account is inactive" });
      if (!user.isApproved && user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: "Account pending admin approval" });
      const token = await signHmsToken({ id: user.id, email: user.email, role: user.role, name: user.name });
      const cookieOpts = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(HMS_COOKIE, token, { ...cookieOpts, maxAge: 86400000 });
      return { id: user.id, name: user.name, email: user.email, role: user.role };
    }),

  me: publicProcedure.query(async ({ ctx }) => {
    const cookieHeader = ctx.req.headers.cookie ?? "";
    const cookies = Object.fromEntries(cookieHeader.split(";").map(c => c.trim().split("=").map(decodeURIComponent)));
    const token = cookies[HMS_COOKIE];
    if (!token) return null;
    const payload = await verifyHmsToken(token);
    if (!payload) return null;
    const user = await db.getClinicUserById(payload.id);
    if (!user || !user.isActive) return null;
    return { id: user.id, name: user.name, email: user.email, role: user.role, isApproved: user.isApproved, specialization: user.specialization };
  }),

  logout: publicProcedure.mutation(({ ctx }) => {
    const cookieOpts = getSessionCookieOptions(ctx.req);
    ctx.res.clearCookie(HMS_COOKIE, { ...cookieOpts, maxAge: -1 });
    return { success: true };
  }),

  register: publicProcedure
    .input(z.object({
      name: z.string().min(2),
      email: z.string().email(),
      password: z.string().min(6),
      role: z.enum(["doctor", "receptionist", "pharmacist"]),
      specialization: z.string().optional(),
      qualification: z.string().optional(),
      cnic: z.string().optional(),
      fee: z.number().optional(),
    }))
    .mutation(async ({ input }) => {
      const existing = await db.getClinicUserByEmail(input.email);
      if (existing) throw new TRPCError({ code: "CONFLICT", message: "Email already registered" });
      const passwordHash = await bcrypt.hash(input.password, 10);
      const isApproved = input.role !== "doctor"; // doctors need admin approval
      await db.createClinicUser({ ...input, passwordHash, isApproved });
      // Notify all admins
      const allUsers = await db.getAllClinicUsers();
      const admins = allUsers.filter(u => u.role === "admin");
      for (const admin of admins) {
        await db.createNotification({
          recipientId: admin.id,
          type: "user_registered",
          title: "New User Registration",
          message: `${input.name} (${input.role}) has registered and is awaiting approval.`,
          relatedId: null,
        });
      }
      return { success: true, requiresApproval: !isApproved };
    }),
});

// ─── Admin Router ─────────────────────────────────────────────────────────────
const adminRouter = router({
  getUsers: adminHmsProcedure
    .input(z.object({ role: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const users = await db.getAllClinicUsers();
      if (input?.role) return users.filter(u => u.role === input.role);
      return users;
    }),

  approveUser: adminHmsProcedure
    .input(z.object({ id: z.number(), approved: z.boolean() }))
    .mutation(async ({ input }) => {
      await db.updateClinicUser(input.id, { isApproved: input.approved });
      return { success: true };
    }),

  updateUserRole: adminHmsProcedure
    .input(z.object({ id: z.number(), role: z.enum(["admin", "doctor", "receptionist", "pharmacist"]) }))
    .mutation(async ({ input }) => {
      await db.updateClinicUser(input.id, { role: input.role });
      return { success: true };
    }),

  toggleUserActive: adminHmsProcedure
    .input(z.object({ id: z.number(), isActive: z.boolean() }))
    .mutation(async ({ input }) => {
      await db.updateClinicUser(input.id, { isActive: input.isActive });
      return { success: true };
    }),

  getDashboardStats: adminHmsProcedure.query(async () => {
    return db.getDashboardStats();
  }),

  getRecentSales: adminHmsProcedure.query(async () => {
    return db.getRecentSales(20);
  }),
});

// ─── Patients Router ──────────────────────────────────────────────────────────
const patientsRouter = router({
  getByClinic: hmsUserProcedure.query(async () => {
    return db.getAllTokensToday();
  }),

  getByCnic: hmsUserProcedure
    .input(z.object({ cnic: z.string() }))
    .query(async ({ input }) => {
      return db.getPatientByCnic(input.cnic);
    }),

  createToken: receptionistProcedure
    .input(z.object({
      patientName: z.string().min(1),
      age: z.number().min(0).max(150),
      cnic: z.string().min(1),
      contact: z.string().optional(),
      doctorId: z.number(),
      consultationType: z.enum(["general", "follow_up", "emergency"]).default("general"),
      visitType: z.enum(["new", "follow_up"]).default("new"),
    }))
    .mutation(async ({ input }) => {
      // Upsert patient
      let patient = await db.getPatientByCnic(input.cnic);
      if (!patient) {
        await db.createPatient({ name: input.patientName, age: input.age, cnic: input.cnic, contact: input.contact ?? null });
        patient = await db.getPatientByCnic(input.cnic);
      }
      if (!patient) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to create patient" });

      // Generate token number (today's count + 1)
      const todayCount = await db.getTodayTokenCount();
      const tokenNumber = todayCount + 1;

      await db.createPatientToken({
        tokenNumber,
        patientId: patient.id,
        doctorId: input.doctorId,
        consultationType: input.consultationType,
        visitType: input.visitType,
        status: "waiting",
        date: new Date(),
      });

      // Notify doctor
      await db.createNotification({
        recipientId: input.doctorId,
        type: "new_token",
        title: "New Patient Token",
        message: `Token #${String(tokenNumber).padStart(2, "0")} - ${input.patientName} has been assigned to your queue.`,
        relatedId: tokenNumber,
      });

      return { success: true, tokenNumber };
    }),

  getQueue: hmsUserProcedure
    .input(z.object({ doctorId: z.number().optional(), status: z.string().optional() }))
    .query(async ({ input }) => {
      if (input.doctorId) return db.getTokensByDoctor(input.doctorId, input.status);
      if (input.status) return db.getTokensByStatus(input.status);
      return db.getAllTokensToday();
    }),

  updateTokenStatus: hmsUserProcedure
    .input(z.object({ id: z.number(), status: z.enum(["waiting", "in_progress", "completed", "cancelled"]) }))
    .mutation(async ({ input }) => {
      await db.updateTokenStatus(input.id, input.status);
      return { success: true };
    }),

  getPatientById: hmsUserProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => db.getPatientById(input.id)),

  getDoctors: hmsUserProcedure.query(async () => db.getDoctors()),
});

// ─── Consultations Router ─────────────────────────────────────────────────────
const consultationsRouter = router({
  getMyQueue: hmsUserProcedure.query(async ({ ctx }) => {
    const doctorId = ctx.hmsUser.id;
    const tokens = await db.getTokensByDoctor(doctorId);
    return tokens;
  }),

  getByToken: hmsUserProcedure
    .input(z.object({ tokenId: z.number() }))
    .query(async ({ input }) => {
      return db.getConsultationByTokenId(input.tokenId);
    }),

  create: doctorProcedure
    .input(z.object({
      tokenId: z.number(),
      patientId: z.number(),
      notes: z.string().optional(),
      diagnosis: z.string().optional(),
      followUpDate: z.date().optional(),
      medicines: z.array(z.object({
        medicineId: z.number(),
        quantity: z.number().min(1),
        dosage: z.string(),
        instructions: z.string().optional(),
      })),
    }))
    .mutation(async ({ input, ctx }) => {
      const doctorId = ctx.hmsUser.id;

      // Create consultation
      await db.createConsultation({
        tokenId: input.tokenId,
        patientId: input.patientId,
        doctorId,
        notes: input.notes ?? null,
        diagnosis: input.diagnosis ?? null,
        followUpDate: input.followUpDate ?? null,
        status: "completed",
      });

      const consultation = await db.getConsultationByTokenId(input.tokenId);
      if (!consultation) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Create prescriptions
      for (const med of input.medicines) {
        await db.createPrescription({
          consultationId: consultation.id,
          medicineId: med.medicineId,
          quantity: med.quantity,
          dosage: med.dosage,
          instructions: med.instructions ?? null,
        });
      }

      // Mark token as completed
      await db.updateTokenStatus(input.tokenId, "completed");

      // Notify pharmacists
      const allUsers = await db.getAllClinicUsers();
      const pharmacists = allUsers.filter(u => u.role === "pharmacist" && u.isActive && u.isApproved);
      const token = await db.getTokenById(input.tokenId);
      const patient = token ? await db.getPatientById(token.patientId) : null;

      for (const pharmacist of pharmacists) {
        await db.createNotification({
          recipientId: pharmacist.id,
          type: "prescription_ready",
          title: "Prescription Ready",
          message: `Prescription for ${patient?.name ?? "patient"} (Token #${String(token?.tokenNumber ?? 0).padStart(2, "0")}) is ready for dispensing.`,
          relatedId: consultation.id,
        });
      }

      return { success: true, consultationId: consultation.id };
    }),

  getPrescriptions: hmsUserProcedure
    .input(z.object({ consultationId: z.number() }))
    .query(async ({ input }) => {
      return db.getPrescriptionsByConsultation(input.consultationId);
    }),

  getHistory: hmsUserProcedure.query(async ({ ctx }) => {
    return db.getConsultationsByDoctor(ctx.hmsUser.id);
  }),
});

// ─── Medicines Router ─────────────────────────────────────────────────────────
const medicinesRouter = router({
  list: hmsUserProcedure
    .input(z.object({ activeOnly: z.boolean().optional() }).optional())
    .query(async ({ input }) => {
      return db.getAllMedicines(input?.activeOnly ?? false);
    }),

  getById: hmsUserProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => db.getMedicineById(input.id)),

  create: adminHmsProcedure
    .input(z.object({
      name: z.string().min(1),
      genericName: z.string().optional(),
      brandName: z.string().optional(),
      strength: z.string().optional(),
      dosageForm: z.enum(["tablet", "capsule", "syrup", "injection", "cream", "drops", "inhaler", "other"]),
      category: z.string().optional(),
      requiresRx: z.boolean().default(false),
      baseUnit: z.enum(["tablet", "capsule", "ml", "mg", "unit"]).default("tablet"),
      stock: z.number().min(0).default(0),
      lowStockThreshold: z.number().min(1).default(10),
      price: z.number().min(0),
      expiryDate: z.date().optional(),
      status: z.enum(["active", "inactive"]).default("active"),
    }))
    .mutation(async ({ input }) => {
      await db.createMedicine({
        ...input,
        genericName: input.genericName ?? null,
        brandName: input.brandName ?? null,
        strength: input.strength ?? null,
        category: input.category ?? null,
        expiryDate: input.expiryDate ?? null,
      });
      return { success: true };
    }),

  update: adminHmsProcedure
    .input(z.object({
      id: z.number(),
      name: z.string().min(1).optional(),
      genericName: z.string().optional(),
      brandName: z.string().optional(),
      strength: z.string().optional(),
      dosageForm: z.enum(["tablet", "capsule", "syrup", "injection", "cream", "drops", "inhaler", "other"]).optional(),
      category: z.string().optional(),
      requiresRx: z.boolean().optional(),
      baseUnit: z.enum(["tablet", "capsule", "ml", "mg", "unit"]).optional(),
      stock: z.number().min(0).optional(),
      lowStockThreshold: z.number().min(1).optional(),
      price: z.number().min(0).optional(),
      expiryDate: z.date().optional(),
      status: z.enum(["active", "inactive"]).optional(),
    }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.updateMedicine(id, data);
      return { success: true };
    }),

  delete: adminHmsProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.deleteMedicine(input.id);
      return { success: true };
    }),

  getLowStock: hmsUserProcedure.query(async () => {
    return db.getLowStockMedicines();
  }),
});

// ─── Pharmacy Router ──────────────────────────────────────────────────────────
const pharmacyRouter = router({
  getPrescriptionByToken: pharmacistProcedure
    .input(z.object({ tokenNumber: z.number() }))
    .query(async ({ input }) => {
      const tokens = await db.getAllTokensToday();
      const token = tokens.find(t => t.tokenNumber === input.tokenNumber);
      if (!token) throw new TRPCError({ code: "NOT_FOUND", message: "Token not found" });
      const consultation = await db.getConsultationByTokenId(token.id);
      if (!consultation) throw new TRPCError({ code: "NOT_FOUND", message: "No prescription found for this token" });
      const prescriptionItems = await db.getPrescriptionsByConsultation(consultation.id);
      const patient = await db.getPatientById(token.patientId);
      const medicineDetails = await Promise.all(
        prescriptionItems.map(async p => {
          const med = await db.getMedicineById(p.medicineId);
          return { ...p, medicine: med };
        })
      );
      return { token, consultation, patient, prescriptions: medicineDetails };
    }),

  dispense: pharmacistProcedure
    .input(z.object({
      tokenId: z.number(),
      patientId: z.number(),
      items: z.array(z.object({
        medicineId: z.number(),
        quantity: z.number().min(1),
        unitPrice: z.number(),
      })),
      taxRate: z.number().min(0).max(100).default(0),
    }))
    .mutation(async ({ input, ctx }) => {
      const pharmacistId = ctx.hmsUser.id;

      // Validate stock
      for (const item of input.items) {
        const med = await db.getMedicineById(item.medicineId);
        if (!med) throw new TRPCError({ code: "NOT_FOUND", message: `Medicine not found` });
        if (med.stock < item.quantity) throw new TRPCError({ code: "BAD_REQUEST", message: `Insufficient stock for ${med.name}` });
      }

      const subtotal = input.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      const tax = (subtotal * input.taxRate) / 100;
      const totalAmount = subtotal + tax;

      // Create sale
      await db.createSale({
        tokenId: input.tokenId,
        patientId: input.patientId,
        pharmacistId,
        subtotal,
        tax,
        totalAmount,
        status: "dispensed",
        dispensedAt: new Date(),
      });

      const sale = await db.getSaleByTokenId(input.tokenId);
      if (!sale) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Create sale items and deduct stock
      for (const item of input.items) {
        await db.createSaleItem({ saleId: sale.id, medicineId: item.medicineId, quantity: item.quantity, unitPrice: item.unitPrice, total: item.unitPrice * item.quantity });
        await db.deductMedicineStock(item.medicineId, item.quantity);
      }

      return { success: true, saleId: sale.id, totalAmount };
    }),

  getReceipt: hmsUserProcedure
    .input(z.object({ tokenId: z.number() }))
    .query(async ({ input }) => {
      const sale = await db.getSaleByTokenId(input.tokenId);
      if (!sale) return null;
      const items = await db.getSaleItemsBySaleId(sale.id);
      const itemsWithMedicine = await Promise.all(items.map(async item => {
        const med = await db.getMedicineById(item.medicineId);
        return { ...item, medicine: med };
      }));
      const token = await db.getTokenById(input.tokenId);
      const patient = token ? await db.getPatientById(token.patientId) : null;
      return { sale, items: itemsWithMedicine, token, patient };
    }),

  getSaleStats: pharmacistProcedure.query(async () => {
    return { todayRevenue: await db.getTodayRevenue(), recentSales: await db.getRecentSales(10) };
  }),
});

// ─── Notifications Router ─────────────────────────────────────────────────────
const notificationsRouter = router({
  list: hmsUserProcedure.query(async ({ ctx }) => {
    return db.getNotificationsForUser(ctx.hmsUser.id);
  }),

  unreadCount: hmsUserProcedure.query(async ({ ctx }) => {
    const count = await db.getUnreadNotificationCount(ctx.hmsUser.id);
    return { count };
  }),

  markRead: hmsUserProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.markNotificationRead(input.id);
      return { success: true };
    }),

  markAllRead: hmsUserProcedure.mutation(async ({ ctx }) => {
    await db.markAllNotificationsRead(ctx.hmsUser.id);
    return { success: true };
  }),
});

// ─── App Router ───────────────────────────────────────────────────────────────
export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  hmsAuth: hmsAuthRouter,
  admin: adminRouter,
  patients: patientsRouter,
  consultations: consultationsRouter,
  medicines: medicinesRouter,
  pharmacy: pharmacyRouter,
  notifications: notificationsRouter,
});

export type AppRouter = typeof appRouter;
