import { z } from "zod/v4"

export const deliveryNoteSchema = z.object({
  dn_number: z.string().min(1, "DN Number is required"),
  delivery_date: z.string().min(1, "Delivery Date is required"),
  vehicle_reg: z.string().optional().default(""),
  driver_name: z.string().optional().default(""),
  ref_no: z.string().optional().default(""),
  job_no: z.string().min(1, "Job No. is required"),
  project_name: z.string().min(1, "Project Name is required"),
  customer_name: z.string().min(1, "Customer Name is required"),
  contract_no: z.string().optional().default(""),
  remarks: z.string().optional().default(""),
  sender_name: z.string().optional().default(""),
  sender_dept: z.string().optional().default(""),
  prepared_by: z.string().optional().default(""),
  checked_by: z.string().optional().default(""),
  approved_by: z.string().optional().default(""),
})

export const deliveryItemSchema = z.object({
  piece_mark: z.string().min(1, "Piece Mark is required"),
  description: z.string().min(1, "Description is required"),
  quantity: z.number().positive("Quantity must be positive"),
  unit: z.string().min(1, "Unit is required"),
  weight_at_time: z.number().nonnegative("Weight must be non-negative"),
})

export type DeliveryNoteFormData = z.infer<typeof deliveryNoteSchema>
export type DeliveryItemFormData = z.infer<typeof deliveryItemSchema>
