import * as React from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import {
  clampDragEndSlot,
  DEFAULT_SCROLL_HOUR,
  formatSlotDuration,
  formatSlotRange,
  HOURS_IN_DAY,
  MEMBER_COLUMN_WIDTH_PX,
  parseIsoDate,
  selectionBounds,
  shiftIsoDate,
  SLOT_PITCH_PX,
  SLOTS_PER_HOUR,
  TIMELINE_TOTAL_WIDTH_PX,
  toIsoDate,
} from '../lib/timelineEngine';
import type {
  ActiveSlotSelection,
  Receita,
  ResizeDragState,
  RoleDefinition,
  ScheduleBlock,
  TaskFunction,
  TeamMember,
} from '../types';
import { TimelineRow } from './TimelineRow';

export interface AssignmentModalTarget {
  member: TeamMember;
  date: string;
  startSlot: number;
  slotCount: number;
  /** True when user clicked 1 single standalone 15-min square without dragging across multiple */
  isSingleSquareClick: boolean;
  existingBlock?: ScheduleBlock;
}

interface DayScheduleViewProps {
  date: string;
  initialScrollLeft?: number | null;
  members: TeamMember[];
  roles: RoleDefinition[];
  dailyRoles: Record<string, Record<string, string>>;
  tasks: TaskFunction[];
  blocks: ScheduleBlock[];
  recipes: Receita[];
  onNavigateDate: (nextDate: string) => void;
  onBackToMonth: () => void;
  onOpenTaskCatalog: () => void;
  onAddMember: (name: string, initialRoleId?: string, forDate?: string) => TeamMember;
  onUpdateMember: (memberId: string, patch: Partial<Omit<TeamMember, 'id'>>) => void;
  onRemoveMember: (memberId: string) => void;
  onSetMemberRoleForDate: (date: string, memberId: string, roleId: string | null) => void;
  onCreateRole: (input: { name: string; icon: string; color: string }) => RoleDefinition;
  onResizeBlock: (blockId: string, newStartSlot: number, newSlotCount: number) => void;
  onOpenAssignmentModal: (target: AssignmentModalTarget) => void;
  onOpenRecipePrep: (
    recipeId: string,
    context: { date: string; scrollLeft: number; memberName?: string; timeRange?: string },
  ) => void;
  activeModalOpen: boolean;
  onToast: (msg: string) => void;
}

export const DayScheduleView: React.FC<DayScheduleViewProps> = ({
  date,
  initialScrollLeft,
  members,
  roles,
  dailyRoles,
  tasks,
  blocks,
  recipes,
  onNavigateDate,
  onBackToMonth,
  onOpenTaskCatalog,
  onAddMember,
  onUpdateMember,
  onRemoveMember,
  onSetMemberRoleForDate,
  onCreateRole,
  onResizeBlock,
  onOpenAssignmentModal,
  onOpenRecipePrep,
  activeModalOpen,
  onToast,
}) => {
  const scrollerRef = React.useRef<HTMLDivElement>(null);

  const [rawSelection, setSelection] = React.useState<ActiveSlotSelection | null>(null);
  const [hoveredBlock, setHoveredBlock] = React.useState<ScheduleBlock | null>(null);
  const [resizeDrag, setResizeDrag] = React.useState<ResizeDragState | null>(null);

  const [addingMemberOpen, setAddingMemberOpen] = React.useState(false);
  const [newMemberName, setNewMemberName] = React.useState('');
  const [newMemberRoleId, setNewMemberRoleId] = React.useState(roles[0]?.id ?? '');

  const selection = rawSelection && rawSelection.date === date ? rawSelection : null;

  // Clear draft selection once modal closes after saving/canceling
  const prevModalOpenRef = React.useRef(activeModalOpen);
  React.useEffect(() => {
    if (prevModalOpenRef.current && !activeModalOpen) {
      setSelection(null);
    }
    prevModalOpenRef.current = activeModalOpen;
  }, [activeModalOpen]);

  React.useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    if (typeof initialScrollLeft === 'number' && initialScrollLeft >= 0) {
      el.scrollLeft = initialScrollLeft;
    } else {
      el.scrollLeft = DEFAULT_SCROLL_HOUR * SLOTS_PER_HOUR * SLOT_PITCH_PX - 20;
    }
  }, [initialScrollLeft]);

  const scrollToHour = (hour: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({
      left: Math.max(0, hour * SLOTS_PER_HOUR * SLOT_PITCH_PX - 20),
      behavior: 'smooth',
    });
  };

  const activeMembers = React.useMemo(() => members.filter((m) => m.active), [members]);
  const tasksMap = React.useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);
  const recipesMap = React.useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);
  const membersMap = React.useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const dayBlocks = React.useMemo(
    () => blocks.filter((b) => b.date === date),
    [blocks, date],
  );
  const dayRoleMap = dailyRoles[date] || {};

  const totalDaySlots = React.useMemo(
    () => dayBlocks.reduce((acc, b) => acc + b.slotCount, 0),
    [dayBlocks],
  );

  // Scheduled recipes summary cards for this specific day
  const scheduledDayRecipes = React.useMemo(() => {
    const list: {
      recipe: Receita;
      memberName: string;
      timeRange: string;
      blockId: string;
    }[] = [];
    for (const blk of dayBlocks) {
      const mem = membersMap.get(blk.memberId);
      for (const rid of blk.recipeIds) {
        const rec = recipesMap.get(rid);
        if (rec) {
          list.push({
            recipe: rec,
            memberName: mem?.name ?? 'Equipe',
            timeRange: formatSlotRange(blk.startSlot, blk.slotCount),
            blockId: blk.id,
          });
        }
      }
    }
    return list;
  }, [dayBlocks, membersMap, recipesMap]);

  // Real-time Dynamic Duration Info (Dragging, Resizing, Hovering or Day Summary)
  const realtimeHeader = React.useMemo(() => {
    if (resizeDrag) {
      const mem = membersMap.get(resizeDrag.memberId);
      return {
        isLive: true,
        rangeText: formatSlotRange(resizeDrag.previewStartSlot, resizeDrag.previewSlotCount),
        durationText: formatSlotDuration(resizeDrag.previewSlotCount),
        contextText: mem ? `Redimensionando • ${mem.name}` : 'Redimensionando bloco',
        highlightStartHour: Math.floor(resizeDrag.previewStartSlot / SLOTS_PER_HOUR),
        highlightEndHour: Math.floor(
          (resizeDrag.previewStartSlot + resizeDrag.previewSlotCount - 1) / SLOTS_PER_HOUR,
        ),
      };
    }

    if (selection) {
      const bounds = selectionBounds(selection.anchorSlot, selection.endSlot);
      const mem = membersMap.get(selection.memberId);
      return {
        isLive: true,
        rangeText: formatSlotRange(bounds.startSlot, bounds.slotCount),
        durationText: formatSlotDuration(bounds.slotCount),
        contextText: mem ? `Selecionando • ${mem.name}` : 'Selecionando horário',
        highlightStartHour: Math.floor(bounds.startSlot / SLOTS_PER_HOUR),
        highlightEndHour: Math.floor((bounds.startSlot + bounds.slotCount - 1) / SLOTS_PER_HOUR),
      };
    }

    if (hoveredBlock && hoveredBlock.date === date) {
      const mem = membersMap.get(hoveredBlock.memberId);
      const task = tasksMap.get(hoveredBlock.taskId);
      return {
        isLive: true,
        rangeText: formatSlotRange(hoveredBlock.startSlot, hoveredBlock.slotCount),
        durationText: formatSlotDuration(hoveredBlock.slotCount),
        contextText: `${mem?.name ?? ''} • ${task?.icon ?? ''} ${task?.name ?? 'Tarefa'}`,
        highlightStartHour: Math.floor(hoveredBlock.startSlot / SLOTS_PER_HOUR),
        highlightEndHour: Math.floor(
          (hoveredBlock.startSlot + hoveredBlock.slotCount - 1) / SLOTS_PER_HOUR,
        ),
      };
    }

    return {
      isLive: false,
      rangeText: dayBlocks.length > 0 ? `${dayBlocks.length} tarefa(s) hoje` : 'Escala livre',
      durationText: totalDaySlots > 0 ? formatSlotDuration(totalDaySlots) : '0min',
      contextText: 'Clique ou arraste nos retângulos de 15 min para escalar',
      highlightStartHour: -1,
      highlightEndHour: -1,
    };
  }, [resizeDrag, selection, hoveredBlock, date, dayBlocks.length, totalDaySlots, membersMap, tasksMap]);

  const parsedDate = parseIsoDate(date);
  const formattedDayTitle = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(parsedDate);
  const shortDateBr = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  }).format(parsedDate);
  const todayIso = toIsoDate(new Date());

  const handleCreateMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    const created = onAddMember(newMemberName.trim(), newMemberRoleId || undefined, date);
    setNewMemberName('');
    setAddingMemberOpen(false);
    onToast(`👤 ${created.name} adicionado(a) à equipe!`);
  };

  const triggerOpenPrepWithScroll = (
    recipeId: string,
    extra?: { memberName?: string; timeRange?: string },
  ) => {
    const currentScroll = scrollerRef.current?.scrollLeft ?? 0;
    onOpenRecipePrep(recipeId, {
      date,
      scrollLeft: currentScroll,
      memberName: extra?.memberName,
      timeRange: extra?.timeRange,
    });
  };

  return (
    <main
      className="mx-auto max-w-[1620px] space-y-4 px-3 py-5 sm:px-6"
      data-testid="day-schedule-view"
    >
      {/* Top Day Header + Date Navigation (< Hoje >) */}
      <div className="flex flex-col justify-between gap-3.5 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackToMonth}
              data-testid="btn-back-to-calendar"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/85 px-3 py-1 text-xs font-bold text-slate-700 transition-colors hover:bg-white hover:text-indigo-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Calendário Mensal
            </button>
            <span className="rounded-full bg-indigo-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              Operação do Dia • {date}
            </span>
          </div>

          <h2 className="mt-1.5 text-2xl font-extrabold capitalize tracking-tight text-slate-900 sm:text-3xl">
            {formattedDayTitle}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenTaskCatalog}
            data-testid="btn-new-task-top"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-2 text-xs font-bold text-indigo-900 transition-colors hover:bg-indigo-100"
          >
            <Plus className="h-3.5 w-3.5 text-indigo-600" />
            + Nova Função
          </button>

          <button
            type="button"
            onClick={() => setAddingMemberOpen((v) => !v)}
            data-testid="btn-add-person-top"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-slate-200 bg-white/90 px-3.5 py-2 text-xs font-bold text-slate-800 shadow-2xs transition-colors hover:bg-white"
          >
            <UserPlus className="h-3.5 w-3.5 text-emerald-600" />
            + Adicionar Pessoa
          </button>

          {/* Fast Day Switcher: < Hoje > */}
          <div className="inline-flex items-center rounded-2xl border border-white/90 bg-white/85 p-1 shadow-xs">
            <button
              type="button"
              onClick={() => onNavigateDate(shiftIsoDate(date, -1))}
              aria-label="Dia anterior"
              data-testid="btn-prev-day"
              className="cursor-pointer rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateDate(todayIso)}
              data-testid="btn-today"
              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                date === todayIso
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => onNavigateDate(shiftIsoDate(date, 1))}
              aria-label="Próximo dia"
              data-testid="btn-next-day"
              className="cursor-pointer rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Inline "+ Adicionar Pessoa" Drawer Card */}
      {addingMemberOpen && (
        <form
          onSubmit={handleCreateMemberSubmit}
          data-testid="add-person-form"
          className="liquid-glass-strong flex flex-wrap items-end gap-3 rounded-3xl p-4"
        >
          <div className="min-w-[200px] flex-1">
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Nome do Membro da Equipe
            </label>
            <input
              type="text"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              placeholder="Ex.: Mariana, Roberto..."
              autoFocus
              maxLength={32}
              data-testid="input-new-person-name"
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-indigo-500"
            />
          </div>

          <div className="min-w-[190px]">
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Cargo de Hoje ({shortDateBr})
            </label>
            <select
              value={newMemberRoleId}
              onChange={(e) => setNewMemberRoleId(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 outline-none focus:border-indigo-500"
            >
              <option value="">Definir depois</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.icon} {r.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              data-testid="btn-confirm-add-person"
              className="cursor-pointer rounded-2xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              Cadastrar Pessoa
            </button>
            <button
              type="button"
              onClick={() => setAddingMemberOpen(false)}
              className="cursor-pointer rounded-2xl bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}

      {/* Real-time Dynamic Duration & Hour Jump Bar */}
      <div className="liquid-glass flex flex-wrap items-center justify-between gap-3 rounded-3xl px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <div
            data-testid="realtime-duration-pill"
            className={`inline-flex items-center gap-2.5 rounded-full border px-4 py-1.5 transition-all ${
              realtimeHeader.isLive
                ? 'scale-[1.02] border-indigo-400 bg-indigo-600 text-white shadow-md'
                : 'border-indigo-200/80 bg-indigo-50/90 text-slate-900'
            }`}
          >
            <Clock
              className={`h-4 w-4 ${realtimeHeader.isLive ? 'text-orange-300' : 'text-indigo-600'}`}
            />
            <span className="font-mono text-sm font-extrabold tabular-nums">
              {realtimeHeader.rangeText} • {realtimeHeader.durationText}
            </span>
          </div>

          <span className="text-xs font-semibold text-slate-600">
            {realtimeHeader.contextText}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Ir para:
          </span>
          {[7, 9, 12, 15, 19].map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => scrollToHour(h)}
              className="cursor-pointer rounded-xl border border-slate-200/80 bg-white/75 px-2.5 py-1 font-mono text-xs font-bold text-slate-700 transition-colors hover:border-indigo-300 hover:bg-white hover:text-indigo-700"
            >
              {String(h).padStart(2, '0')}:00
            </button>
          ))}
        </div>
      </div>

      {/* Anti-Spreadsheet Liquid Glass Timeline Card */}
      <div className="liquid-glass overflow-hidden rounded-3xl p-3">
        <div
          ref={scrollerRef}
          className="timeline-scroller relative w-full overflow-x-auto pb-2"
          data-testid="timeline-scroller"
        >
          <div
            className="flex flex-col gap-2.5"
            style={{ width: MEMBER_COLUMN_WIDTH_PX + TIMELINE_TOTAL_WIDTH_PX + 16 }}
          >
            {/* STICKY HOURS HEADER */}
            <div className="liquid-hours-header sticky top-0 z-20 flex items-center rounded-2xl py-2.5">
              <div
                className="liquid-sticky-col sticky left-0 z-30 flex shrink-0 items-center justify-between gap-2 rounded-l-2xl px-4 py-1"
                style={{ width: MEMBER_COLUMN_WIDTH_PX }}
              >
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Equipe ({activeMembers.length}) • Cargo Hoje
                </span>
                <button
                  type="button"
                  onClick={() => setAddingMemberOpen(true)}
                  data-testid="btn-sidebar-add-person"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 transition-transform hover:scale-105 hover:bg-indigo-100"
                >
                  <Plus className="h-3 w-3" />
                  Pessoa
                </button>
              </div>

              <div
                className="relative flex shrink-0 items-center"
                style={{ width: TIMELINE_TOTAL_WIDTH_PX }}
                data-testid="timeline-hours-bar"
              >
                {Array.from({ length: HOURS_IN_DAY }, (_, hour) => {
                  const highlighted =
                    hour >= realtimeHeader.highlightStartHour &&
                    hour <= realtimeHeader.highlightEndHour;

                  return (
                    <div
                      key={hour}
                      className={`flex shrink-0 flex-col justify-center rounded-xl pl-1.5 transition-colors ${
                        highlighted ? 'bg-indigo-500/12 text-indigo-800' : 'text-slate-700'
                      }`}
                      style={{ width: SLOTS_PER_HOUR * SLOT_PITCH_PX }}
                    >
                      <span className="font-mono text-xs font-extrabold tabular-nums">
                        {String(hour).padStart(2, '0')}:00
                      </span>
                      <div className="mt-1 flex items-center gap-[42px] pl-3.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                        <span className="h-1 w-1 rounded-full bg-slate-300" />
                        <span className="h-1 w-1 rounded-full bg-slate-300" />
                        <span className="h-1 w-1 rounded-full bg-slate-300" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* TEAM ROWS */}
            {activeMembers.map((member) => {
              const rowBlocks = dayBlocks.filter((b) => b.memberId === member.id);
              const rowSelection =
                selection && selection.memberId === member.id ? selection : null;
              const rowSelBounds = rowSelection
                ? selectionBounds(rowSelection.anchorSlot, rowSelection.endSlot)
                : null;

              return (
                <TimelineRow
                  key={member.id}
                  member={member}
                  dateLabel={shortDateBr}
                  assignedRoleId={dayRoleMap[member.id] ?? null}
                  roles={roles}
                  tasksMap={tasksMap}
                  recipesMap={recipesMap}
                  rowBlocks={rowBlocks}
                  rowSelection={rowSelection}
                  rowSelBounds={rowSelBounds}
                  resizeDrag={resizeDrag && resizeDrag.memberId === member.id ? resizeDrag : null}
                  canRemoveMember={activeMembers.length > 1}
                  onUpdateMember={(patch) => onUpdateMember(member.id, patch)}
                  onRemoveMember={() => {
                    onRemoveMember(member.id);
                    onToast(`Membro ${member.name} removido da equipe.`);
                  }}
                  onSelectDailyRole={(roleId) => {
                    onSetMemberRoleForDate(date, member.id, roleId);
                    const found = roles.find((r) => r.id === roleId);
                    onToast(
                      found
                        ? `${member.name} definido(a) como ${found.name} em ${shortDateBr}.`
                        : `Cargo de ${member.name} limpo em ${shortDateBr}.`,
                    );
                  }}
                  onCreateRole={onCreateRole}
                  onStartSelection={(slot) => {
                    setSelection({
                      date,
                      memberId: member.id,
                      anchorSlot: slot,
                      endSlot: slot,
                      dragging: true,
                      draggedMultiple: false,
                    });
                  }}
                  onDragSelection={(desiredSlot) => {
                    setSelection((prev) => {
                      if (!prev || !prev.dragging || prev.memberId !== member.id) return prev;
                      const clamped = clampDragEndSlot(prev.anchorSlot, desiredSlot, rowBlocks);
                      const multi = prev.draggedMultiple || clamped !== prev.anchorSlot;
                      if (clamped === prev.endSlot && multi === prev.draggedMultiple) return prev;
                      return {
                        ...prev,
                        endSlot: clamped,
                        draggedMultiple: multi,
                      };
                    });
                  }}
                  onFinishSelection={() => {
                    setSelection((prev) => {
                      if (!prev || prev.memberId !== member.id) return prev;
                      const finished = { ...prev, dragging: false };
                      const bounds = selectionBounds(finished.anchorSlot, finished.endSlot);
                      const isSingleSquareClick =
                        !finished.draggedMultiple && bounds.slotCount === 1;

                      // Open centered Quick Assignment Modal right as the elastic merge settles
                      setTimeout(() => {
                        onOpenAssignmentModal({
                          member,
                          date,
                          startSlot: bounds.startSlot,
                          slotCount: bounds.slotCount,
                          isSingleSquareClick,
                        });
                      }, 90);

                      return finished;
                    });
                  }}
                  onClickDraftBar={() => {
                    if (!rowSelection || !rowSelBounds) return;
                    onOpenAssignmentModal({
                      member,
                      date,
                      startSlot: rowSelBounds.startSlot,
                      slotCount: rowSelBounds.slotCount,
                      isSingleSquareClick:
                        !rowSelection.draggedMultiple && rowSelBounds.slotCount === 1,
                    });
                  }}
                  onClearSelection={() => setSelection(null)}
                  onClickSavedBlock={(blk) => {
                    onOpenAssignmentModal({
                      member,
                      date: blk.date,
                      startSlot: blk.startSlot,
                      slotCount: blk.slotCount,
                      isSingleSquareClick: false,
                      existingBlock: blk,
                    });
                  }}
                  onHoverBlock={setHoveredBlock}
                  onStartResize={(st) => setResizeDrag(st)}
                  onMoveResize={(previewStartSlot, previewSlotCount) => {
                    setResizeDrag((prev) =>
                      prev ? { ...prev, previewStartSlot, previewSlotCount } : null,
                    );
                  }}
                  onCommitResize={(blockId, finalStartSlot, finalSlotCount) => {
                    setResizeDrag(null);
                    onResizeBlock(blockId, finalStartSlot, finalSlotCount);
                    onToast(
                      `⏱️ Horário ajustado para ${formatSlotRange(finalStartSlot, finalSlotCount)} (${formatSlotDuration(finalSlotCount)}).`,
                    );
                  }}
                  onOpenRecipePrep={(recipeId) => {
                    const matchingBlock = rowBlocks.find((b) => b.recipeIds.includes(recipeId));
                    triggerOpenPrepWithScroll(recipeId, {
                      memberName: member.name,
                      timeRange: matchingBlock
                        ? formatSlotRange(matchingBlock.startSlot, matchingBlock.slotCount)
                        : undefined,
                    });
                  }}
                  onToast={onToast}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Scheduled Recipes Strip for the Active Day (Clickable straight into Preparation Area!) */}
      {scheduledDayRecipes.length > 0 && (
        <section
          aria-label="Receitas escaladas no dia"
          className="liquid-glass rounded-3xl p-4 sm:p-5"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-600">
                <ChefHat className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Cardápio & Receitas Escaladas neste Dia ({scheduledDayRecipes.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Clique no nome da receita para abrir imediatamente a Área de Preparo passo a passo
                </p>
              </div>
            </div>
            <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800 sm:inline-flex">
              <Sparkles className="h-3 w-3 text-emerald-600" />
              Integrado ao Livro VIDA
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {scheduledDayRecipes.map(({ recipe, memberName, timeRange, blockId }) => (
              <button
                key={`${blockId}-${recipe.id}`}
                type="button"
                onClick={() =>
                  triggerOpenPrepWithScroll(recipe.id, { memberName, timeRange })
                }
                data-testid={`day-card-recipe-${recipe.id}`}
                className="group flex cursor-pointer items-center gap-3.5 rounded-2xl border border-orange-200/80 bg-white/85 p-3 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-orange-400 hover:bg-white hover:shadow-md"
              >
                {recipe.foto_url ? (
                  <img
                    src={recipe.foto_url}
                    alt={recipe.nome}
                    className="h-14 w-16 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-2xl">
                    🍲
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-slate-900 group-hover:text-orange-700">
                    📖 {recipe.nome}
                  </p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-slate-600">
                    👩‍🍳 {memberName} • {timeRange}
                  </p>
                  <p className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                    <span>⏱️ {recipe.tempo_minutos} min</span>
                    <span>•</span>
                    <span>🍽️ {recipe.rendimento_porcoes} porções</span>
                    <span className="ml-auto inline-flex items-center gap-0.5 font-bold text-orange-600">
                      <BookOpen className="h-3 w-3" />
                      Preparo →
                    </span>
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
