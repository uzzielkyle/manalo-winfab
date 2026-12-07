/**
 * Mock transport. Every api/*.ts module goes through here.
 *
 * To switch to the real backend, replace the bodies of the api/*.ts functions
 * with fetch("/api/...") calls. Components never touch localStorage directly.
 */
import type {
  AppSettings,
  Customer,
  FrameAccessory,
  FrameCut,
  FrameType,
  Layout,
  Material,
  Project,
  ProjectWindow,
  User,
} from "../types";
import { buildSeed } from "../mock/seed";

export interface Tables {
  users: User[];
  materials: Material[];
  frame_types: FrameType[];
  frame_cuts: FrameCut[];
  frame_accessories: FrameAccessory[];
  layouts: Layout[];
  customers: Customer[];
  projects: Project[];
  project_windows: ProjectWindow[];
  app_settings: AppSettings;
}

const PREFIX = "winfab:";
const SEED_KEY = `${PREFIX}seed_version`;
const SEED_VERSION = "2";
const LATENCY_MS = 250;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Artificial latency so loading states are real. */
export const delay = (ms = LATENCY_MS) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const nowIso = () => new Date().toISOString();

export const newId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

function ensureSeeded() {
  if (localStorage.getItem(SEED_KEY) === SEED_VERSION) return;
  writeAll(buildSeed());
}

function writeAll(data: Tables) {
  for (const key of Object.keys(data) as (keyof Tables)[]) {
    localStorage.setItem(PREFIX + key, JSON.stringify(data[key]));
  }
  localStorage.setItem(SEED_KEY, SEED_VERSION);
}

export function read<K extends keyof Tables>(table: K): Tables[K] {
  ensureSeeded();
  const raw = localStorage.getItem(PREFIX + table);
  if (raw === null) throw new ApiError(500, `Missing table ${table}`);
  return JSON.parse(raw) as Tables[K];
}

export function write<K extends keyof Tables>(table: K, rows: Tables[K]) {
  localStorage.setItem(PREFIX + table, JSON.stringify(rows));
}

export function resetAll() {
  writeAll(buildSeed());
}

type Row = { id: string };

export function findOr404<T extends Row>(rows: T[], id: string, what: string): T {
  const row = rows.find((r) => r.id === id);
  if (!row) throw new ApiError(404, `${what} not found`);
  return row;
}

/** Generic CRUD for flat tables with timestamps. */
export function crud<K extends "materials" | "customers" | "layouts" | "projects" | "frame_types">(
  table: K,
  idPrefix: string,
  what: string,
) {
  type T = Tables[K][number];
  type New = Omit<T, "id" | "created_at" | "updated_at">;
  const rows = () => read(table) as T[];
  const save = (next: T[]) => write(table, next as Tables[K]);

  return {
    async list(): Promise<T[]> {
      await delay();
      return rows();
    },
    async get(id: string): Promise<T> {
      await delay();
      return findOr404(rows(), id, what);
    },
    async create(data: New): Promise<T> {
      await delay();
      const ts = nowIso();
      const row = { ...data, id: newId(idPrefix), created_at: ts, updated_at: ts } as T;
      save([...rows(), row]);
      return row;
    },
    async update(id: string, data: Partial<New>): Promise<T> {
      await delay();
      const all = rows();
      const current = findOr404(all, id, what);
      const row = { ...current, ...data, id, updated_at: nowIso() } as T;
      save(all.map((r) => (r.id === id ? row : r)));
      return row;
    },
    async remove(id: string): Promise<void> {
      await delay();
      const all = rows();
      findOr404(all, id, what);
      save(all.filter((r) => r.id !== id));
    },
  };
}
