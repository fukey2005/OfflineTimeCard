import { invoke } from "@tauri-apps/api/core";
import type { PunchType } from "../domain/punchTypes";

export interface Employee {
  id: number;
  name: string;
  employeeCode: string | null;
  qrToken: string;
  isActive: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface Punch {
  id: number;
  employeeId: number;
  punchType: PunchType;
  punchedAtMs: number;
  workDate: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PunchResult {
  employee: Employee;
  punch: Punch;
  mode: "inserted" | "updated";
  message: string;
}

export interface PunchFilter {
  startDate: string;
  endDate: string;
  employeeId?: number | null;
  punchType?: PunchType | "" | null;
}

export interface PunchLog {
  id: number;
  employeeId: number;
  employeeCode: string | null;
  employeeName: string;
  punchType: PunchType;
  punchTypeLabel: string;
  punchedAtMs: number;
  punchedAtText: string;
  workDate: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AppSettings {
  companyName: string;
  dayBoundaryHour: number;
  duplicateWindowSec: number;
  defaultExportEncoding: "utf-8-sig" | "utf-8";
  lastSelectedType: PunchType;
  keepLastSelectedType: boolean;
  adminPin: string;
}

export interface DatabaseInfo {
  path: string;
  employeeCount: number;
  activeEmployeeCount: number;
  punchCount: number;
}

export interface ExportResult {
  path: string;
  count: number;
}

export function initializeDatabase(): Promise<void> {
  return invoke("initialize_database");
}

export function getSettings(): Promise<AppSettings> {
  return invoke("get_settings");
}

export function updateSettings(input: AppSettings): Promise<AppSettings> {
  return invoke("update_settings", { input });
}

export function setLastSelectedType(punchType: PunchType): Promise<AppSettings> {
  return invoke("set_last_selected_type", { punchType });
}

export function listEmployees(includeInactive = true): Promise<Employee[]> {
  return invoke("list_employees", { includeInactive });
}

export function createEmployee(input: {
  name: string;
  employeeCode?: string | null;
}): Promise<Employee> {
  return invoke("create_employee", { input });
}

export function updateEmployee(
  id: number,
  input: { name: string; employeeCode?: string | null; isActive: boolean },
): Promise<Employee> {
  return invoke("update_employee", { id, input });
}

export function setEmployeeActive(id: number, isActive: boolean): Promise<Employee> {
  return invoke("set_employee_active", { id, isActive });
}

export function regenerateEmployeeQr(id: number): Promise<Employee> {
  return invoke("regenerate_employee_qr", { id });
}

export function recordPunch(qrToken: string, punchType: PunchType): Promise<PunchResult> {
  return invoke("record_punch", { qrToken, punchType });
}

export function listPunches(filter: PunchFilter): Promise<PunchLog[]> {
  return invoke("list_punches", { filter });
}

export function exportPunchesCsv(
  startDate: string,
  endDate: string,
  path: string,
): Promise<ExportResult> {
  return invoke("export_punches_csv", { startDate, endDate, path });
}

export function backupDatabase(path: string): Promise<string> {
  return invoke("backup_database", { path });
}

export function restoreDatabase(path: string): Promise<string> {
  return invoke("restore_database", { path });
}

export function getDatabaseInfo(): Promise<DatabaseInfo> {
  return invoke("get_database_info");
}
