import { openDB, type DBSchema } from "idb";
import type { PlanSpec, ReadingDay } from "./plan-engine";
export type SavedPlan = { id: string; type: "plan"; spec: PlanSpec; days: ReadingDay[]; completed: number[]; modifiedAt: string; slug?: string };
export type StudyRecord = SavedPlan;
type StudyDatabase = DBSchema & { entries: { key: string; value: StudyRecord; indexes: { type: string } } };
let pending: ReturnType<typeof openDatabase> | undefined;
function openDatabase() { return openDB<StudyDatabase>(process.env.NEXT_PUBLIC_QA_STORAGE === "1" ? "scholion-review-qa-v1" : "scholion-study-v1", 1, { upgrade(db) { const entries = db.createObjectStore("entries", { keyPath: "id" }); entries.createIndex("type", "type"); } }); }
export function database() { pending ??= openDatabase().catch(error => { pending = undefined; throw error; }); return pending; }
export async function readRecords<T extends StudyRecord>(type: T["type"]) { const db = await database(); return await db.getAllFromIndex("entries", "type", type) as T[]; }
export async function getRecord(id: string) { return (await database()).get("entries", id); }
export async function putRecord(record: StudyRecord) { const db = await database(); await db.put("entries", record); window.dispatchEvent(new Event("scholion-data")); }
export async function deleteRecord(id: string) { const db = await database(); await db.delete("entries", id); window.dispatchEvent(new Event("scholion-data")); }
export async function insertRecordIfMissing(record: StudyRecord) { const db = await database(), tx = db.transaction("entries", "readwrite"); const existing = await tx.store.get(record.id); if (!existing) await tx.store.add(record); await tx.done; window.dispatchEvent(new Event("scholion-data")); return existing ?? record; }
export async function updateSavedPlan(id: string, update: (plan: SavedPlan) => SavedPlan) { const db = await database(), tx = db.transaction("entries", "readwrite"); const current = await tx.store.get(id); if (!current || current.type !== "plan") throw new Error("This reading plan is no longer available."); await tx.store.put(update(current)); await tx.done; window.dispatchEvent(new Event("scholion-data")); }
