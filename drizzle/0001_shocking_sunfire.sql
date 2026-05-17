CREATE TABLE `clinic_users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(320) NOT NULL,
	`passwordHash` varchar(255) NOT NULL,
	`role` enum('admin','doctor','receptionist','pharmacist') NOT NULL,
	`specialization` varchar(255),
	`qualification` varchar(255),
	`cnic` varchar(20),
	`fee` float,
	`isApproved` boolean NOT NULL DEFAULT false,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `clinic_users_id` PRIMARY KEY(`id`),
	CONSTRAINT `clinic_users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `consultations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tokenId` int NOT NULL,
	`patientId` int NOT NULL,
	`doctorId` int NOT NULL,
	`notes` text,
	`diagnosis` text,
	`followUpDate` timestamp,
	`status` enum('pending','completed') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `consultations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cron_jobs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`taskUid` varchar(65),
	`isActive` boolean NOT NULL DEFAULT true,
	`lastRunAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cron_jobs_id` PRIMARY KEY(`id`),
	CONSTRAINT `cron_jobs_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `medicines` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`genericName` varchar(255),
	`brandName` varchar(255),
	`strength` varchar(100),
	`dosageForm` enum('tablet','capsule','syrup','injection','cream','drops','inhaler','other') NOT NULL,
	`category` varchar(100),
	`requiresRx` boolean NOT NULL DEFAULT false,
	`baseUnit` enum('tablet','capsule','ml','mg','unit') NOT NULL DEFAULT 'tablet',
	`stock` int NOT NULL DEFAULT 0,
	`lowStockThreshold` int NOT NULL DEFAULT 10,
	`price` float NOT NULL,
	`expiryDate` timestamp,
	`status` enum('active','inactive') NOT NULL DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `medicines_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`recipientId` int NOT NULL,
	`type` enum('new_token','prescription_ready','low_stock','user_registered','consultation_complete') NOT NULL,
	`title` varchar(255) NOT NULL,
	`message` text NOT NULL,
	`isRead` boolean NOT NULL DEFAULT false,
	`relatedId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `patient_tokens` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tokenNumber` int NOT NULL,
	`patientId` int NOT NULL,
	`doctorId` int NOT NULL,
	`consultationType` enum('general','follow_up','emergency') NOT NULL DEFAULT 'general',
	`visitType` enum('new','follow_up') NOT NULL DEFAULT 'new',
	`status` enum('waiting','in_progress','completed','cancelled') NOT NULL DEFAULT 'waiting',
	`date` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `patient_tokens_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `patients` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`age` int NOT NULL,
	`cnic` varchar(20) NOT NULL,
	`contact` varchar(20),
	`address` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `patients_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `prescriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`consultationId` int NOT NULL,
	`medicineId` int NOT NULL,
	`quantity` int NOT NULL,
	`dosage` varchar(255) NOT NULL,
	`instructions` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `prescriptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sale_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`saleId` int NOT NULL,
	`medicineId` int NOT NULL,
	`quantity` int NOT NULL,
	`unitPrice` float NOT NULL,
	`total` float NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sale_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sales` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tokenId` int NOT NULL,
	`patientId` int NOT NULL,
	`pharmacistId` int NOT NULL,
	`subtotal` float NOT NULL,
	`tax` float NOT NULL DEFAULT 0,
	`totalAmount` float NOT NULL,
	`status` enum('pending','dispensed') NOT NULL DEFAULT 'pending',
	`dispensedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sales_id` PRIMARY KEY(`id`)
);
