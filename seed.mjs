import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

dotenv.config();

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection);

console.log("🌱 Seeding demo data...");

// Hash passwords
const adminHash = await bcrypt.hash("admin123", 10);
const doctorHash = await bcrypt.hash("doctor123", 10);
const receptionistHash = await bcrypt.hash("recept123", 10);
const pharmacistHash = await bcrypt.hash("pharma123", 10);

// Insert clinic users
await connection.execute(`
  INSERT INTO clinic_users (name, email, passwordHash, role, specialization, qualification, fee, isApproved, isActive, createdAt, updatedAt)
  VALUES
    ('Dr. Admin', 'admin@clinic.com', ?, 'admin', NULL, NULL, NULL, 1, 1, NOW(), NOW()),
    ('Sarah Ahmed', 'doctor@clinic.com', ?, 'doctor', 'General Medicine', 'MBBS, FCPS', 500, 1, 1, NOW(), NOW()),
    ('Ali Hassan', 'receptionist@clinic.com', ?, 'receptionist', NULL, NULL, NULL, 1, 1, NOW(), NOW()),
    ('Fatima Malik', 'pharmacist@clinic.com', ?, 'pharmacist', NULL, NULL, NULL, 1, 1, NOW(), NOW())
  ON DUPLICATE KEY UPDATE name=VALUES(name)
`, [adminHash, doctorHash, receptionistHash, pharmacistHash]);

console.log("✅ Demo users created");

// Insert medicines
await connection.execute(`
  INSERT INTO medicines (name, genericName, brandName, strength, dosageForm, category, requiresRx, baseUnit, stock, lowStockThreshold, price, status, createdAt, updatedAt)
  VALUES
    ('Paracetamol', 'Acetaminophen', 'Panadol', '500mg', 'tablet', 'Painkiller', 0, 'tablet', 200, 20, 5.00, 'active', NOW(), NOW()),
    ('Amoxicillin', 'Amoxicillin', 'Amoxil', '500mg', 'capsule', 'Antibiotic', 1, 'capsule', 150, 15, 15.00, 'active', NOW(), NOW()),
    ('Ibuprofen', 'Ibuprofen', 'Brufen', '400mg', 'tablet', 'Painkiller', 0, 'tablet', 100, 20, 8.00, 'active', NOW(), NOW()),
    ('Omeprazole', 'Omeprazole', 'Risek', '20mg', 'capsule', 'Antacid', 1, 'capsule', 80, 10, 12.00, 'active', NOW(), NOW()),
    ('Metformin', 'Metformin HCl', 'Glucophage', '500mg', 'tablet', 'Antidiabetic', 1, 'tablet', 5, 10, 10.00, 'active', NOW(), NOW()),
    ('Cetirizine', 'Cetirizine HCl', 'Zyrtec', '10mg', 'tablet', 'Antihistamine', 0, 'tablet', 120, 15, 6.00, 'active', NOW(), NOW()),
    ('Amlodipine', 'Amlodipine', 'Norvasc', '5mg', 'tablet', 'Antihypertensive', 1, 'tablet', 8, 15, 18.00, 'active', NOW(), NOW()),
    ('Azithromycin', 'Azithromycin', 'Zithromax', '250mg', 'tablet', 'Antibiotic', 1, 'tablet', 60, 10, 25.00, 'active', NOW(), NOW()),
    ('Vitamin C', 'Ascorbic Acid', 'Celin', '500mg', 'tablet', 'Vitamin', 0, 'tablet', 300, 30, 3.00, 'active', NOW(), NOW()),
    ('Cough Syrup', 'Dextromethorphan', 'Benylin', '15mg/5ml', 'syrup', 'Other', 0, 'ml', 40, 10, 45.00, 'active', NOW(), NOW())
  ON DUPLICATE KEY UPDATE name=VALUES(name)
`);

console.log("✅ Demo medicines created");

// Insert cron_jobs placeholder
await connection.execute(`
  INSERT INTO cron_jobs (name, taskUid, isActive, createdAt, updatedAt)
  VALUES ('daily-inventory-check', NULL, 1, NOW(), NOW())
  ON DUPLICATE KEY UPDATE name=VALUES(name)
`);

console.log("✅ Cron job placeholder created");
console.log("🎉 Seeding complete!");

await connection.end();
