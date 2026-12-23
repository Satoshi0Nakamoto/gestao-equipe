import * as React from 'react';
import { createMemberAvatarSvg } from '../lib/imageCompressor';
import { buildCustomRecipeCover, FALLBACK_SAVED_RECIPES, syncSavedRecipes } from '../lib/recipesService';
import { toIsoDate } from '../lib/timelineEngine';
import type {
  BrandConfig,
  GestaoEquipeState,
  Receita,
  RoleDefinition,
  ScheduleBlock,
  StorageAdapter,
  TaskFunction,
  TeamMember,
} from '../types';

const STATE_STORAGE_KEY = 'gestao_equipe.state.v1';
const RECIPES_CACHE_KEY = 'gestao_equipe.receitas_cache.v1';

export const COLOR_PALETTE = [
  { hex: '#F97316', label: 'Coral Culinário' },
  { hex: '#0284C7', label: 'Azul Água' },
  { hex: '#10B981', label: 'Verde Esmeralda' },
  { hex: '#8B5CF6', label: 'Violeta Lavanda' },
  { hex: '#EC4899', label: 'Rosa Suave' },
  { hex: '#EAB308', label: 'Âmbar Dourado' },
  { hex: '#6366F1', label: 'Índigo Real' },
  { hex: '#14B8A6', label: 'Turquesa Clean' },
];

export const TASK_ICON_OPTIONS = [
  '🍳',
  '🫧',
  '🧹',
  '🚿',
  '🧺',
  '🛒',
  '🛎️',
  '🧽',
  '🪴',
  '👔',
  '🐕',
  '📦',
  '☕',
  '🔧',
];

export const ROLE_ICON_OPTIONS = ['👩‍🍳', '🫧', '🧹', '🛎️', '🧺', '🏡', '🚗', '🪴', '👨‍🔧', '📋'];

export function createDefaultState(todayIso = toIsoDate(new Date())): GestaoEquipeState {
  const members: TeamMember[] = [
    {
      id: 'mem-luiza',
      name: 'Luiza',
      avatarUrl: createMemberAvatarSvg('Luiza', '#F97316'),
      accentColor: '#F97316',
      active: true,
    },
    {
      id: 'mem-carlos',
      name: 'Carlos',
      avatarUrl: createMemberAvatarSvg('Carlos', '#10B981'),
      accentColor: '#10B981',
      active: true,
    },
    {
      id: 'mem-pedro',
      name: 'Pedro',
      avatarUrl: createMemberAvatarSvg('Pedro', '#6366F1'),
      accentColor: '#6366F1',
      active: true,
    },
    {
      id: 'mem-ana',
      name: 'Ana',
      avatarUrl: createMemberAvatarSvg('Ana', '#0284C7'),
      accentColor: '#0284C7',
      active: true,
    },
  ];

  const roles: RoleDefinition[] = [
    { id: 'role-cozinheiro', name: 'Cozinheiro(a)', icon: '👩‍🍳', color: '#F97316' },
    { id: 'role-lavador', name: 'Lavador(a) de Pratos', icon: '🫧', color: '#0284C7' },
    { id: 'role-faxineiro', name: 'Faxineiro(a)', icon: '🧹', color: '#10B981' },
    { id: 'role-mordomo', name: 'Mordomo', icon: '🛎️', color: '#6366F1' },
  ];

  const tasks: TaskFunction[] = [
    {
      id: 'task-cozinhar',
      name: 'Cozinhar',
      icon: '🍳',
      color: '#F97316',
      suggestedSlots: 4, // 1h
      description: 'Preparo de refeições e receitas do cardápio',
      isCooking: true,
    },
    {
      id: 'task-lavar',
      name: 'Lavar',
      icon: '🫧',
      color: '#0284C7',
      suggestedSlots: 2, // 30m
      description: 'Louça, pratos, panelas e utensílios',
    },
    {
      id: 'task-passar-pano',
      name: 'Passar pano',
      icon: '🧹',
      color: '#10B981',
      suggestedSlots: 3, // 45m
      description: 'Limpeza úmida e finalização de pisos',
    },
    {
      id: 'task-lavar-banheiro',
      name: 'Lavar o banheiro',
      icon: '🚿',
      color: '#8B5CF6',
      suggestedSlots: 3, // 45m
      description: 'Higienização completa de louças, box e espelhos',
    },
  ];

  const dailyRoles: Record<string, Record<string, string>> = {
    [todayIso]: {
      'mem-luiza': 'role-cozinheiro',
      'mem-carlos': 'role-faxineiro',
      'mem-pedro': 'role-mordomo',
      'mem-ana': 'role-lavador',
    },
  };

  const blocks: ScheduleBlock[] = [
    {
      id: 'blk-seed-1',
      date: todayIso,
      memberId: 'mem-luiza',
      startSlot: 34, // 08:30
      slotCount: 4, // 08:30 - 09:30 (1h)
      taskId: 'task-cozinhar',
      notes: 'Preparo base do almoço',
      recipeIds: ['vida-rec-arroz-feijao-caseiro'],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'blk-seed-2',
      date: todayIso,
      memberId: 'mem-carlos',
      startSlot: 36, // 09:00
      slotCount: 3, // 09:00 - 09:45 (45m)
      taskId: 'task-passar-pano',
      notes: 'Sala principal e corredor',
      recipeIds: [],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'blk-seed-3',
      date: todayIso,
      memberId: 'mem-ana',
      startSlot: 48, // 12:00
      slotCount: 3, // 12:00 - 12:45 (45m)
      taskId: 'task-lavar',
      notes: 'Louça e travessas do almoço',
      recipeIds: [],
      createdAt: new Date().toISOString(),
    },
  ];

  return {
    brand: {
      logoDataUrl: null,
      organizationName: 'Gestão & Escala da Casa',
      subtitle: 'Operação Diária • Equipe & Receitas Integradas',
      updatedAt: new Date().toISOString(),
    },
    members,
    roles,
    dailyRoles,
    tasks,
    blocks,
  };
}

function normalizeState(raw: Partial<GestaoEquipeState> | null | undefined): GestaoEquipeState {
  const fallback = createDefaultState();
  if (!raw || typeof raw !== 'object') return fallback;

  return {
    brand:
      raw.brand && typeof raw.brand === 'object'
        ? {
            logoDataUrl:
              typeof raw.brand.logoDataUrl === 'string' && raw.brand.logoDataUrl
                ? raw.brand.logoDataUrl
                : null,
            organizationName:
              typeof raw.brand.organizationName === 'string' && raw.brand.organizationName.trim()
                ? raw.brand.organizationName.trim()
                : fallback.brand.organizationName,
            subtitle:
              typeof raw.brand.subtitle === 'string' && raw.brand.subtitle.trim()
                ? raw.brand.subtitle.trim()
                : fallback.brand.subtitle,
            updatedAt: raw.brand.updatedAt || fallback.brand.updatedAt,
          }
        : fallback.brand,
    members:
      Array.isArray(raw.members) && raw.members.length > 0 ? raw.members : fallback.members,
    roles: Array.isArray(raw.roles) && raw.roles.length > 0 ? raw.roles : fallback.roles,
    dailyRoles:
      raw.dailyRoles && typeof raw.dailyRoles === 'object' ? raw.dailyRoles : fallback.dailyRoles,
    tasks: Array.isArray(raw.tasks) && raw.tasks.length > 0 ? raw.tasks : fallback.tasks,
    blocks: Array.isArray(raw.blocks) ? raw.blocks : fallback.blocks,
  };
}

/**
 * Decoupled LocalStorage implementation of `StorageAdapter` (ready to swap/mirror with Supabase tables).
 */
export const localStorageAdapter: StorageAdapter = {
  loadState(): GestaoEquipeState | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(STATE_STORAGE_KEY);
      if (!raw) return null;
      return normalizeState(JSON.parse(raw) as Partial<GestaoEquipeState>);
    } catch {
      return null;
    }
  },

  saveState(state: GestaoEquipeState): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Safeguarded against browser storage restrictions
    }
  },

  loadRecipesCache(): Receita[] {
    if (typeof window === 'undefined') return FALLBACK_SAVED_RECIPES;
    try {
      const raw = window.localStorage.getItem(RECIPES_CACHE_KEY);
      if (!raw) return FALLBACK_SAVED_RECIPES;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : FALLBACK_SAVED_RECIPES;
    } catch {
      return FALLBACK_SAVED_RECIPES;
    }
  },

  saveRecipesCache(recipes: Receita[]): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(RECIPES_CACHE_KEY, JSON.stringify(recipes));
    } catch {
      // Ignore quota warnings
    }
  },
};

interface StoreMemory {
  appState: GestaoEquipeState;
  recipes: Receita[];
  recipesSyncSource: 'supabase' | 'cache+seed';
}

let memory: StoreMemory | null = null;
let recipesHydrated = false;
const listeners = new Set<() => void>();

function getSnapshot(): StoreMemory {
  if (!memory) {
    const loaded = localStorageAdapter.loadState() ?? createDefaultState();
    localStorageAdapter.saveState(loaded);
    memory = {
      appState: loaded,
      recipes: localStorageAdapter.loadRecipesCache(),
      recipesSyncSource: 'cache+seed',
    };
  }
  return memory;
}

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function updateAppState(updater: (prev: GestaoEquipeState) => GestaoEquipeState) {
  const snap = getSnapshot();
  const nextAppState = updater(snap.appState);
  localStorageAdapter.saveState(nextAppState);
  memory = {
    ...snap,
    appState: nextAppState,
  };
  emitChange();
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function useGestaoStore() {
  const snapshot = React.useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getSnapshot,
    getSnapshot,
  );

  React.useEffect(() => {
    if (recipesHydrated) return;
    recipesHydrated = true;
    const currentCache = getSnapshot().recipes;
    void syncSavedRecipes(currentCache).then((res) => {
      localStorageAdapter.saveRecipesCache(res.recipes);
      memory = {
        ...getSnapshot(),
        recipes: res.recipes,
        recipesSyncSource: res.source,
      };
      emitChange();
    });
  }, []);

  const updateBrand = React.useCallback((patch: Partial<BrandConfig>) => {
    updateAppState((prev) => ({
      ...prev,
      brand: {
        ...prev.brand,
        ...patch,
        updatedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const addMember = React.useCallback((name: string, initialRoleId?: string, forDate?: string) => {
    const cleanName = name.trim() || 'Novo Membro';
    const currentCount = getSnapshot().appState.members.length;
    const accentColor = COLOR_PALETTE[currentCount % COLOR_PALETTE.length]?.hex ?? '#6366F1';
    const member: TeamMember = {
      id: makeId('mem'),
      name: cleanName,
      avatarUrl: createMemberAvatarSvg(cleanName, accentColor),
      accentColor,
      active: true,
    };

    updateAppState((prev) => {
      const nextDailyRoles = { ...prev.dailyRoles };
      if (initialRoleId && forDate) {
        nextDailyRoles[forDate] = {
          ...(nextDailyRoles[forDate] || {}),
          [member.id]: initialRoleId,
        };
      }
      return {
        ...prev,
        members: [...prev.members, member],
        dailyRoles: nextDailyRoles,
      };
    });
    return member;
  }, []);

  const updateMember = React.useCallback(
    (memberId: string, patch: Partial<Omit<TeamMember, 'id'>>) => {
      updateAppState((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === memberId ? { ...m, ...patch } : m)),
      }));
    },
    [],
  );

  const removeMember = React.useCallback((memberId: string) => {
    updateAppState((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== memberId),
      blocks: prev.blocks.filter((b) => b.memberId !== memberId),
    }));
  }, []);

  const setMemberRoleForDate = React.useCallback(
    (date: string, memberId: string, roleId: string | null) => {
      updateAppState((prev) => {
        const dayMap = { ...(prev.dailyRoles[date] || {}) };
        if (roleId) {
          dayMap[memberId] = roleId;
        } else {
          delete dayMap[memberId];
        }
        return {
          ...prev,
          dailyRoles: {
            ...prev.dailyRoles,
            [date]: dayMap,
          },
        };
      });
    },
    [],
  );

  const addRole = React.useCallback((input: { name: string; icon?: string; color?: string }) => {
    const clean = input.name.trim();
    const role: RoleDefinition = {
      id: makeId('role'),
      name: clean || 'Novo Cargo',
      icon: input.icon || '📋',
      color: input.color || '#6366F1',
    };
    updateAppState((prev) => ({
      ...prev,
      roles: [...prev.roles, role],
    }));
    return role;
  }, []);

  const addTask = React.useCallback(
    (input: {
      name: string;
      icon: string;
      color: string;
      suggestedSlots: number;
      description?: string;
    }) => {
      const clean = input.name.trim() || 'Nova Função';
      const created: TaskFunction = {
        id: makeId('task'),
        name: clean,
        icon: input.icon || '🧽',
        color: input.color || '#6366F1',
        suggestedSlots: Math.max(1, Math.min(32, Math.round(input.suggestedSlots))),
        description: input.description?.trim() || undefined,
        isCooking: /cozinh|prepar|almo[cç]|jantar|receita|culin/i.test(clean),
      };
      updateAppState((prev) => ({
        ...prev,
        tasks: [...prev.tasks, created],
      }));
      return created;
    },
    [],
  );

  const updateTask = React.useCallback(
    (taskId: string, patch: Partial<Omit<TaskFunction, 'id'>>) => {
      updateAppState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
      }));
    },
    [],
  );

  const removeTask = React.useCallback((taskId: string) => {
    updateAppState((prev) => {
      if (prev.tasks.length <= 1) return prev;
      return {
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      };
    });
  }, []);

  const saveBlock = React.useCallback(
    (input: {
      id?: string;
      date: string;
      memberId: string;
      startSlot: number;
      slotCount: number;
      taskId: string;
      notes: string;
      recipeIds: string[];
    }) => {
      const startSlot = Math.max(0, Math.min(95, Math.round(input.startSlot)));
      const slotCount = Math.max(1, Math.min(96 - startSlot, Math.round(input.slotCount)));
      const endExclusive = startSlot + slotCount;

      updateAppState((prev) => {
        // Remove any accidental overlapping block on same date + member (except self when editing)
        const nonOverlapping = prev.blocks.filter((b) => {
          if (b.id === input.id) return false;
          if (b.date !== input.date || b.memberId !== input.memberId) return true;
          const bEnd = b.startSlot + b.slotCount;
          const overlaps = b.startSlot < endExclusive && bEnd > startSlot;
          return !overlaps;
        });

        const saved: ScheduleBlock = {
          id: input.id || makeId('blk'),
          date: input.date,
          memberId: input.memberId,
          startSlot,
          slotCount,
          taskId: input.taskId,
          notes: input.notes.trim(),
          recipeIds: Array.from(new Set(input.recipeIds)),
          createdAt: new Date().toISOString(),
        };

        return {
          ...prev,
          blocks: [...nonOverlapping, saved].sort((a, b) => a.startSlot - b.startSlot),
        };
      });
    },
    [],
  );

  const resizeBlock = React.useCallback(
    (blockId: string, newStartSlot: number, newSlotCount: number) => {
      updateAppState((prev) => ({
        ...prev,
        blocks: prev.blocks.map((b) =>
          b.id === blockId
            ? {
                ...b,
                startSlot: Math.max(0, Math.min(95, newStartSlot)),
                slotCount: Math.max(1, Math.min(96 - newStartSlot, newSlotCount)),
              }
            : b,
        ),
      }));
    },
    [],
  );

  const deleteBlock = React.useCallback((blockId: string) => {
    updateAppState((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((b) => b.id !== blockId),
    }));
  }, []);

  const addCustomRecipeToCache = React.useCallback(
    (input: {
      nome: string;
      categoria?: string;
      tempo_minutos: number;
      rendimento_porcoes: number;
      modo_preparo: string;
      ingredientes: { nome_ingrediente: string; quantidade: number; unidade_medida: string }[];
    }): Receita => {
      const id = makeId('vida-rec-local');
      const created: Receita = {
        id,
        user_id: null,
        nome: input.nome.trim() || 'Nova Receita',
        categoria: input.categoria?.trim() || 'Receita da Casa',
        foto_url: buildCustomRecipeCover(input.nome.trim() || 'Nova Receita'),
        tempo_minutos: Math.max(5, Math.round(input.tempo_minutos)),
        rendimento_porcoes: Math.max(1, Math.round(input.rendimento_porcoes)),
        dica_anti_desperdicio: 'Organize os ingredientes na bancada antes de iniciar o preparo.',
        origem: 'manual',
        publica: false,
        modo_preparo: input.modo_preparo.trim() || 'Prepare conforme instruções da cozinha.',
        ingredientes: input.ingredientes.map((ing, idx) => ({
          id: `${id}-ing-${idx}`,
          receita_id: id,
          nome_ingrediente: ing.nome_ingrediente,
          quantidade: ing.quantidade,
          unidade_medida: ing.unidade_medida,
        })),
        created_at: new Date().toISOString(),
      };

      const snap = getSnapshot();
      const nextRecipes = [created, ...snap.recipes];
      localStorageAdapter.saveRecipesCache(nextRecipes);
      memory = {
        ...snap,
        recipes: nextRecipes,
      };
      emitChange();
      return created;
    },
    [],
  );

  return {
    ...snapshot.appState,
    recipes: snapshot.recipes,
    recipesSyncSource: snapshot.recipesSyncSource,
    updateBrand,
    addMember,
    updateMember,
    removeMember,
    setMemberRoleForDate,
    addRole,
    addTask,
    updateTask,
    removeTask,
    saveBlock,
    resizeBlock,
    deleteBlock,
    addCustomRecipeToCache,
  };
}
