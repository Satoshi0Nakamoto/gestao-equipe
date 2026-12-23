import * as React from 'react';
import { DayScheduleView, type AssignmentModalTarget } from './components/DayScheduleView';
import { MonthCalendarView, toMonthKey } from './components/MonthCalendarView';
import { RecipePrepView } from './components/RecipePrepView';
import { TaskAssignmentModal } from './components/TaskAssignmentModal';
import { TaskCatalogModal } from './components/TaskCatalogModal';
import { TopBrandBar } from './components/TopBrandBar';
import { formatSlotDuration, formatSlotRange, toIsoDate } from './lib/timelineEngine';
import { useGestaoStore } from './storage/repository';

interface RecipePrepNavigationState {
  recipeId: string;
  returnDate: string;
  returnScrollLeft: number | null;
  memberName?: string;
  timeRange?: string;
}

export const App: React.FC = () => {
  const store = useGestaoStore();
  const todayIso = React.useMemo(() => toIsoDate(new Date()), []);

  const [activeView, setActiveView] = React.useState<'month' | 'day' | 'recipe'>('month');
  const [activeDate, setActiveDate] = React.useState<string>(todayIso);
  const [activeMonthKey, setActiveMonthKey] = React.useState<string>(() =>
    toMonthKey(new Date()),
  );
  const [restoredScrollLeft, setRestoredScrollLeft] = React.useState<number | null>(null);

  const [assignmentTarget, setAssignmentTarget] = React.useState<AssignmentModalTarget | null>(
    null,
  );
  const [taskCatalogOpen, setTaskCatalogOpen] = React.useState(false);
  const [prepNav, setPrepNav] = React.useState<RecipePrepNavigationState | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = React.useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  React.useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3400);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const handleOpenDay = (isoDate: string, scrollLeft: number | null = null) => {
    setActiveDate(isoDate);
    setActiveMonthKey(isoDate.slice(0, 7));
    setRestoredScrollLeft(scrollLeft);
    setActiveView('day');
  };

  const handleOpenRecipePrep = (
    recipeId: string,
    ctx: {
      date: string;
      scrollLeft: number | null;
      memberName?: string;
      timeRange?: string;
    },
  ) => {
    setAssignmentTarget(null);
    setPrepNav({
      recipeId,
      returnDate: ctx.date,
      returnScrollLeft: ctx.scrollLeft,
      memberName: ctx.memberName,
      timeRange: ctx.timeRange,
    });
    setActiveView('recipe');
  };

  const targetRowBlocks = React.useMemo(() => {
    if (!assignmentTarget) return [];
    return store.blocks.filter(
      (b) => b.date === assignmentTarget.date && b.memberId === assignmentTarget.member.id,
    );
  }, [assignmentTarget, store.blocks]);

  const activePrepRecipe = React.useMemo(() => {
    if (!prepNav) return null;
    return store.recipes.find((r) => r.id === prepNav.recipeId) ?? null;
  }, [prepNav, store.recipes]);

  return (
    <div className="min-h-screen">
      <TopBrandBar
        brand={store.brand}
        activeView={activeView}
        activeDate={activeDate}
        recipesCount={store.recipes.length}
        recipesSyncSource={store.recipesSyncSource}
        onUpdateBrand={store.updateBrand}
        onNavigateMonth={() => setActiveView('month')}
        onNavigateDay={() => handleOpenDay(activeDate, restoredScrollLeft)}
        onOpenTaskCatalog={() => setTaskCatalogOpen(true)}
        onToast={showToast}
      />

      {/* Floating Toast Feedback */}
      {toastMsg && (
        <div
          role="status"
          className="fixed right-4 bottom-5 z-50 max-w-md rounded-2xl bg-slate-900/95 px-4 py-3 text-xs font-extrabold text-white shadow-2xl backdrop-blur-md"
        >
          {toastMsg}
        </div>
      )}

      {activeView === 'month' && (
        <MonthCalendarView
          monthKey={activeMonthKey}
          members={store.members}
          tasks={store.tasks}
          blocks={store.blocks}
          dailyRoles={store.dailyRoles}
          recipes={store.recipes}
          onMonthChange={setActiveMonthKey}
          onSelectDay={(iso) => handleOpenDay(iso, null)}
          onOpenRecipePrep={(recipeId, originDate) =>
            handleOpenRecipePrep(recipeId, { date: originDate, scrollLeft: null })
          }
        />
      )}

      {activeView === 'day' && (
        <DayScheduleView
          date={activeDate}
          initialScrollLeft={restoredScrollLeft}
          members={store.members}
          roles={store.roles}
          dailyRoles={store.dailyRoles}
          tasks={store.tasks}
          blocks={store.blocks}
          recipes={store.recipes}
          onNavigateDate={(nextIso) => handleOpenDay(nextIso, restoredScrollLeft)}
          onBackToMonth={() => setActiveView('month')}
          onOpenTaskCatalog={() => setTaskCatalogOpen(true)}
          onAddMember={store.addMember}
          onUpdateMember={store.updateMember}
          onRemoveMember={store.removeMember}
          onSetMemberRoleForDate={store.setMemberRoleForDate}
          onCreateRole={store.addRole}
          onResizeBlock={store.resizeBlock}
          onOpenAssignmentModal={setAssignmentTarget}
          onOpenRecipePrep={(recipeId, ctx) =>
            handleOpenRecipePrep(recipeId, {
              date: ctx.date,
              scrollLeft: ctx.scrollLeft,
              memberName: ctx.memberName,
              timeRange: ctx.timeRange,
            })
          }
          activeModalOpen={Boolean(assignmentTarget)}
          onToast={showToast}
        />
      )}

      {activeView === 'recipe' && activePrepRecipe && prepNav && (
        <RecipePrepView
          recipe={activePrepRecipe}
          returnDate={prepNav.returnDate}
          scheduledMemberName={prepNav.memberName}
          scheduledTimeRange={prepNav.timeRange}
          onBackToDaySchedule={() =>
            handleOpenDay(prepNav.returnDate, prepNav.returnScrollLeft)
          }
        />
      )}

      <TaskAssignmentModal
        target={assignmentTarget}
        tasks={store.tasks}
        recipes={store.recipes}
        rowBlocks={targetRowBlocks}
        onClose={() => setAssignmentTarget(null)}
        onSaveBlock={(payload) => {
          store.saveBlock(payload);
          const taskName = store.tasks.find((t) => t.id === payload.taskId)?.name ?? 'Tarefa';
          showToast(
            `✅ ${taskName} escalada (${formatSlotRange(payload.startSlot, payload.slotCount)} • ${formatSlotDuration(payload.slotCount)})!`,
          );
        }}
        onDeleteBlock={(blockId) => {
          store.deleteBlock(blockId);
          showToast('🗑️ Bloco removido da escala.');
        }}
        onCreateTask={store.addTask}
        onOpenFullTaskCatalog={() => setTaskCatalogOpen(true)}
        onOpenRecipePrepDirect={(recipeId) => {
          if (!assignmentTarget) return;
          handleOpenRecipePrep(recipeId, {
            date: assignmentTarget.date,
            scrollLeft: restoredScrollLeft,
            memberName: assignmentTarget.member.name,
            timeRange: formatSlotRange(assignmentTarget.startSlot, assignmentTarget.slotCount),
          });
        }}
      />

      <TaskCatalogModal
        open={taskCatalogOpen}
        tasks={store.tasks}
        onClose={() => setTaskCatalogOpen(false)}
        onCreateTask={store.addTask}
        onUpdateTask={store.updateTask}
        onRemoveTask={store.removeTask}
        onToast={showToast}
      />
    </div>
  );
};
