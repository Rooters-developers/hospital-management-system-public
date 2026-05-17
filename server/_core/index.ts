import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { sdk } from "./sdk";
import * as db from "../db";
import { notifyOwner } from "./notification";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);
  registerOAuthRoutes(app);

  // ─── Scheduled: Daily Inventory Check ──────────────────────────────────────
  app.post("/api/scheduled/inventory-check", async (req, res) => {
    try {
      const user = await sdk.authenticateRequest(req);
      if (!user.isCron) return res.status(403).json({ error: "cron-only" });

      await db.updateCronJobLastRun("daily-inventory-check");

      const lowStockMeds = await db.getLowStockMedicines();
      if (lowStockMeds.length === 0) {
        return res.json({ ok: true, message: "All medicines adequately stocked" });
      }

      const medList = lowStockMeds.map(m => `• ${m.name} (${m.strength ?? ""}) — ${m.stock} ${m.baseUnit}s remaining (threshold: ${m.lowStockThreshold})`).join("\n");

      // Notify all admins in-app
      const allUsers = await db.getAllClinicUsers();
      const admins = allUsers.filter(u => u.role === "admin" && u.isActive);
      for (const admin of admins) {
        await db.createNotification({
          recipientId: admin.id,
          type: "low_stock",
          title: `Low Stock Alert — ${lowStockMeds.length} Medicine${lowStockMeds.length > 1 ? "s" : ""}`,
          message: `The following medicines are running low:\n${medList}`,
          relatedId: null,
        });
      }

      // Also notify the platform owner
      await notifyOwner({
        title: `Clinic Low Stock Alert — ${lowStockMeds.length} item(s)`,
        content: `Daily inventory check found ${lowStockMeds.length} medicine(s) below threshold:\n\n${medList}`,
      });

      return res.json({ ok: true, lowStockCount: lowStockMeds.length });
    } catch (err: any) {
      console.error("[Scheduled] inventory-check error:", err);
      return res.status(500).json({ error: err?.message ?? "unknown", timestamp: new Date().toISOString() });
    }
  });

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
