# Product Requirements Document (PRD): Simple Delivery Note WebApp

## 1. Project Overview
A lightweight, web-based internal tool for generating and managing professional English-language Delivery Notes. The system supports barcode scanning for items, bulk data upload via Excel, and a multi-level approval workflow.

**Tech Stack:**
- **Frontend/Backend:** Node.js (Next.js or Express recommended)
- **Styling:** Tailwind CSS
- **Database & Auth:** Supabase
- **Hosting:** Vercel

---

## 2. Core Features & User Stories

### 2.1 Project Data Management (Admin/Staff)
- **Objective:** Upload master data for the entire project.
- **Requirement:** Interface to upload Excel files containing: `piece mark No.`, `description`, `total quantity`, `unit`, and `net weight (kg.)`.
- **Logic:** This data serves as the "Source of Truth." When a user scans/types a `piece mark No.` in the delivery module, the system must auto-fill the `description`, `unit`, and `net weight`.

### 2.2 Delivery Note Entry & Barcode Scanning
- **Objective:** Create a new delivery record.
- **Input Fields (Manual):**
    - Delivery Date, Vehicle Registration No., Driver Name.
    - Delivery Note No. (Auto-gen or Manual), Ref No., JOB No.
    - Project Name, Customer Name, Contract No.
    - Sender Name, Department, Remarks.
    - Prepared By, Checked By, Approved By (with dates).
- **Item Entry:**
    - Input via typing or **Barcode/QR Scanning**.
    - User enters `piece mark No.` and `quantity`.
    - System validates against Project Data (from Feature 2.1).

### 2.3 Delivery Note View & Document Layout
- **Objective:** Generate a professional English delivery note for printing/PDF.
- **Header Info:** All fields from 2.2.
- **Items Table:**
    - Columns: No., Piece Mark No., Description, Quantity, Unit, Net Weight (kg.).
    - **Footer:** Sum of Total Quantity and Total Net Weight.
- **Signatures Section:**
    - Sender (Name, Dept, Date, Signature Line).
    - Receiver (Name, Dept, Date, Signature Line).
    - Prepared By, Checked By, Approved By (Name, Date, Signature Line).
- **Standard Footnote:**
    - *"Note: Original to Customer, 1 copy to Accounting Dept, 1 copy to Security Guard House."*

### 2.4 User Management (Admin Only)
- **Objective:** Control access to the application.
- **Features:** Create, Update, Delete users. Assign roles (Admin vs. Staff).

---

## 3. Database Schema (Supabase)

### Table: `projects_master` (Master Data)
- `id` (UUID, PK)
- `piece_mark` (String, Unique)
- `description` (Text)
- `total_qty` (Float)
- `unit` (String)
- `net_weight` (Float)
- `project_id` (String)

### Table: `delivery_notes`
- `id` (UUID, PK)
- `dn_number` (String, Unique)
- `delivery_date` (Date)
- `vehicle_reg` (String)
- `driver_name` (String)
- `ref_no` (String)
- `job_no` (String)
- `project_name` (String)
- `customer_name` (String)
- `contract_no` (String)
- `remarks` (Text)
- `sender_name` (String)
- `sender_dept` (String)
- `prepared_by` (String)
- `checked_by` (String)
- `approved_by` (String)
- `status` (Enum: Draft, Checked, Approved)

### Table: `delivery_items`
- `id` (UUID, PK)
- `dn_id` (FK to delivery_notes)
- `piece_mark` (String)
- `quantity` (Float)
- `weight_at_time` (Float) -- Snapshot of weight from master

---

## 4. UI/UX Requirements
- **Language:** 100% English.
- **Design:** Clean, industrial look using Tailwind CSS.
- **Responsive:** Document view must be optimized for A4 Printing. Data entry must be mobile-friendly for barcode scanning.

---

## 5. Non-Functional Requirements
- **Security:** Row Level Security (RLS) in Supabase to protect project data.
- **Performance:** Quick look-up for Piece Mark numbers during scanning.
- **Deployment:** Continuous Integration via GitHub to Vercel.
