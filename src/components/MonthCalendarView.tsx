import * as React from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Users,
} from 'lucide-react';
import { formatSlotDuration, toIsoDate } from '../lib/timelineEngine';
import type { Receita, ScheduleBlock, TaskFunction, TeamMember } from '../types';

const WEEKDAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

function parseMonthKey(monthKey: string): Date {
  if (/^\d{4}-\d{2}$/.test(monthKey)) {
    const [y, m] = monthKey.split('-').map(Number);
    return new Date(y, m - 1, 1, 12, 0, 0);
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1, 12, 0, 0);
}

export function toMonthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

interface MonthCalendarViewProps {
  monthKey: string;
  members: TeamMember[];
  tasks: TaskFunction[];
  blocks: ScheduleBlock[];
  dailyRoles: Record<string, Record<string, string>>;
  recipes: Receita[];
  onMonthChange: (nextMonthKey: string) => void;
  onSelectDay: (isoDate: string) => void;
  onOpenRecipePrep: (recipeId: string, originDate: string) => void;
}

export const MonthCalendarView: React.FC<MonthCalendarViewProps> = ({
  monthKey,
  members,
  tasks,
  blocks,
  dailyRoles,
  recipes,
  onMonthChange,
  onSelectDay,
  onOpenRecipePrep,
}) => {
  const activeMonthDate = React.useMemo(() => parseMonthKey(monthKey), [monthKey]);
  const activeMonthStr = toMonthKey(activeMonthDate);
  const todayIso = toIsoDate(new Date());

  const activeMembers = React.useMemo(() => members.filter((m) => m.active), [members]);
  const taskMap = React.useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);
  const recipeMap = React.useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);
  const memberMap = React.useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const calendarDays = React.useMemo(() => {
    const first = new Date(activeMonthDate.getFullYear(), activeMonthDate.getMonth(), 1, 12, 0, 0);
    const offset = (first.getDay() + 6) % 7; // Monday = 0
    const start = new Date(first);
    start.setDate(first.getDate() - offset);

    const all42 = Array.from({ length: 42 }, (_, idx) => {
      const d = new Date(start);
      d.setDate(start.getDate() + idx);
      return d;
    });

    const dropLastRow = all42
      .slice(35)
      .every((d) => d.getMonth() !== activeMonthDate.getMonth());
    return dropLastRow ? all42.slice(0, 35) : all42;
  }, [activeMonthDate]);

  const blocksByDate = React.useMemo(() => {
    const map = new Map<string, ScheduleBlock[]>();
    for (const b of blocks) {
      const list = map.get(b.date);
      if (list) list.push(b);
      else map.set(b.date, [b]);
    }
    return map;
  }, [blocks]);

  const monthBlocks = React.useMemo(
    () => blocks.filter((b) => b.date.startsWith(activeMonthStr)),
    [blocks, activeMonthStr],
  );
  const monthTotalSlots = React.useMemo(
    () => monthBlocks.reduce((acc, b) => acc + b.slotCount, 0),
    [monthBlocks],
  );
  const monthTotalRecipes = React.useMemo(
    () => monthBlocks.reduce((acc, b) => acc + b.recipeIds.length, 0),
    [monthBlocks],
  );

  const monthTitle = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(activeMonthDate);

  const shiftMonth = (delta: number) => {
    const d = new Date(
      activeMonthDate.getFullYear(),
      activeMonthDate.getMonth() + delta,
      1,
      12,
      0,
      0,
    );
    onMonthChange(toMonthKey(d));
  };

  return (
    <main
      className="mx-auto max-w-[1620px] space-y-5 px-3 py-5 sm:px-6"
      data-testid="month-calendar-view"
    >
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
            Visão Mensal • Escala Operacional
          </span>
          <h2 className="mt-1.5 text-2xl font-extrabold capitalize tracking-tight text-slate-900 sm:text-3xl">
            {monthTitle}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            Clique em qualquer dia para abrir a escala horizontal da equipe, definir cargos do dia e vincular receitas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center rounded-2xl border border-white/90 bg-white/80 p-1 shadow-xs">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Mês anterior"
              className="cursor-pointer rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onMonthChange(toMonthKey(new Date()))}
              className="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              Mês Atual
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Próximo mês"
              className="cursor-pointer rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSelectDay(todayIso)}
            data-testid="btn-open-today-schedule"
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-md transition-transform hover:scale-[1.02] hover:bg-slate-800 active:scale-[0.99]"
          >
            <CalendarIcon className="h-4 w-4 text-orange-400" />
            Abrir Escala de Hoje
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-3.5 sm:grid-cols-3">
        <div className="liquid-glass flex items-center justify-between rounded-3xl px-5 py-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">Equipe Cadastrada</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {activeMembers.length}{' '}
              <span className="text-sm font-semibold text-slate-500">pessoas</span>
            </p>
          </div>
          <div className="flex -space-x-2.5">
            {activeMembers.slice(0, 5).map((m) => (
              <img
                key={m.id}
                src={m.avatarUrl}
                alt={m.name}
                title={m.name}
                className="h-9 w-9 rounded-full border-2 border-white object-cover shadow-xs"
              />
            ))}
          </div>
        </div>

        <div className="liquid-glass flex items-center justify-between rounded-3xl px-5 py-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">Tarefas Escaladas no Mês</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {monthBlocks.length}{' '}
              <span className="text-sm font-semibold text-slate-500">
                ({monthTotalSlots > 0 ? formatSlotDuration(monthTotalSlots) : '0min'})
              </span>
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/12 text-indigo-600">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        <div className="liquid-glass flex items-center justify-between rounded-3xl px-5 py-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">Receitas Planejadas</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {monthTotalRecipes}{' '}
              <span className="text-sm font-semibold text-slate-500">preparo(s)</span>
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/12 text-orange-600">
            <BookOpen className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Month Calendar Grid */}
      <section aria-label="Calendário Mensal" className="space-y-2">
        <div className="grid grid-cols-7 gap-2 px-1 sm:gap-3">
          {WEEKDAY_LABELS.map((wd) => (
            <div
              key={wd}
              className="text-center text-[11px] font-bold uppercase tracking-wider text-slate-500"
            >
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-3" data-testid="month-days-grid">
          {calendarDays.map((dayDate) => {
            const iso = toIsoDate(dayDate);
            const isCurrentMonth = dayDate.getMonth() === activeMonthDate.getMonth();
            const isToday = iso === todayIso;
            const dayBlocks = blocksByDate.get(iso) ?? [];
            const dayRoleMap = dailyRoles[iso] || {};

            const participantIds = Array.from(
              new Set([
                ...dayBlocks.map((b) => b.memberId),
                ...Object.keys(dayRoleMap).filter((mid) => memberMap.has(mid)),
              ]),
            );

            const daySlots = dayBlocks.reduce((acc, b) => acc + b.slotCount, 0);
            const dayRecipeIds = Array.from(
              new Set(dayBlocks.flatMap((b) => b.recipeIds)),
            );

            return (
              <div
                key={iso}
                role="button"
                tabIndex={0}
                onClick={() => onSelectDay(iso)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectDay(iso);
                  }
                }}
                data-testid={`calendar-day-${iso}`}
                className={`group relative flex min-h-[124px] cursor-pointer flex-col justify-between rounded-3xl p-3 text-left transition-all duration-200 ${
                  isToday
                    ? 'liquid-glass-strong ring-2 ring-indigo-500/75'
                    : 'liquid-glass hover:-translate-y-0.5 hover:border-indigo-300/80 hover:shadow-lg'
                } ${!isCurrentMonth ? 'opacity-45 hover:opacity-85' : ''}`}
              >
                {/* Top Day Number + Total Time */}
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold tabular-nums transition-transform group-hover:scale-105 ${
                      isToday
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-white/80 text-slate-800'
                    }`}
                  >
                    {dayDate.getDate()}
                  </span>

                  {daySlots > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/6 px-2 py-0.5 text-[10px] font-bold tabular-nums text-slate-700">
                      <Clock className="h-2.5 w-2.5 text-indigo-600" />
                      {formatSlotDuration(daySlots)}
                    </span>
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100" />
                  )}
                </div>

                {/* Middle/Bottom Subtle Summary: People, Tasks & Clickable Recipes */}
                {participantIds.length > 0 || dayBlocks.length > 0 ? (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <div className="flex items-center gap-1">
                        <div className="flex -space-x-1.5">
                          {participantIds.slice(0, 3).map((mid) => {
                            const mem = memberMap.get(mid);
                            if (!mem) return null;
                            return (
                              <img
                                key={mid}
                                src={mem.avatarUrl}
                                alt={mem.name}
                                className="h-5 w-5 rounded-full border border-white object-cover"
                              />
                            );
                          })}
                        </div>
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-600">
                          <Users className="h-2.5 w-2.5 text-slate-400" />
                          {participantIds.length}
                        </span>
                      </div>

                      {dayBlocks.length > 0 && (
                        <span className="text-[10px] font-bold text-indigo-700">
                          {dayBlocks.length} {dayBlocks.length === 1 ? 'tarefa' : 'tarefas'}
                        </span>
                      )}
                    </div>

                    {/* Clickable Recipe Pills right on the Day Card */}
                    {dayRecipeIds.length > 0 && (
                      <div className="flex flex-col gap-1">
                        {dayRecipeIds.slice(0, 2).map((rid) => {
                          const rec = recipeMap.get(rid);
                          if (!rec) return null;
                          return (
                            <button
                              key={rid}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenRecipePrep(rid, iso);
                              }}
                              title={`Ver preparo: ${rec.nome}`}
                              className="inline-flex max-w-full cursor-pointer items-center gap-1 truncate rounded-xl border border-orange-200/90 bg-orange-50/90 px-2 py-0.5 text-[10px] font-bold text-orange-900 transition-colors hover:bg-orange-100"
                            >
                              <span>📖</span>
                              <span className="truncate">{rec.nome}</span>
                            </button>
                          );
                        })}
                        {dayRecipeIds.length > 2 && (
                          <span className="text-[10px] font-semibold text-orange-700">
                            +{dayRecipeIds.length - 2} receita(s)
                          </span>
                        )}
                      </div>
                    )}

                    {/* Mini color bars of scheduled tasks */}
                    {dayBlocks.length > 0 && (
                      <div className="flex gap-1 pt-0.5">
                        {dayBlocks.slice(0, 4).map((b) => {
                          const t = taskMap.get(b.taskId);
                          return (
                            <span
                              key={b.id}
                              className="h-1.5 flex-1 rounded-full"
                              style={{ backgroundColor: t?.color ?? '#6366F1' }}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <span className="text-[11px] font-medium text-slate-400 opacity-0 transition-opacity group-hover:opacity-100">
                    Escalar equipe →
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
};
