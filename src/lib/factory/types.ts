// Virtual factory data model (spec §2). Authors place everything on a top-down grid of 1 m tiles;
// the player projects it to 2:1 isometric. Never store isometric pixel coordinates.

export type FactoryId = string;

/** Asset types with a drawing in the registry (F2). Other strings are allowed and drawn as `generic_box`. */
export const ASSET_TYPES = [
  "planer", "moulder", "panel_saw", "sanding_line", "dust_extractor",
  "cnc", "press", "conveyor", "oven", "plating_tank", "compressor",
  "valve_station", "pallet_rack", "paper_roll_stack", "printing_press",
  "forklift", "vacuum_lifter", "workbench", "tool_trolley", "cmm",
  "extinguisher", "eyewash", "first_aid", "exit_door", "door",
  "sign", "guard", "barrier", "bin", "pallet", "break_table",
  "control_panel", "alarm_beacon", "sensor", "generic_box",
] as const;
export type KnownAssetType = (typeof ASSET_TYPES)[number];
// `string & {}` keeps editor autocompletion for the known names while accepting new ones.
export type AssetType = KnownAssetType | (string & {});

export const PPE_ITEMS = ["hard_hat", "ear_muffs", "ear_plugs", "mask", "gloves", "glasses", "hi_vis", "none"] as const;
export type Ppe = (typeof PPE_ITEMS)[number];

export const HAZARD_TYPES = [
  "noise", "dust", "manual_handling", "machine_guarding", "fire", "chemical", "electrical",
  "slip_trip", "struck_by", "ergonomic", "psychosocial", "quality", "waste_lean", "other",
] as const;
export type HazardType = (typeof HAZARD_TYPES)[number];

export type Level = 1 | 2 | 3;
export type Scale5 = 1 | 2 | 3 | 4 | 5;
export type StateValue = string | number | boolean;

export type Condition =
  | { kind: "assetState"; assetId: string; key: string; op: "==" | "!=" | "<" | ">"; value: StateValue }
  /** A story variable of the scenario (design note §5.3: a factory flag is a story variable). */
  | { kind: "flag"; name: string; op: "==" | "!="; value: StateValue }
  | { kind: "and" | "or"; items: Condition[] };

export interface Zone {
  id: string;
  name: string;
  /** Tiles. */
  rect: { x: number; y: number; w: number; h: number };
  props?: { noiseDbA?: number; lux?: number; tempC?: number; floor?: "dry" | "wet" | "oily" };
  /** Entering is logged and can itself be a hazard (e.g. a compressor room). */
  restricted?: boolean;
  /** What you see when you enter: neutral facts, never a verdict. */
  description: string;
}

export interface Asset {
  id: string;
  type: AssetType;
  label: string;
  zoneId: string;
  x: number;
  y: number;
  rot?: 0 | 90 | 180 | 270;
  /** Tiles; default 1 × 1. */
  size?: { w: number; h: number };
  state: Record<string, StateValue>;
  /** Neutral, observable facts shown on inspect; may use {state.key} placeholders. */
  observation: string;
  /** Knowledge documents reachable from this asset (respects "Available from"). */
  docIds?: string[];
  /** Link to a process-model station (phase 2). */
  stationId?: string;
  /** Time-study steps a learner can observe (phase 2, Measure). */
  observableSequence?: { label: string; minutes: number }[];
}

export interface PersonSlot {
  /** Must be in the scenario's cast. */
  agentId: string;
  zoneId: string;
  x: number;
  y: number;
  ppe: Ppe[];
  /** e.g. "feeding the planer". */
  activity?: string;
  visibleWhen?: Condition;
  /**
   * PPE and activity that change with the story (spec §3.4): every layer whose condition holds (and
   * whose levels include the run's level) is applied in order, replacing `ppe` and/or `activity`.
   */
  layers?: PersonLayer[];
}

export interface PersonLayer {
  when: Condition;
  ppe?: Ppe[];
  activity?: string;
  /** Only at these levels (default all). */
  levels?: Level[];
}

/** A change to an asset's state made by a decision option or a story event (`factory.set`). */
export interface FactorySet {
  assetId: string;
  state: Record<string, StateValue>;
}

export interface Hotspot {
  id: string;
  assetId?: string;
  zoneId: string;
  /** Match radius in tiles (default 1.2). */
  area: { x: number; y: number; r: number };
  kind: "hazard" | "distractor" | "info";
  hazardType?: HazardType;
  severity?: Scale5;
  likelihood?: Scale5;
  /** Missing it shows in the debrief and indicators. */
  critical?: boolean;
  /** Opt-in: missing this hazard caps the score like a safety-critical decision (default false). */
  capsScore?: boolean;
  /** Shown AFTER the hunt, in the debrief and trainer review. */
  explanation: string;
  fixedWhen?: Condition;
  /** Present only at these levels (default all). */
  levels?: Level[];
}

type Num = "cycleSec" | "changeoverMin" | "mtbfMin" | "mttrMin" | "scrapPct" | "noiseDbA" | "riskPerHour";

export interface Modifier {
  when: Condition;
  set?: Partial<Record<Num, number>>;
  multiply?: Partial<Record<"riskPerHour" | "scrapPct" | "noiseDbA", number>>;
}

export interface Station {
  id: string;
  name: string;
  /** Seconds per piece. */
  cycleSec: number;
  changeoverMin?: number;
  mtbfMin?: number;
  mttrMin?: number;
  /** 0–100. */
  scrapPct?: number;
  operators?: number;
  noiseDbA?: number;
  /** Expected incidents per running hour. */
  riskPerHour?: number;
  stateModifiers?: Modifier[];
}

export interface ProcessModel {
  period: { shiftMin: number; shiftsPerDay: number; daysPerWeek: number };
  products: { id: string; demandPerWeek: number; batchSize: number }[];
  stations: Station[];
  buffers: { id: string; from: string; to: string; start: number; cap?: number }[];
  /** Serial line: station ids in order (v1: serial only). */
  routing: string[];
  inspection?: { stationId: string; detectPct: number };
}

export interface KpiMap {
  production?: { metric: "throughputVsDemand"; weight: number };
  quality?: { metric: "firstPassYield" | "escapeRate"; weight: number };
  safety?: { metric: "riskIndex" | "noiseLEX8h"; weight: number };
  morale?: { metric: "overtimeHours" | "manualLiftsPerShift"; weight: number };
  /** Default 12, applied through the existing diminishing curve. */
  maxDeltaPerRun: number;
}

export interface Factory {
  id: FactoryId;
  /** Last published version; 0 = never published. Publishing raises it (spec §2.4). */
  version: number;
  name: string;
  /** "woodworking" | "dairy_refrigeration" | … */
  template?: string;
  /** Tiles (m); max 60 × 40. */
  grid: { w: number; h: number };
  zones: Zone[];
  assets: Asset[];
  people: PersonSlot[];
  hotspots: Hotspot[];
  process?: ProcessModel;
  kpiMap?: KpiMap;
  /** Numbers are illustrative until an expert validates them (spec §6.4). */
  validatedBy?: { name: string; date: string };
  /** Set on shipped seed factories; raised when the seed changes. */
  demoRev?: number;
  createdAt: string;
  updatedAt: string;
}

/** Immutable published copies: factoryVersions[id][version]. */
export type FactoryVersions = Record<FactoryId, Record<number, Factory>>;

/** How a scenario uses a factory (spec §2.2). */
export interface ScenarioFactoryLink {
  enabled: boolean;
  factoryId: FactoryId;
  /** Pinned published version. */
  factoryVersion: number;
  startOverrides?: { assetId: string; state: Record<string, StateValue> }[];
  /** Default derived from the run id. */
  seed?: number;
}

/** Largest grid an author may draw (spec §2.2). */
export const GRID_MAX = { w: 60, h: 40 } as const;
/** Size budget of one factory's JSON (spec §2.5). */
export const FACTORY_MAX_BYTES = 60_000;
