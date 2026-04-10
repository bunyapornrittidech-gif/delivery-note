export interface DeliveryNote {
  id: string
  dn_number: string
  delivery_date: string
  vehicle_reg: string
  driver_name: string
  ref_no: string
  job_no: string
  project_name: string
  customer_name: string
  contract_no: string
  remarks: string
  sender_name: string
  sender_dept: string
  prepared_by: string
  checked_by: string
  approved_by: string
  status: "Draft" | "Checked" | "Approved"
  checked_at?: string
  approved_at?: string
  created_at?: string
}

export interface DeliveryItem {
  id: string
  dn_id: string
  piece_mark: string
  description: string
  quantity: number
  unit: string
  weight_at_time: number
}

export interface DeliveryItemInput {
  piece_mark: string
  description: string
  quantity: number
  unit: string
  weight_at_time: number
}

export interface ProjectMaster {
  id: string
  piece_mark: string
  description: string
  total_qty: number
  unit: string
  net_weight: number
  job_no: string
}

export interface Project {
  id: string
  job_no: string
  project_name: string
  customer_name: string
  contract_no: string
  created_at?: string
}

export interface UserProfile {
  id: string
  email: string
  full_name: string
  role: "Admin" | "Staff"
  created_at: string
}

export interface DashboardStats {
  totalNotes: number
  draftCount: number
  checkedCount: number
  approvedCount: number
}
