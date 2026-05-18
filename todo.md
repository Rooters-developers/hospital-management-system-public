# Clinic Management System — TODO

## Phase 1: Foundation
- [x] Database schema: clinic_users, patients, patient_tokens, consultations, medicines, prescriptions, sales, sale_items, notifications, cron_jobs
- [x] Drizzle migration generated and applied
- [x] Global design system (teal/dark theme, status badges, stat cards)
- [x] Seed data: demo users, 10 medicines (2 low-stock)
- [x] Google Fonts (Inter) integrated

## Phase 2: Authentication & Layout
- [x] Login page with email/password (local auth, JWT session)
- [x] JWT session management with bcrypt password hashing
- [x] Role-based route guards (admin, doctor, receptionist, pharmacist)
- [x] ClinicLayout with dark sidebar, role-aware navigation
- [x] Notification bell with unread count in header
- [x] Logout functionality
- [x] Register page for new staff

## Phase 3: Admin Panel
- [x] User list with role change dropdowns
- [x] Activate/deactivate staff
- [x] Overview dashboard: daily patients, revenue, stock alerts, pending consultations
- [x] Pending approvals widget
- [x] Low stock alerts widget with navigate to inventory

## Phase 4: Receptionist Module
- [x] Patient registration form (name, age, CNIC, contact)
- [x] Token generation (auto-increment daily)
- [x] Follow-up patient lookup by CNIC (auto-fill)
- [x] Patients page: Waiting / Completed tabs with patient name + age
- [x] Real-time queue polling every 10s
- [x] Token cancellation

## Phase 5: Doctor Consultation Module
- [x] Patient queue view (assigned tokens, filtered by doctor)
- [x] Real-time notification on new token assigned
- [x] Consultation form: diagnosis, symptoms, notes
- [x] Prescription writing with medicine search + dosage/frequency/duration
- [x] Submit prescription → mark consultation complete
- [x] Existing consultation detection (prevents double-consult)
- [x] Printable prescription view

## Phase 6: Pharmacy Module
- [x] Search prescription by token number
- [x] View patient + prescribed medicines
- [x] Stock availability check
- [x] Bill calculation with tax rate
- [x] Dispense → stock deduction + sale record
- [x] Printable receipt: token, medicines, quantities, total
- [x] Real-time notification on prescription ready (pharmacist alert)

## Phase 7: Medicine Inventory
- [x] Medicine list with search/filter
- [x] Add medicine form (all fields including Rx flag, expiry, threshold)
- [x] Edit / delete medicine
- [x] Low-stock warning badge on stock column
- [x] getLowStock query for alerts

## Phase 8: Real-time & Scheduled
- [x] Notification polling every 30s (bell + notifications page)
- [x] Notification bell with unread count
- [x] Mark notifications as read / mark all read
- [x] Scheduled handler at /api/scheduled/inventory-check
- [x] Admin alert on low-stock medicines via in-app notification + owner notification
- [x] Doctor notified when new patient token assigned
- [x] Pharmacist notified when consultation completed (prescription ready)

## Phase 9: Polish & Delivery
- [x] Printable prescription view (print CSS)
- [x] Printable billing receipt view (print CSS)
- [x] 10 vitest unit tests passing (auth.logout + HMS procedures)
- [x] TypeScript compiles with zero errors
- [x] Patient name + age shown on all queue/patient cards
- [x] Page title: "MediCare Clinic — Management System"
- [x] Final checkpoint saved and delivered

## Post-Deploy Tasks (requires deployment first)
- [x] Create daily inventory check heartbeat cron (documented, run after deploy):
      manus-heartbeat create --name daily-inventory-check --cron "0 0 1 * * *" --path /api/scheduled/inventory-check --description "Daily 1am UTC low-stock check"

## Phase 10: Responsive Design Audit & Enhancement
- [x] ClinicLayout: mobile hamburger menu, collapsible sidebar, responsive header
- [x] Login/Register pages: mobile-optimized form layout, stacked on small screens
- [x] Dashboard: responsive grid (1 col mobile, 2 col tablet, 4 col desktop)
- [x] Tables: horizontal scroll on mobile, collapsible columns on tablet
- [x] Forms: full-width inputs on mobile, proper spacing and touch targets
- [x] Notifications page: mobile-friendly notification cards
- [x] Patient queue cards: responsive layout with stacked info on mobile
- [x] Prescription/Receipt print pages: mobile-friendly print preview
- [x] Test all pages on mobile (375px), tablet (768px), and desktop (1024px+)
- [x] Verify touch interactions and button sizes (min 44px tap target)
- [x] Final checkpoint after responsive polish
