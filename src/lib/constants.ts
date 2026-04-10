export const APP_NAME = "Delivery Note App"

export const DN_STATUS = {
  DRAFT: "Draft",
  CHECKED: "Checked",
  APPROVED: "Approved",
} as const

export type DnStatus = (typeof DN_STATUS)[keyof typeof DN_STATUS]

export const MAX_UPLOAD_SIZE = 5 * 1024 * 1024

export const COMPANY_INFO = {
  name: "Soecon Engineering Co.,Ltd.",
  address: "65 Moo 4 Pimpa Bangpakong",
  city: "Chachoengsao 24130 Thailand",
  tel: "Tel : (66-38) 595-308, 595-495",
  fax: "Fax : (66-38) 595-309 E-mail   soecon@soecon.co.th",
}

export const FOOTNOTE =
  "Note: Original to Customer, 1 copy to Accounting Dept, 1 copy to Security Guard House."
