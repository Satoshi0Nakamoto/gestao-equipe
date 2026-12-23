import * as React from 'react';
import { motion } from 'framer-motion';
import { Camera, Check, GripVertical, Pencil, Trash2, X } from 'lucide-react';
import { compressImageFileToDataUrl } from '../lib/imageCompressor';
import {
  blockGeometry,
  clampResizeEndSlot,
  clampResizeStartSlot,
  formatSlotDuration,
  formatSlotRange,
  MEMBER_COLUMN_WIDTH_PX,
  SLOT_PITCH_PX,
  SLOTS_PER_HOUR,
  slotToTimeLabel,
  TIMELINE_TOTAL_WIDTH_PX,
  TOTAL_DAY_SLOTS,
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
import { RoleSelectorPopover } from './RoleSelectorPopover';

const ELASTIC_BAR_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 31,
  mass: 0.65,
};

interface TimelineRowProps {
  member: TeamMember;
  dateLabel: string;
  assignedRoleId: string | null;
  roles: RoleDefinition[];
  tasksMap: ReadonlyMap<string, TaskFunction>;
  recipesMap: ReadonlyMap<string, Receita>;
  rowBlocks: readonly ScheduleBlock[];
  rowSelection: ActiveSlotSelection | null;
  rowSelBounds: { startSlot: number; endSlot: number; slotCount: number } | null;
  resizeDrag: ResizeDragState | null;
  canRemoveMember: boolean;
  onUpdateMember: (patch: Partial<Omit<TeamMember, 'id'>>) => void;
  onRemoveMember: () => void;
  onSelectDailyRole: (roleId: string | null) => void;
  onCreateRole: (input: { name: string; icon: string; color: string }) => RoleDefinition;
  onStartSelection: (slot: number) => void;
  onDragSelection: (slot: number) => void;
  onFinishSelection: () => void;
  onClickDraftBar: () => void;
  onClearSelection: () => void;
  onClickSavedBlock: (block: ScheduleBlock) => void;
  onHoverBlock: (block: ScheduleBlock | null) => void;
  onStartResize: (state: ResizeDragState) => void;
  onMoveResize: (previewStartSlot: number, previewSlotCount: number) => void;
  onCommitResize: (blockId: string, finalStartSlot: number, finalSlotCount: number) => void;
  onOpenRecipePrep: (recipeId: string) => void;
  onToast: (msg: string) => void;
}

export const TimelineRow: React.FC<TimelineRowProps> = ({
  member,
  dateLabel,
  assignedRoleId,
  roles,
  tasksMap,
  recipesMap,
  rowBlocks,
  rowSelection,
  rowSelBounds,
  resizeDrag,
  canRemoveMember,
  onUpdateMember,
  onRemoveMember,
  onSelectDailyRole,
  onCreateRole,
  onStartSelection,
  onDragSelection,
  onFinishSelection,
  onClickDraftBar,
  onClearSelection,
  onClickSavedBlock,
  onHoverBlock,
  onStartResize,
  onMoveResize,
  onCommitResize,
  onOpenRecipePrep,
  onToast,
}) => {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const avatarInputRef = React.useRef<HTMLInputElement>(null);
  const suppressClickRef = React.useRef(false);

  const [editingName, setEditingName] = React.useState(false);
  const [draftName, setDraftName] = React.useState(member.name);

  React.useEffect(() => {
    setDraftName(member.name);
  }, [member.name]);

  const slotFromClientX = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    const relX = clientX - rect.left;
    return Math.max(0, Math.min(TOTAL_DAY_SLOTS - 1, Math.floor(relX / SLOT_PITCH_PX)));
  };

  const occupiedSet = React.useMemo(() => {
    const s = new Set<number>();
    for (const b of rowBlocks) {
      const start =
        resizeDrag && resizeDrag.blockId === b.id ? resizeDrag.previewStartSlot : b.startSlot;
      const count =
        resizeDrag && resizeDrag.blockId === b.id ? resizeDrag.previewSlotCount : b.slotCount;
      for (let i = start; i < start + count; i++) {
        s.add(i);
      }
    }
    return s;
  }, [rowBlocks, resizeDrag]);

  const totalBookedSlots = React.useMemo(
    () =>
      rowBlocks.reduce(
        (acc, b) =>
          acc +
          (resizeDrag && resizeDrag.blockId === b.id ? resizeDrag.previewSlotCount : b.slotCount),
        0,
      ),
    [rowBlocks, resizeDrag],
  );

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, {
        maxDimension: 220,
        quality: 0.82,
      });
      onUpdateMember({ avatarUrl: compressed });
      onToast(`📸 Foto de ${member.name} atualizada com compressão leve!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao processar foto.');
    }
  };

  const commitName = () => {
    const clean = draftName.trim();
    if (clean && clean !== member.name) {
      onUpdateMember({ name: clean });
    } else {
      setDraftName(member.name);
    }
    setEditingName(false);
  };

  const handleResizePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    block: ScheduleBlock,
    edge: 'start' | 'end',
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const target = e.currentTarget;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic pointer events fallback
    }
    suppressClickRef.current = true;

    const fixedEnd = block.startSlot + block.slotCount - 1;
    const fixedStart = block.startSlot;

    let currentStart = block.startSlot;
    let currentCount = block.slotCount;

    onStartResize({
      blockId: block.id,
      memberId: member.id,
      edge,
      previewStartSlot: currentStart,
      previewSlotCount: currentCount,
    });

    const handleMove = (ev: PointerEvent) => {
      const hoveredSlot = slotFromClientX(ev.clientX);
      if (edge === 'start') {
        const nextStart = clampResizeStartSlot(hoveredSlot, fixedEnd, rowBlocks, block.id);
        const nextCount = Math.max(1, fixedEnd - nextStart + 1);
        if (nextStart !== currentStart || nextCount !== currentCount) {
          currentStart = nextStart;
          currentCount = nextCount;
          onMoveResize(currentStart, currentCount);
        }
      } else {
        const nextEnd = clampResizeEndSlot(fixedStart, hoveredSlot, rowBlocks, block.id);
        const nextCount = Math.max(1, nextEnd - fixedStart + 1);
        if (nextCount !== currentCount) {
          currentCount = nextCount;
          onMoveResize(currentStart, currentCount);
        }
      }
    };

    const handleUp = (ev: PointerEvent) => {
      try {
        if (target.hasPointerCapture(ev.pointerId)) {
          target.releasePointerCapture(ev.pointerId);
        }
      } catch {
        // Ignore synthetic pointer release
      }
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      onCommitResize(block.id, currentStart, currentCount);
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  return (
    <div
      className="group/row flex items-center rounded-2xl border border-white/85 bg-white/65 shadow-2xs transition-shadow hover:shadow-md"
      data-testid={`member-row-${member.id}`}
    >
      {/* FIXED LEFT COLUMN: Avatar + Editable Name + "Cargo de Hoje" Dropdown */}
      <div
        className="liquid-sticky-col sticky left-0 z-10 flex shrink-0 items-center gap-3 rounded-l-2xl px-3.5 py-2.5"
        style={{ width: MEMBER_COLUMN_WIDTH_PX }}
      >
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="hidden"
          onChange={handleAvatarUpload}
        />

        {/* Circular Clickable Photo */}
        <button
          type="button"
          onClick={() => avatarInputRef.current?.click()}
          title={`Clique para trocar a foto de ${member.name}`}
          data-testid={`member-avatar-btn-${member.id}`}
          className="group/av relative shrink-0 cursor-pointer rounded-full focus:outline-none"
        >
          <img
            src={member.avatarUrl}
            alt={member.name}
            draggable={false}
            className="h-11 w-11 rounded-full object-cover shadow-xs ring-2 ring-offset-1 transition-transform group-hover/av:scale-105"
            style={{ ['--tw-ring-color' as string]: member.accentColor }}
          />
          <span className="absolute -right-0.5 -bottom-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition-transform group-hover/av:scale-110">
            <Camera className="h-2.5 w-2.5" />
          </span>
        </button>

        {/* Inline Editable Name + Per-Date Role Selector */}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-1">
            {editingName ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitName();
                }}
                className="flex min-w-0 flex-1 items-center gap-1"
              >
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  onBlur={commitName}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setDraftName(member.name);
                      setEditingName(false);
                    }
                  }}
                  autoFocus
                  maxLength={32}
                  data-testid={`member-name-input-${member.id}`}
                  className="w-full min-w-0 rounded-lg border border-indigo-400 bg-white px-2 py-0.5 text-xs font-bold text-slate-900 outline-none"
                />
                <button
                  type="submit"
                  className="cursor-pointer rounded-md bg-indigo-600 p-0.5 text-white"
                >
                  <Check className="h-3 w-3" />
                </button>
              </form>
            ) : (
              <div className="flex min-w-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditingName(true)}
                  title="Clique para editar o nome"
                  data-testid={`member-name-btn-${member.id}`}
                  className="cursor-pointer truncate text-sm font-extrabold text-slate-900 hover:text-indigo-700"
                >
                  {member.name}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingName(true)}
                  aria-label={`Editar nome de ${member.name}`}
                  className="cursor-pointer rounded p-0.5 text-slate-400 opacity-0 transition-opacity hover:text-slate-700 group-hover/row:opacity-100"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </div>
            )}

            <div className="flex shrink-0 items-center gap-1">
              {totalBookedSlots > 0 && (
                <span className="rounded-full bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                  {formatSlotDuration(totalBookedSlots)}
                </span>
              )}
              {canRemoveMember && (
                <button
                  type="button"
                  onClick={onRemoveMember}
                  title={`Remover ${member.name}`}
                  data-testid={`remove-member-${member.id}`}
                  className="cursor-pointer rounded-lg p-1 text-slate-300 opacity-0 transition-all hover:bg-rose-50 hover:text-rose-600 group-hover/row:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <RoleSelectorPopover
            memberId={member.id}
            memberName={member.name}
            dateLabel={dateLabel}
            assignedRoleId={assignedRoleId}
            roles={roles}
            onSelectRole={onSelectDailyRole}
            onCreateRole={onCreateRole}
          />
        </div>
      </div>

      {/* HORIZONTAL 15-MIN CAPSULES TRACK + ELASTIC FUSED BARS */}
      <div
        ref={trackRef}
        className="relative flex h-[76px] shrink-0 select-none items-center"
        style={{ width: TIMELINE_TOTAL_WIDTH_PX }}
        data-testid={`timeline-track-${member.id}`}
        onPointerMove={(e) => {
          if (!rowSelection?.dragging) return;
          onDragSelection(slotFromClientX(e.clientX));
        }}
        onPointerUp={(e) => {
          if (!rowSelection?.dragging) return;
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            // Ignore synthetic pointer release
          }
          onFinishSelection();
        }}
        onPointerCancel={(e) => {
          if (!rowSelection?.dragging) return;
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            // Ignore synthetic pointer release
          }
          onFinishSelection();
        }}
      >
        {Array.from({ length: TOTAL_DAY_SLOTS }, (_, slot) => {
          const isOccupied = occupiedSet.has(slot);
          const underMerge =
            rowSelBounds !== null && slot >= rowSelBounds.startSlot && slot <= rowSelBounds.endSlot;
          const isHourStart = slot % SLOTS_PER_HOUR === 0;

          return (
            <div
              key={slot}
              className="flex shrink-0 items-center justify-center"
              style={{ width: SLOT_PITCH_PX }}
            >
              <button
                type="button"
                tabIndex={isOccupied ? -1 : 0}
                aria-label={`${member.name} • ${slotToTimeLabel(slot)} (15 min)`}
                data-testid={`slot-${member.id}-${slot}`}
                data-hour-start={isHourStart ? 'true' : undefined}
                data-occupied={isOccupied ? 'true' : undefined}
                data-under-merge={underMerge ? 'true' : undefined}
                className="slot-capsule-15m focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                onPointerDown={(e) => {
                  if (e.button !== 0 || isOccupied) return;
                  e.preventDefault();
                  try {
                    trackRef.current?.setPointerCapture(e.pointerId);
                  } catch {
                    // Synthetic pointer events fallback
                  }
                  onStartSelection(slot);
                }}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !isOccupied) {
                    e.preventDefault();
                    onStartSelection(slot);
                    onFinishSelection();
                  }
                }}
              />
            </div>
          );
        })}

        {/* DRAFT ELASTIC SELECTION BAR (while dragging or awaiting task choice) */}
        {rowSelection && rowSelBounds && (
          <motion.div
            initial={{ scaleX: 0.88, scaleY: 0.84, opacity: 0.7 }}
            animate={{
              left: blockGeometry(rowSelBounds.startSlot, rowSelBounds.slotCount).left,
              width: blockGeometry(rowSelBounds.startSlot, rowSelBounds.slotCount).width,
              scaleX: 1,
              scaleY: rowSelection.dragging ? 1.03 : 1,
              opacity: 1,
            }}
            transition={ELASTIC_BAR_SPRING}
            data-testid={`draft-merged-bar-${member.id}`}
            style={{
              background: `linear-gradient(135deg, ${member.accentColor}EE, ${member.accentColor}CC)`,
              boxShadow: `0 10px 24px -6px ${member.accentColor}75`,
            }}
            className="absolute top-[8px] z-20 flex h-[60px] items-center justify-between gap-1.5 overflow-hidden rounded-2xl border border-white/55 px-3 text-white"
          >
            <button
              type="button"
              onClick={onClickDraftBar}
              className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 text-left focus:outline-none"
            >
              <span className="shrink-0 rounded-lg bg-black/20 px-2 py-0.5 font-mono text-xs font-extrabold tabular-nums">
                {formatSlotDuration(rowSelBounds.slotCount)}
              </span>
              {rowSelBounds.slotCount >= 2 && (
                <span className="truncate text-xs font-bold">
                  {rowSelection.dragging
                    ? formatSlotRange(rowSelBounds.startSlot, rowSelBounds.slotCount)
                    : 'Escolher função...'}
                </span>
              )}
            </button>

            {!rowSelection.dragging && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClearSelection();
                }}
                aria-label="Cancelar seleção"
                className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/20 text-white hover:bg-black/35"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </motion.div>
        )}

        {/* SAVED SCHEDULE BLOCKS WITH ELASTIC SPRING + LEFT/RIGHT RESIZE HANDLES + CLICKABLE RECIPES */}
        {rowBlocks.map((block) => {
          const isResizingThis = resizeDrag?.blockId === block.id;
          const effectiveStart = isResizingThis ? resizeDrag.previewStartSlot : block.startSlot;
          const effectiveCount = isResizingThis ? resizeDrag.previewSlotCount : block.slotCount;
          const geom = blockGeometry(effectiveStart, effectiveCount);

          const task = tasksMap.get(block.taskId);
          const barColor = task?.color ?? member.accentColor;
          const linkedRecipes = block.recipeIds
            .map((rid) => recipesMap.get(rid))
            .filter((r): r is Receita => Boolean(r));

          return (
            <motion.div
              key={block.id}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{
                left: geom.left,
                width: geom.width,
                scale: isResizingThis ? 1.02 : 1,
                opacity: 1,
              }}
              transition={ELASTIC_BAR_SPRING}
              onMouseEnter={() => onHoverBlock(block)}
              onMouseLeave={() => onHoverBlock(null)}
              onClick={() => {
                if (suppressClickRef.current) return;
                onClickSavedBlock(block);
              }}
              data-testid={`saved-block-${block.id}`}
              style={{
                background: `linear-gradient(135deg, ${barColor}F2, ${barColor}D6)`,
                boxShadow: isResizingThis
                  ? `0 14px 30px -6px ${barColor}88, 0 0 0 2px #ffffff`
                  : `0 8px 20px -6px ${barColor}66, inset 0 1px 0 rgba(255,255,255,0.45)`,
              }}
              className="group/bar absolute top-[8px] z-10 flex h-[60px] cursor-pointer items-center overflow-hidden rounded-2xl border border-white/40 text-white"
            >
              {/* LEFT RESIZE HANDLE (15-min increments) */}
              <div
                role="separator"
                aria-label="Esticar ou reduzir início da tarefa"
                data-testid={`resize-left-${block.id}`}
                onPointerDown={(e) => handleResizePointerDown(e, block, 'start')}
                onClick={(e) => e.stopPropagation()}
                className="flex h-full w-3 shrink-0 cursor-ew-resize items-center justify-center bg-black/0 transition-colors hover:bg-black/20"
              >
                <span className="h-5 w-1 rounded-full bg-white/45 opacity-60 transition-opacity group-hover/bar:opacity-100" />
              </div>

              {/* BAR CONTENT: Task Name + Clickable Recipe Badge(s) + Notes */}
              <div className="flex min-w-0 flex-1 flex-col justify-center px-1.5 py-1">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="shrink-0 text-base leading-none">{task?.icon ?? '📌'}</span>
                  {effectiveCount >= 2 && (
                    <span className="truncate text-xs font-extrabold tracking-tight drop-shadow-2xs">
                      {task?.name ?? 'Tarefa'}
                    </span>
                  )}

                  {/* Clickable Recipe Pill(s) directly inside the timeline bar! */}
                  {linkedRecipes.map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      data-testid={`bar-recipe-link-${block.id}-${rec.id}`}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenRecipePrep(rec.id);
                      }}
                      title={`Abrir Área de Preparo: ${rec.nome}`}
                      className="inline-flex max-w-[210px] shrink-0 cursor-pointer items-center gap-1 truncate rounded-full border border-white/65 bg-white/95 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-900 shadow-xs transition-transform hover:scale-105 hover:bg-white"
                    >
                      <span>📖</span>
                      <span className="truncate">{rec.nome}</span>
                    </button>
                  ))}
                </div>

                {effectiveCount >= 2 && (
                  <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[10px] font-semibold text-white/90">
                    <span className="shrink-0 font-mono tabular-nums">
                      {formatSlotRange(effectiveStart, effectiveCount)} ({formatSlotDuration(effectiveCount)})
                    </span>
                    {block.notes && (
                      <>
                        <span>•</span>
                        <span className="truncate">{block.notes}</span>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* RIGHT RESIZE HANDLE (15-min increments) */}
              <div
                role="separator"
                aria-label="Esticar ou reduzir fim da tarefa"
                data-testid={`resize-right-${block.id}`}
                onPointerDown={(e) => handleResizePointerDown(e, block, 'end')}
                onClick={(e) => e.stopPropagation()}
                className="flex h-full w-3.5 shrink-0 cursor-ew-resize items-center justify-center bg-black/0 transition-colors hover:bg-black/20"
              >
                <GripVertical className="h-3.5 w-3.5 text-white/75 opacity-60 transition-opacity group-hover/bar:opacity-100" />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
