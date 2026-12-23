export interface BrandConfig {
  logoDataUrl: string | null;
  organizationName: string;
  subtitle: string;
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  avatarUrl: string;
  accentColor: string;
  active: boolean;
}

export interface RoleDefinition {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface TaskFunction {
  id: string;
  name: string;
  icon: string;
  color: string;
  /** Number of 15-minute slots suggested by default (1 = 15m, 2 = 30m, 3 = 45m, 4 = 1h...) */
  suggestedSlots: number;
  description?: string;
  isCooking?: boolean;
}

export interface ScheduleBlock {
  id: string;
  /** ISO Date YYYY-MM-DD */
  date: string;
  memberId: string;
  /** 0..95 (each slot = 15 min) */
  startSlot: number;
  /** Number of 15-min slots (>= 1) */
  slotCount: number;
  taskId: string;
  notes: string;
  /** Linked saved recipe IDs (from VIDA / Supabase / cache) */
  recipeIds: string[];
  createdAt: string;
}

export interface ActiveSlotSelection {
  date: string;
  memberId: string;
  anchorSlot: number;
  endSlot: number;
  dragging: boolean;
  /** True if user dragged across >1 slots; false if user clicked a single 15-min square */
  draggedMultiple: boolean;
}

export interface ResizeDragState {
  blockId: string;
  memberId: string;
  edge: 'start' | 'end';
  previewStartSlot: number;
  previewSlotCount: number;
}

/**
 * Compatible with App VIDA's `receitas` and `receita_ingredientes` Supabase schema
 */
export interface ReceitaIngrediente {
  id: string;
  receita_id: string;
  produto_referencia_id?: string | null;
  nome_ingrediente: string;
  quantidade: number;
  unidade_medida: string;
}

export interface Receita {
  id: string;
  user_id: string | null;
  nome: string;
  categoria?: string;
  foto_url?: string | null;
  modo_preparo: string;
  tempo_minutos: number;
  rendimento_porcoes: number;
  dica_anti_desperdicio: string | null;
  origem: 'manual' | 'voz_ia' | 'link_importado' | 'comunidade' | 'patrocinada';
  publica: boolean;
  ingredientes: ReceitaIngrediente[];
  created_at?: string;
}

export interface GestaoEquipeState {
  brand: BrandConfig;
  members: TeamMember[];
  roles: RoleDefinition[];
  /** Historical role per date: dailyRoles['YYYY-MM-DD'][memberId] = roleId */
  dailyRoles: Record<string, Record<string, string>>;
  tasks: TaskFunction[];
  blocks: ScheduleBlock[];
}

export interface StorageAdapter {
  loadState(): GestaoEquipeState | null;
  saveState(state: GestaoEquipeState): void;
  loadRecipesCache(): Receita[];
  saveRecipesCache(recipes: Receita[]): void;
}
