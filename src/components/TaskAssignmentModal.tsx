import * as React from 'react';
import {
  BookOpen,
  Check,
  Clock,
  Minus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatSlotDuration,
  formatSlotRange,
  maxFreeSlotsFrom,
  minutesToSlots,
  normalizeSearchText,
} from '../lib/timelineEngine';
import { COLOR_PALETTE, TASK_ICON_OPTIONS } from '../storage/repository';
import type { Receita, ScheduleBlock, TaskFunction } from '../types';
import type { AssignmentModalTarget } from './DayScheduleView';

interface TaskAssignmentModalProps {
  target: AssignmentModalTarget | null;
  tasks: TaskFunction[];
  recipes: Receita[];
  rowBlocks: readonly ScheduleBlock[];
  onClose: () => void;
  onSaveBlock: (input: {
    id?: string;
    date: string;
    memberId: string;
    startSlot: number;
    slotCount: number;
    taskId: string;
    notes: string;
    recipeIds: string[];
  }) => void;
  onDeleteBlock: (blockId: string) => void;
  onCreateTask: (input: {
    name: string;
    icon: string;
    color: string;
    suggestedSlots: number;
  }) => TaskFunction;
  onOpenFullTaskCatalog: () => void;
  onOpenRecipePrepDirect: (recipeId: string) => void;
}

export const TaskAssignmentModal: React.FC<TaskAssignmentModalProps> = ({
  target,
  tasks,
  recipes,
  rowBlocks,
  onClose,
  onSaveBlock,
  onDeleteBlock,
  onCreateTask,
  onOpenFullTaskCatalog,
  onOpenRecipePrepDirect,
}) => {
  const [taskSearch, setTaskSearch] = React.useState('');
  const [selectedTaskId, setSelectedTaskId] = React.useState('');
  const [slotCount, setSlotCount] = React.useState(1);
  const [manualDurationAdjusted, setManualDurationAdjusted] = React.useState(false);
  const [notes, setNotes] = React.useState('');
  const [selectedRecipeIds, setSelectedRecipeIds] = React.useState<string[]>([]);

  // Recipe Selector Panel & Magnifying Glass Search
  const [recipeSelectorOpen, setRecipeSelectorOpen] = React.useState(false);
  const [recipeSearch, setRecipeSearch] = React.useState('');
  const recipeSearchInputRef = React.useRef<HTMLInputElement>(null);

  // Quick Inline Function Creation inside Modal
  const [inlineNewSlots, setInlineNewSlots] = React.useState(2);
  const [inlineNewIcon, setInlineNewIcon] = React.useState('🧽');
  const [inlineNewColor, setInlineNewColor] = React.useState(COLOR_PALETTE[6]?.hex ?? '#6366F1');

  const maxFreeSlots = React.useMemo(() => {
    if (!target) return 96;
    return maxFreeSlotsFrom(target.startSlot, rowBlocks, target.existingBlock?.id);
  }, [target, rowBlocks]);

  // Initialize modal state whenever target opens
  React.useEffect(() => {
    if (!target) return;
    setTaskSearch('');
    setRecipeSearch('');
    setManualDurationAdjusted(false);

    if (target.existingBlock) {
      setSelectedTaskId(target.existingBlock.taskId);
      setSlotCount(target.existingBlock.slotCount);
      setNotes(target.existingBlock.notes);
      setSelectedRecipeIds(target.existingBlock.recipeIds);
      setRecipeSelectorOpen(target.existingBlock.recipeIds.length > 0);
    } else {
      const defaultTask = tasks[0];
      const initialTaskId = defaultTask?.id ?? '';
      setSelectedTaskId(initialTaskId);
      setNotes('');
      setSelectedRecipeIds([]);
      setRecipeSelectorOpen(false);

      // TIME PRIORITY RULE:
      // Single 15-min square click -> auto-fill default suggested slots (clamped to free space).
      // Multi-square manual drag (e.g. 6 squares = 1h30) -> strictly respect exact united interval!
      if (target.isSingleSquareClick && defaultTask) {
        setSlotCount(Math.min(defaultTask.suggestedSlots, maxFreeSlots));
      } else {
        setSlotCount(Math.min(target.slotCount, maxFreeSlots));
      }
    }
  }, [target, tasks, maxFreeSlots]);

  React.useEffect(() => {
    if (recipeSelectorOpen) {
      setTimeout(() => {
        recipeSearchInputRef.current?.focus();
      }, 40);
    }
  }, [recipeSelectorOpen]);

  if (!target) return null;

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? tasks[0];
  const isCookingSelected =
    Boolean(selectedTask?.isCooking) ||
    normalizeSearchText(selectedTask?.name ?? '').includes('cozinh');

  const normTaskQuery = normalizeSearchText(taskSearch);
  const filteredTasks = tasks.filter((t) =>
    !normTaskQuery ? true : normalizeSearchText(t.name).includes(normTaskQuery),
  );
  const exactTaskMatch = tasks.some((t) => normalizeSearchText(t.name) === normTaskQuery);

  const normRecipeQuery = normalizeSearchText(recipeSearch);
  const filteredRecipes = recipes.filter((r) => {
    if (!normRecipeQuery) return true;
    const haystack = normalizeSearchText(
      `${r.nome} ${r.categoria ?? ''} ${r.ingredientes.map((i) => i.nome_ingrediente).join(' ')}`,
    );
    return haystack.includes(normRecipeQuery);
  });

  const applyPriorityDurationForTask = (task: TaskFunction, nextRecipeIds: string[]) => {
    if (!target.isSingleSquareClick || manualDurationAdjusted || target.existingBlock) {
      // Respect user's manual dragged range!
      return;
    }
    if (nextRecipeIds.length > 0) {
      const totalMins = nextRecipeIds.reduce((sum, rid) => {
        const rec = recipes.find((r) => r.id === rid);
        return sum + (rec?.tempo_minutos ?? 0);
      }, 0);
      if (totalMins > 0) {
        setSlotCount(Math.min(minutesToSlots(totalMins), maxFreeSlots));
        return;
      }
    }
    setSlotCount(Math.min(task.suggestedSlots, maxFreeSlots));
  };

  const handleChooseTask = (task: TaskFunction) => {
    setSelectedTaskId(task.id);
    applyPriorityDurationForTask(task, selectedRecipeIds);
  };

  const handleToggleRecipe = (recipe: Receita) => {
    const exists = selectedRecipeIds.includes(recipe.id);
    const nextIds = exists
      ? selectedRecipeIds.filter((id) => id !== recipe.id)
      : [...selectedRecipeIds, recipe.id];
    setSelectedRecipeIds(nextIds);

    if (selectedTask) {
      applyPriorityDurationForTask(selectedTask, nextIds);
    }
  };

  const handleCreateInlineTask = () => {
    const clean = taskSearch.trim();
    if (!clean) return;
    const created = onCreateTask({
      name: clean,
      icon: inlineNewIcon,
      color: inlineNewColor,
      suggestedSlots: inlineNewSlots,
    });
    setTaskSearch('');
    handleChooseTask(created);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    onSaveBlock({
      id: target.existingBlock?.id,
      date: target.date,
      memberId: target.member.id,
      startSlot: target.startSlot,
      slotCount,
      taskId: selectedTask.id,
      notes,
      recipeIds: selectedRecipeIds,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 backdrop-blur-xs sm:p-4"
      onClick={onClose}
      data-testid="task-assignment-modal"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="liquid-glass-strong max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6"
      >
        {/* Modal Header: Member + Dynamic Time Interval */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
          <div className="flex items-center gap-3">
            <img
              src={target.member.avatarUrl}
              alt={target.member.name}
              className="h-11 w-11 rounded-full border-2 border-white object-cover shadow-xs"
            />
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700">
                {target.existingBlock ? 'Editar Bloco da Escala' : 'Atribuir Função na Escala'}
              </p>
              <h3 className="text-lg font-extrabold text-slate-900">{target.member.name}</h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Duration Pill + Optional +/- 15m Fine-tune */}
            <div className="inline-flex items-center gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-50/90 px-2.5 py-1.5">
              <button
                type="button"
                disabled={slotCount <= 1}
                onClick={() => {
                  setManualDurationAdjusted(true);
                  setSlotCount((c) => Math.max(1, c - 1));
                }}
                aria-label="Reduzir 15 min"
                className="cursor-pointer rounded-lg bg-white p-1 text-slate-700 shadow-2xs hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-3 w-3" />
              </button>

              <div className="px-1.5 text-center">
                <div
                  data-testid="modal-time-range"
                  className="flex items-center gap-1 font-mono text-xs font-extrabold text-indigo-950"
                >
                  <Clock className="h-3.5 w-3.5 text-indigo-600" />
                  {formatSlotRange(target.startSlot, slotCount)} • {formatSlotDuration(slotCount)}
                </div>
                <p className="text-[10px] font-semibold text-indigo-700">
                  {target.isSingleSquareClick && !manualDurationAdjusted && !target.existingBlock
                    ? 'Tempo sugerido automático'
                    : 'Intervalo exato respeitado'}
                </p>
              </div>

              <button
                type="button"
                disabled={slotCount >= maxFreeSlots}
                onClick={() => {
                  setManualDurationAdjusted(true);
                  setSlotCount((c) => Math.min(maxFreeSlots, c + 1));
                }}
                aria-label="Aumentar 15 min"
                className="cursor-pointer rounded-lg bg-white p-1 text-slate-700 shadow-2xs hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar modal"
              className="cursor-pointer rounded-2xl bg-slate-100 p-2 text-slate-500 hover:bg-slate-200 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {/* 1. Quick Function Search Bar + "+ Nova Função" Shortcut */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={taskSearch}
                onChange={(e) => setTaskSearch(e.target.value)}
                placeholder="Filtrar função pelo nome ou digitar uma nova..."
                data-testid="modal-task-search-input"
                className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pr-3.5 pl-10 text-sm font-medium text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
              />
            </div>

            <button
              type="button"
              onClick={onOpenFullTaskCatalog}
              className="cursor-pointer rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-indigo-700 hover:border-indigo-300 hover:bg-indigo-50"
            >
              + Nova Função
            </button>
          </div>

          {/* Direct Inline Creation when search term is not registered yet */}
          {normTaskQuery.length >= 2 && !exactTaskMatch && (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/75 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-indigo-950">
                  Criar função personalizada: &ldquo;{taskSearch.trim()}&rdquo;
                </span>
                <button
                  type="button"
                  onClick={handleCreateInlineTask}
                  data-testid="btn-inline-create-task"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Criar e Selecionar
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-slate-600">Tempo padrão:</span>
                {[1, 2, 3, 4, 6, 8].map((sl) => (
                  <button
                    key={sl}
                    type="button"
                    onClick={() => setInlineNewSlots(sl)}
                    className={`cursor-pointer rounded-lg px-2 py-1 font-mono text-[11px] font-bold ${
                      inlineNewSlots === sl
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white text-slate-700'
                    }`}
                  >
                    {formatSlotDuration(sl)}
                  </button>
                ))}
                <span className="ml-1 font-semibold text-slate-600">Ícone:</span>
                {TASK_ICON_OPTIONS.slice(4, 10).map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setInlineNewIcon(ic)}
                    className={`cursor-pointer rounded-lg p-1 text-sm ${
                      inlineNewIcon === ic ? 'bg-white ring-2 ring-indigo-600' : ''
                    }`}
                  >
                    {ic}
                  </button>
                ))}
                {COLOR_PALETTE.slice(0, 5).map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setInlineNewColor(c.hex)}
                    className={`h-4 w-4 cursor-pointer rounded-full ${
                      inlineNewColor === c.hex ? 'ring-2 ring-slate-900 ring-offset-1' : ''
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* 2. Clickable Function Chips / Cards */}
          <div>
            <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Escolha a Função / Tarefa
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {filteredTasks.map((task) => {
                const active = task.id === selectedTask?.id;
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => handleChooseTask(task)}
                    data-testid={`task-chip-${task.id}`}
                    className={`flex cursor-pointer flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-all ${
                      active
                        ? 'scale-[1.02] bg-white shadow-md ring-2'
                        : 'border-slate-200/80 bg-white/75 hover:border-slate-300 hover:bg-white'
                    }`}
                    style={
                      active
                        ? {
                            borderColor: task.color,
                            ['--tw-ring-color' as string]: `${task.color}55`,
                          }
                        : undefined
                    }
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-lg"
                        style={{ backgroundColor: `${task.color}22` }}
                      >
                        {task.icon}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                        {formatSlotDuration(task.suggestedSlots)}
                      </span>
                    </div>
                    <span className="mt-1 line-clamp-1 text-xs font-extrabold text-slate-900">
                      {task.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3.INTEGRATION WITH SAVED RECIPES ("📖 Vincular Receita Existente" + Magnifying Glass Search 🔍) */}
          <div
            className={`rounded-3xl border p-4 transition-all ${
              isCookingSelected
                ? 'border-orange-300 bg-gradient-to-br from-orange-50/95 via-amber-50/80 to-white shadow-sm ring-1 ring-orange-200/70'
                : 'border-slate-200/80 bg-slate-50/70'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold text-slate-900">
                    {isCookingSelected
                      ? '🍳 Cardápio & Receita da Escala Culinária'
                      : '📖 Receita Vinculada (Opcional)'}
                  </span>
                  {isCookingSelected && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2 py-0.5 text-[10px] font-extrabold text-orange-800">
                      <Sparkles className="h-2.5 w-2.5" />
                      Destaque Automático
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600">
                  Vincule 1 ou mais receitas já salvas para abrir o modo de preparo direto da barra da escala.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setRecipeSelectorOpen((v) => !v)}
                data-testid="btn-open-recipe-selector"
                className={`inline-flex cursor-pointer items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold shadow-sm transition-transform hover:scale-[1.02] ${
                  isCookingSelected
                    ? 'bg-orange-600 text-white hover:bg-orange-700'
                    : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                }`}
              >
                <BookOpen className="h-4 w-4" />
                {recipeSelectorOpen ? 'Ocultar Receitas Salvas' : '📖 Vincular Receita Existente'}
              </button>
            </div>

            {/* Currently Linked Recipes Badges */}
            {selectedRecipeIds.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {selectedRecipeIds.map((rid) => {
                  const rec = recipes.find((r) => r.id === rid);
                  if (!rec) return null;
                  return (
                    <span
                      key={rid}
                      data-testid={`selected-recipe-pill-${rid}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-orange-300 bg-white px-3 py-1 text-xs font-extrabold text-orange-950 shadow-2xs"
                    >
                      <span>📖 {rec.nome}</span>
                      <span className="text-[10px] font-semibold text-slate-500">
                        ({rec.tempo_minutos}m)
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenRecipePrepDirect(rec.id)}
                        className="ml-0.5 cursor-pointer rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-800 hover:bg-orange-200"
                      >
                        Ver preparo
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleRecipe(rec)}
                        aria-label={`Remover ${rec.nome}`}
                        className="cursor-pointer rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Saved Recipe Selector with Magnifying Glass Search (🔍) */}
            {recipeSelectorOpen && (
              <div
                className="mt-3.5 space-y-2.5 rounded-2xl border border-orange-200/80 bg-white p-3"
                data-testid="saved-recipes-selector"
              >
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-orange-600" />
                  <input
                    ref={recipeSearchInputRef}
                    type="text"
                    value={recipeSearch}
                    onChange={(e) => setRecipeSearch(e.target.value)}
                    placeholder="🔍 Buscar receita pelo nome, ingrediente ou categoria..."
                    data-testid="recipe-search-input"
                    className="w-full rounded-xl border border-orange-200 bg-orange-50/40 py-2 pr-8 pl-10 text-xs font-semibold text-slate-900 outline-none focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-500/15"
                  />
                  {recipeSearch && (
                    <button
                      type="button"
                      onClick={() => setRecipeSearch('')}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-full p-0.5 text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                  {filteredRecipes.length === 0 ? (
                    <p className="py-6 text-center text-xs font-semibold text-slate-500">
                      Nenhuma receita salva encontrada para &ldquo;{recipeSearch}&rdquo;.
                    </p>
                  ) : (
                    filteredRecipes.map((rec) => {
                      const isLinked = selectedRecipeIds.includes(rec.id);
                      return (
                        <button
                          key={rec.id}
                          type="button"
                          onClick={() => handleToggleRecipe(rec)}
                          data-testid={`recipe-option-${rec.id}`}
                          className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-2.5 text-left transition-all ${
                            isLinked
                              ? 'border-orange-400 bg-orange-50/90 ring-1 ring-orange-300'
                              : 'border-slate-100 bg-slate-50/60 hover:border-orange-200 hover:bg-orange-50/35'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {rec.foto_url ? (
                              <img
                                src={rec.foto_url}
                                alt={rec.nome}
                                className="h-11 w-14 shrink-0 rounded-xl object-cover"
                              />
                            ) : (
                              <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-lg">
                                🍲
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-xs font-extrabold text-slate-900">
                                {rec.nome}
                              </p>
                              <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-500">
                                <span className="font-semibold text-orange-700">
                                  ⏱️ {rec.tempo_minutos} min
                                </span>
                                <span>•</span>
                                <span>🍽️ {rec.rendimento_porcoes} porções</span>
                                {rec.categoria && (
                                  <>
                                    <span>•</span>
                                    <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                      {rec.categoria}
                                    </span>
                                  </>
                                )}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-extrabold ${
                              isLinked
                                ? 'bg-orange-600 text-white'
                                : 'border border-slate-200 bg-white text-slate-700'
                            }`}
                          >
                            {isLinked ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Vinculada
                              </>
                            ) : (
                              'Vincular'
                            )}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 4. Short Notes / Location Field */}
          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Observação ou Local (Opcional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder='Ex.: "Almoço da família", "Banheiro social", "Jantar às 20h"'
              maxLength={90}
              data-testid="modal-notes-input"
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-indigo-500"
            />
          </div>

          {/* 5. Footer Buttons: Delete Block / Cancel / Save */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-4">
            {target.existingBlock ? (
              <button
                type="button"
                onClick={() => {
                  if (target.existingBlock) {
                    onDeleteBlock(target.existingBlock.id);
                    onClose();
                  }
                }}
                data-testid="btn-delete-block"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-extrabold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4" />
                Excluir Bloco
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-2xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                data-testid="btn-save-block"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition-transform hover:scale-[1.02] hover:bg-slate-800"
              >
                <Check className="h-4 w-4 text-emerald-400" />
                Salvar na Escala
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
