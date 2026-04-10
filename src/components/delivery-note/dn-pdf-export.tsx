"use client"

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  pdf,
} from "@react-pdf/renderer"
import type { DeliveryNote, DeliveryItem } from "@/types"
import { COMPANY_INFO } from "@/lib/constants"

const styles = StyleSheet.create({
  page: {
    fontSize: 9,
    padding: 30,
    fontFamily: "Helvetica",
  },
  border: {
    border: "1px solid black",
  },
  headerRow: {
    flexDirection: "row",
    borderBottom: "1px solid black",
  },
  headerLeft: {
    width: "58%",
    padding: 6,
    borderRight: "1px solid black",
  },
  headerRight: {
    width: "42%",
    padding: 6,
  },
  companyName: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    marginBottom: 2,
  },
  companyDetail: {
    fontSize: 8,
    lineHeight: 1.4,
  },
  metaRow: {
    flexDirection: "row",
    marginBottom: 2,
  },
  metaLabel: {
    width: "45%",
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
  },
  metaValue: {
    width: "55%",
    fontSize: 9,
  },
  deliverToSection: {
    flexDirection: "row",
    borderBottom: "1px solid black",
  },
  deliverToLeft: {
    width: "58%",
    padding: 6,
    borderRight: "1px solid black",
  },
  deliverToRight: {
    width: "42%",
    padding: 6,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottom: "1px solid black",
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
  },
  tableRow: {
    flexDirection: "row",
    borderBottom: "0.5px solid #ccc",
    fontSize: 8,
    minHeight: 18,
  },
  tableRowTotal: {
    flexDirection: "row",
    borderTop: "2px solid black",
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
  },
  col1: { width: "6%", padding: 3, borderRight: "1px solid black", textAlign: "center" },
  col2: { width: "14%", padding: 3, borderRight: "1px solid black" },
  col3: { width: "30%", padding: 3, borderRight: "1px solid black" },
  col4: { width: "8%", padding: 3, borderRight: "1px solid black", textAlign: "right" },
  col5: { width: "8%", padding: 3, borderRight: "1px solid black", textAlign: "center" },
  col6: { width: "11%", padding: 3, borderRight: "1px solid black", textAlign: "center" },
  col7: { width: "11%", padding: 3, borderRight: "1px solid black", textAlign: "right" },
  col8: { width: "12%", padding: 3, textAlign: "right" },
  signaturesSection: {
    flexDirection: "row",
    borderTop: "1px solid black",
  },
  sigLeft: {
    width: "60%",
    padding: 6,
    borderRight: "1px solid black",
  },
  sigRight: {
    width: "40%",
    padding: 6,
  },
  sigRow: {
    flexDirection: "row",
    marginBottom: 3,
    fontSize: 8,
  },
  sigLabel: {
    width: "25%",
    fontFamily: "Helvetica-Bold",
  },
  sigValue: {
    width: "25%",
    borderBottom: "0.5px solid #999",
  },
  approvalSection: {
    flexDirection: "row",
    borderTop: "1px solid black",
  },
  approvalCol: {
    width: "33.33%",
    padding: 6,
    fontSize: 8,
  },
  approvalBorder: {
    borderRight: "1px solid black",
  },
  footnote: {
    marginTop: 8,
    fontSize: 7,
    color: "#666",
    textAlign: "center",
  },
})

function formatDateShort(date: string) {
  const d = new Date(date)
  const day = String(d.getDate()).padStart(2, "0")
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  const month = months[d.getMonth()]
  const year = d.getFullYear()
  return `${day}-${month}-${year}`
}

interface DnPdfDocumentProps {
  note: DeliveryNote
  items: DeliveryItem[]
}

function DnPdfDocument({ note, items }: DnPdfDocumentProps) {
  const totalQty = items.reduce((sum, i) => sum + i.quantity, 0)
  const totalNetWeight = items.reduce((sum, i) => sum + i.weight_at_time, 0)
  const totalGrossWeight = items.reduce((sum, i) => sum + i.weight_at_time * i.quantity, 0)
  const emptyRows = Math.max(0, 18 - items.length)

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.border}>
          {/* Company Header + Meta */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <Text style={styles.companyName}>{COMPANY_INFO.name}</Text>
              <Text style={styles.companyDetail}>{COMPANY_INFO.address}</Text>
              <Text style={styles.companyDetail}>{COMPANY_INFO.city}</Text>
              <Text style={styles.companyDetail}>{COMPANY_INFO.tel}</Text>
              <Text style={styles.companyDetail}>{COMPANY_INFO.fax}</Text>
            </View>
            <View style={styles.headerRight}>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Date :</Text>
                <Text style={styles.metaValue}>{formatDateShort(note.delivery_date)}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}></Text>
                <Text style={[styles.metaValue, { fontSize: 7, color: "#999", textAlign: "right" }]}>1 OF 1</Text>
              </View>
              <View style={[styles.metaRow, { borderTop: "1px solid black", paddingTop: 2 }]}>
                <Text style={styles.metaLabel}>Register No. :</Text>
                <Text style={styles.metaValue}>{note.vehicle_reg || ""}</Text>
              </View>
              <View style={[styles.metaRow, { borderTop: "1px solid black", paddingTop: 2 }]}>
                <Text style={styles.metaLabel}>Driver Name :</Text>
                <Text style={styles.metaValue}>{note.driver_name || ""}</Text>
              </View>
              <View style={[styles.metaRow, { borderTop: "1px solid black", paddingTop: 2 }]}>
                <Text style={styles.metaLabel}>Delivery Note No. :</Text>
                <Text style={[styles.metaValue, { fontFamily: "Helvetica-Bold" }]}>{note.dn_number}</Text>
              </View>
            </View>
          </View>

          {/* Deliver To + Ref/JOB */}
          <View style={styles.deliverToSection}>
            <View style={styles.deliverToLeft}>
              <View style={styles.metaRow}>
                <Text style={[styles.metaLabel, { width: "30%" }]}>DELIVER TO :</Text>
                <Text style={[styles.metaValue, { width: "70%" }]}>{note.customer_name}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={[styles.metaLabel, { width: "30%" }]}>CONTRACT NO :</Text>
                <Text style={[styles.metaValue, { width: "70%" }]}>{note.contract_no || ""}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={[styles.metaLabel, { width: "30%" }]}>Project Title :</Text>
                <Text style={[styles.metaValue, { width: "70%" }]}>{note.project_name}</Text>
              </View>
            </View>
            <View style={styles.deliverToRight}>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Reference No. :</Text>
                <Text style={styles.metaValue}>{note.ref_no || ""}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>JOB NO. :</Text>
                <Text style={[styles.metaValue, { fontFamily: "Helvetica-Bold" }]}>{note.job_no || ""}</Text>
              </View>
              {note.remarks && (
                <View style={styles.metaRow}>
                  <Text style={styles.metaLabel}>Remarks :</Text>
                  <Text style={styles.metaValue}>{note.remarks}</Text>
                </View>
              )}
            </View>
          </View>

          {/* Items Table Header */}
          <View style={styles.tableHeader}>
            <Text style={styles.col1}>Item No.</Text>
            <Text style={styles.col2}>Piece Mark No.</Text>
            <Text style={styles.col3}>Description</Text>
            <Text style={styles.col4}>Q'ty</Text>
            <Text style={styles.col5}>Unit</Text>
            <Text style={styles.col6}>Packing Style</Text>
            <Text style={styles.col7}>Net Wt (Kgs)</Text>
            <Text style={styles.col8}>Gross Wt (Kgs)</Text>
          </View>

          {/* Items */}
          {items.map((item, idx) => (
            <View key={item.id} style={styles.tableRow}>
              <Text style={styles.col1}>{idx + 1}</Text>
              <Text style={styles.col2}>{item.piece_mark}</Text>
              <Text style={styles.col3}>{item.description}</Text>
              <Text style={styles.col4}>{item.quantity}</Text>
              <Text style={styles.col5}>{item.unit}</Text>
              <Text style={styles.col6}></Text>
              <Text style={styles.col7}>{item.weight_at_time.toFixed(2)}</Text>
              <Text style={styles.col8}>{(item.weight_at_time * item.quantity).toFixed(2)}</Text>
            </View>
          ))}

          {/* Empty rows */}
          {Array.from({ length: emptyRows }).map((_, i) => (
            <View key={`empty-${i}`} style={styles.tableRow}>
              <Text style={styles.col1}> </Text>
              <Text style={styles.col2}> </Text>
              <Text style={styles.col3}> </Text>
              <Text style={styles.col4}> </Text>
              <Text style={styles.col5}> </Text>
              <Text style={styles.col6}> </Text>
              <Text style={styles.col7}> </Text>
              <Text style={styles.col8}> </Text>
            </View>
          ))}

          {/* Total row */}
          <View style={styles.tableRowTotal}>
            <Text style={{ ...styles.col1, ...styles.col2, ...styles.col3, width: "50%", textAlign: "left", paddingLeft: 6 }}>
              TOTAL
            </Text>
            <Text style={styles.col4}>{totalQty}</Text>
            <Text style={styles.col5}></Text>
            <Text style={styles.col6}></Text>
            <Text style={styles.col7}>{totalNetWeight.toFixed(2)}</Text>
            <Text style={styles.col8}>{totalGrossWeight.toFixed(2)}</Text>
          </View>

          {/* Delivered By / Received By */}
          <View style={styles.signaturesSection}>
            <View style={styles.sigLeft}>
              <View style={{ flexDirection: "row", marginBottom: 3 }}>
                <Text style={{ width: "25%", fontFamily: "Helvetica-Bold", fontSize: 8 }}>Delivered By</Text>
                <Text style={{ width: "25%", textAlign: "center", fontFamily: "Helvetica-Bold", fontSize: 8 }}>Driver</Text>
                <Text style={{ width: "25%", fontFamily: "Helvetica-Bold", fontSize: 8 }}>Received By</Text>
                <Text style={{ width: "25%", textAlign: "center", fontFamily: "Helvetica-Bold", fontSize: 8 }}>Driver</Text>
              </View>
              <View style={styles.sigRow}>
                <Text style={styles.sigLabel}>Signature :</Text>
                <Text style={styles.sigValue}></Text>
                <Text style={styles.sigLabel}>Signature :</Text>
                <Text style={styles.sigValue}></Text>
              </View>
              <View style={styles.sigRow}>
                <Text style={styles.sigLabel}>Name :</Text>
                <Text style={styles.sigValue}>{note.sender_name || ""}</Text>
                <Text style={styles.sigLabel}>Name :</Text>
                <Text style={styles.sigValue}></Text>
              </View>
              <View style={styles.sigRow}>
                <Text style={styles.sigLabel}>Department :</Text>
                <Text style={styles.sigValue}>{note.sender_dept || ""}</Text>
                <Text style={styles.sigLabel}>Department :</Text>
                <Text style={styles.sigValue}></Text>
              </View>
              <View style={styles.sigRow}>
                <Text style={styles.sigLabel}>Date :</Text>
                <Text style={styles.sigValue}></Text>
                <Text style={styles.sigLabel}>Date :</Text>
                <Text style={styles.sigValue}></Text>
              </View>
            </View>
            <View style={styles.sigRight}>
              <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 8, marginBottom: 3 }}>Remarks :</Text>
              <Text style={{ fontSize: 8 }}>{note.remarks || ""}</Text>
            </View>
          </View>

          {/* Prepared / Reviewed / Approved */}
          <View style={styles.approvalSection}>
            {[
              { label: "Prepared by", name: note.prepared_by },
              { label: "Reviewed by", name: note.checked_by },
              { label: "Approved by", name: note.approved_by },
            ].map((sig, idx) => (
              <View
                key={sig.label}
                style={[styles.approvalCol, idx < 2 ? styles.approvalBorder : {}]}
              >
                <Text style={{ marginBottom: 3 }}>
                  <Text style={{ fontFamily: "Helvetica-Bold" }}>{sig.label}</Text>
                  {" : "}
                  <Text style={{ borderBottom: "0.5px solid #999" }}>{sig.name || ""}</Text>
                </Text>
                <Text>
                  <Text style={{ fontFamily: "Helvetica-Bold" }}>Date :</Text>
                  {" "}
                  <Text style={{ borderBottom: "0.5px solid #999" }}></Text>
                </Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={styles.footnote}>
          Note: Original to Customer, 1 copy to Accounting Dept, 1 copy to Security Guard House.
        </Text>
      </Page>
    </Document>
  )
}

export async function generateDnPdf(note: DeliveryNote, items: DeliveryItem[]): Promise<Blob> {
  const blob = await pdf(<DnPdfDocument note={note} items={items} />).toBlob()
  return blob
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
