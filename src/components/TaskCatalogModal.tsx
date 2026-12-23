import * as React from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { formatSlotDuration } from '../lib/timelineEngine';
import { COLOR_PALETTE, TASK_ICON_OPTIONS } from '../storage/repository';
import type { TaskFunction } from '../types';

const DURATION_PRESET_SLOTS = [1, 2, 3, 4, 5, 6, 8, 10, 12]; // 15m .. 3h

interface TaskCatalogModalProps {
  open: boolean;
  tasks: TaskFunction[];
  onClose: () => void;
  onCreateTask: (input: {
    name: string;
    icon: string;
    color: string;
    suggestedSlots: number;
    description?: string;
  }) => TaskFunction;
  onUpdateTask: (taskId: string, patch: Partial<Omit<TaskFunction, 'id'>>) => void;
  onRemoveTask: (taskId: string) => void;
  onToast: (msg: string) => void;
}

export const TaskCatalogModal: React.FC<TaskCatalogModalProps> = ({
  open,
  tasks,
  onClose,
  onCreateTask,
  onUpdateTask,
  onRemoveTask,
  onToast,
}) => {
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [name, setName] = React.useState('');
  const [suggestedSlots, setSuggestedSlots] = React.useState(3);
  const [icon, setIcon] = React.useState(TASK_ICON_OPTIONS[4] ?? '🧺');
  const [color, setColor] = React.useState(COLOR_PALETTE[2]?.hex ?? '#10B981');
  const [description, setDescription] = React.useState('');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSuggestedSlots(3);
    setIcon(TASK_ICON_OPTIONS[4] ?? '🧺');
    setColor(COLOR_PALETTE[2]?.hex ?? '#10B981');
    setDescription('');
  };

  if (!open) return null;

  const startEdit = (task: TaskFunction) => {
    setEditingId(task.id);
    setName(task.name);
    setSuggestedSlots(task.suggestedSlots);
    setIcon(task.icon);
    setColor(task.color);
    setDescription(task.description ?? '');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingId) {
      onUpdateTask(editingId, {
        name: name.trim(),
        icon,
        color,
        suggestedSlots,
        description: description.trim() || undefined,
      });
      onToast(`✅ Função "${name.trim()}" atualizada!`);
    } else {
      onCreateTask({
        name: name.trim(),
        icon,
        color,
        suggestedSlots,
        description: description.trim() || undefined,
      });
      onToast(`✨ Nova função "${name.trim()}" cadastrada!`);
    }
    resetForm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      onClick={onClose}
      data-testid="task-catalog-modal"
    >
      <div
        className="liquid-glass-strong max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 pb-3.5">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              Catálogo de Funções & Tempos Padrão
            </h3>
            <p className="text-xs text-slate-500">
              Cadastre novas funções ou edite o tempo sugerido (múltiplos de 15 min), cor e ícone.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-2xl bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form to Create or Edit Task Function */}
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-3.5 rounded-2xl border border-indigo-100 bg-indigo-50/45 p-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-800">
              {editingId ? '✏️ Editando Função' : '➕ Criar Nova Função'}
            </span>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="cursor-pointer text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Cancelar edição
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                Nome da Função *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Passar roupa, Limpar vidros..."
                required
                maxLength={40}
                data-testid="catalog-task-name-input"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                Descrição curta (opcional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex.: Lavanderia e closet"
                maxLength={64}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Default Estimated Time in 15m Multiples */}
          <div>
            <label className="mb-1.5 block text-[11px] font-bold text-slate-600">
              Tempo Estimado Padrão ({formatSlotDuration(suggestedSlots)} = {suggestedSlots}{' '}
              {suggestedSlots === 1 ? 'bloco' : 'blocos'} de 15m)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DURATION_PRESET_SLOTS.map((slots) => (
                <button
                  key={slots}
                  type="button"
                  onClick={() => setSuggestedSlots(slots)}
                  data-testid={`catalog-duration-${slots}`}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 font-mono text-xs font-bold transition-all ${
                    suggestedSlots === slots
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                  }`}
                >
                  {formatSlotDuration(slots)}
                </button>
              ))}
            </div>
          </div>

          {/* Icon & Color Pickers */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-slate-600">Ícone</label>
              <div className="flex flex-wrap gap-1.5">
                {TASK_ICON_OPTIONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setIcon(ic)}
                    className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-base transition-transform ${
                      icon === ic
                        ? 'scale-110 bg-white ring-2 ring-indigo-600 shadow-xs'
                        : 'bg-white/75 hover:bg-white'
                    }`}
                  >
                    {ic}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-slate-600">Cor da Barra</label>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.label}
                    onClick={() => setColor(c.hex)}
                    className={`h-7 w-7 cursor-pointer rounded-full transition-transform ${
                      color === c.hex ? 'scale-115 ring-2 ring-slate-900 ring-offset-2' : ''
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              data-testid="catalog-save-task-btn"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-slate-800"
            >
              {editingId ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {editingId ? 'Salvar Alterações' : '+ Salvar Nova Função'}
            </button>
          </div>
        </form>

        {/* Registered Tasks List */}
        <div className="mt-5 space-y-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Funções Cadastradas ({tasks.length})
          </h4>
          <div className="grid gap-2 sm:grid-cols-2">
            {tasks.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white/85 p-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg"
                    style={{ backgroundColor: `${t.color}22` }}
                  >
                    {t.icon}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-slate-900">{t.name}</p>
                    <p className="text-[11px] font-semibold text-slate-500">
                      Padrão: {formatSlotDuration(t.suggestedSlots)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(t)}
                    title="Editar função"
                    className="cursor-pointer rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-700"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {tasks.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveTask(t.id)}
                      title="Remover função"
                      className="cursor-pointer rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
