import type { DeliveryNote, DeliveryItem } from "@/types"

const NOTES_KEY = "dn_app_delivery_notes"
const ITEMS_KEY = "dn_app_delivery_items"

export function saveDeliveryNote(
  note: DeliveryNote,
  items: DeliveryItem[],
): void {
  try {
    const allNotes = loadAllDeliveryNotes()
    const allItems = loadAllDeliveryItems()

    const existingIdx = allNotes.findIndex((n) => n.id === note.id)
    if (existingIdx >= 0) {
      allNotes[existingIdx] = note
    } else {
      allNotes.push(note)
    }

    const filteredItems = allItems.filter((i) => i.dn_id !== note.id)
    const newItems = items.map((item, idx) => ({
      ...item,
      id: item.id || `item-${note.id}-${idx}`,
      dn_id: note.id,
    }))
    filteredItems.push(...newItems)

    localStorage.setItem(NOTES_KEY, JSON.stringify(allNotes))
    localStorage.setItem(ITEMS_KEY, JSON.stringify(filteredItems))
  } catch {
    console.error("Failed to save delivery note to localStorage")
  }
}

export function loadAllDeliveryNotes(): DeliveryNote[] {
  try {
    const raw = localStorage.getItem(NOTES_KEY)
    if (!raw) return []
    return JSON.parse(raw) as DeliveryNote[]
  } catch {
    return []
  }
}

export function loadAllDeliveryItems(): DeliveryItem[] {
  try {
    const raw = localStorage.getItem(ITEMS_KEY)
    if (!raw) return []
    return JSON.parse(raw) as DeliveryItem[]
  } catch {
    return []
  }
}

export function loadDeliveryNote(
  id: string,
): { note: DeliveryNote; items: DeliveryItem[] } | null {
  const notes = loadAllDeliveryNotes()
  const note = notes.find((n) => n.id === id)
  if (!note) return null

  const allItems = loadAllDeliveryItems()
  const items = allItems.filter((i) => i.dn_id === id)
  return { note, items }
}

export function updateDeliveryNoteStatus(
  id: string,
  status: string,
): DeliveryNote | null {
  const notes = loadAllDeliveryNotes()
  const note = notes.find((n) => n.id === id)
  if (!note) return null

  note.status = status as DeliveryNote["status"]
  if (status === "Checked") note.checked_at = new Date().toISOString()
  if (status === "Approved") note.approved_at = new Date().toISOString()

  localStorage.setItem(NOTES_KEY, JSON.stringify(notes))
  return note
}

export function deleteDeliveryNote(id: string): void {
  const notes = loadAllDeliveryNotes().filter((n) => n.id !== id)
  const items = loadAllDeliveryItems().filter((i) => i.dn_id !== id)
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes))
  localStorage.setItem(ITEMS_KEY, JSON.stringify(items))
}
