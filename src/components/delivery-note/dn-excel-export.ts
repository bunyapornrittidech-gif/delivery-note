import * as XLSX from "xlsx"
import type { DeliveryNote, DeliveryItem } from "@/types"
import { COMPANY_INFO } from "@/lib/constants"

function formatDateShort(date: string): string {
  const d = new Date(date)
  const day = String(d.getDate()).padStart(2, "0")
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ]
  const month = months[d.getMonth()]
  const year = d.getFullYear()
  return `${day}-${month}-${year}`
}

export function generateDnExcel(
  note: DeliveryNote,
  items: DeliveryItem[],
): XLSX.WorkBook {
  const rows: (string | number)[][] = []

  rows.push([COMPANY_INFO.name, "", "", "", "", "", "Date :", formatDateShort(note.delivery_date)])
  rows.push([COMPANY_INFO.address, "", "", "", "", "", "", "1 OF 1"])
  rows.push([COMPANY_INFO.city, "", "", "", "", "", "Register No. :", note.vehicle_reg || ""])
  rows.push([COMPANY_INFO.tel, "", "", "", "", "", "Driver Name :", note.driver_name || ""])
  rows.push([COMPANY_INFO.fax, "", "", "", "", "", "Delivery Note No. :", note.dn_number])
  rows.push([])

  rows.push(["DELIVER TO :", note.customer_name, "", "", "", "", "Reference No. :", note.ref_no || ""])
  rows.push(["CONTRACT NO :", note.contract_no || "", "", "", "", "", "JOB NO. :", note.job_no || ""])
  rows.push(["Project Title :", note.project_name, "", "", "", "", "Remarks :", note.remarks || ""])
  rows.push([])

  rows.push([
    "Item No.",
    "Piece Mark No.",
    "Description",
    "Q'ty",
    "Unit",
    "Packing Style",
    "Net Weight (Kgs.)",
    "Gross Weight (Kgs.)",
  ])

  items.forEach((item, idx) => {
    rows.push([
      idx + 1,
      item.piece_mark,
      item.description,
      item.quantity,
      item.unit,
      "",
      parseFloat(item.weight_at_time.toFixed(2)),
      parseFloat((item.weight_at_time * item.quantity).toFixed(2)),
    ])
  })

  const emptyCount = Math.max(0, 18 - items.length)
  for (let i = 0; i < emptyCount; i++) {
    rows.push(["", "", "", "", "", "", "", ""])
  }

  const totalQty = items.reduce((sum, i) => sum + i.quantity, 0)
  const totalNet = items.reduce((sum, i) => sum + i.weight_at_time, 0)
  const totalGross = items.reduce(
    (sum, i) => sum + i.weight_at_time * i.quantity,
    0,
  )
  rows.push([
    "TOTAL",
    "",
    "",
    totalQty,
    "",
    "",
    parseFloat(totalNet.toFixed(2)),
    parseFloat(totalGross.toFixed(2)),
  ])
  rows.push([])

  rows.push(["Delivered By", "", "Received By", "", "Remarks :", note.remarks || ""])
  rows.push(["Signature :", "", "Signature :"])
  rows.push(["Name :", note.sender_name || "", "Name :"])
  rows.push(["Department :", note.sender_dept || "", "Department :"])
  rows.push(["Date :", "", "Date :"])
  rows.push([])

  rows.push([
    "Prepared by :",
    note.prepared_by || "",
    "Reviewed by :",
    note.checked_by || "",
    "Approved by :",
    note.approved_by || "",
  ])
  rows.push([
    "Date :",
    "",
    "Date :",
    "",
    "Date :",
    "",
  ])

  const ws = XLSX.utils.aoa_to_sheet(rows)

  ws["!cols"] = [
    { wch: 16 },
    { wch: 22 },
    { wch: 32 },
    { wch: 8 },
    { wch: 8 },
    { wch: 14 },
    { wch: 16 },
    { wch: 16 },
  ]

  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 5 } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: 5 } },
    { s: { r: 4, c: 0 }, e: { r: 4, c: 5 } },

    { s: { r: 6, c: 0 }, e: { r: 6, c: 0 } },
    { s: { r: 6, c: 1 }, e: { r: 6, c: 5 } },
    { s: { r: 7, c: 0 }, e: { r: 7, c: 0 } },
    { s: { r: 7, c: 1 }, e: { r: 7, c: 5 } },
    { s: { r: 8, c: 0 }, e: { r: 8, c: 0 } },
    { s: { r: 8, c: 1 }, e: { r: 8, c: 5 } },

    { s: { r: 10 + items.length + emptyCount, c: 0 }, e: { r: 10 + items.length + emptyCount, c: 2 } },
  ]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Delivery Note")
  return wb
}

export function downloadExcel(wb: XLSX.WorkBook, filename: string): void {
  XLSX.writeFile(wb, filename)
}
