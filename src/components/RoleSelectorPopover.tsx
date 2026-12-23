import * as React from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Plus, X } from 'lucide-react';
import { COLOR_PALETTE, ROLE_ICON_OPTIONS } from '../storage/repository';
import type { RoleDefinition } from '../types';

interface RoleSelectorPopoverProps {
  memberId: string;
  memberName: string;
  dateLabel: string;
  assignedRoleId: string | null;
  roles: RoleDefinition[];
  onSelectRole: (roleId: string | null) => void;
  onCreateRole: (input: { name: string; icon: string; color: string }) => RoleDefinition;
}

export const RoleSelectorPopover: React.FC<RoleSelectorPopoverProps> = ({
  memberId,
  memberName,
  dateLabel,
  assignedRoleId,
  roles,
  onSelectRole,
  onCreateRole,
}) => {
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const popoverRef = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  const [creatingNew, setCreatingNew] = React.useState(false);
  const [newRoleName, setNewRoleName] = React.useState('');
  const [newRoleIcon, setNewRoleIcon] = React.useState(ROLE_ICON_OPTIONS[0] ?? '📋');
  const [newRoleColor, setNewRoleColor] = React.useState(COLOR_PALETTE[6]?.hex ?? '#6366F1');
  const [coords, setCoords] = React.useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const currentRole = React.useMemo(
    () => roles.find((r) => r.id === assignedRoleId) ?? null,
    [roles, assignedRoleId],
  );

  const updatePosition = React.useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const estHeight = creatingNew ? 340 : 280;
    const fitsBelow = rect.bottom + estHeight < window.innerHeight - 12;
    const top = fitsBelow ? rect.bottom + 6 : Math.max(12, rect.top - estHeight - 6);
    const left = Math.min(rect.left, Math.max(12, window.innerWidth - 276));
    setCoords({ top, left });
  }, [creatingNew]);

  React.useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleOutside = (ev: MouseEvent) => {
      const target = ev.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setOpen(false);
        setCreatingNew(false);
      }
    };

    const handleScrollOrResize = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [open, updatePosition]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    const created = onCreateRole({
      name: newRoleName.trim(),
      icon: newRoleIcon,
      color: newRoleColor,
    });
    onSelectRole(created.id);
    setNewRoleName('');
    setCreatingNew(false);
    setOpen(false);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        data-testid={`role-selector-${memberId}`}
        title={`Definir cargo de ${memberName} em ${dateLabel}`}
        className="inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-all hover:scale-[1.02]"
        style={
          currentRole
            ? {
                backgroundColor: `${currentRole.color}16`,
                borderColor: `${currentRole.color}45`,
                color: '#0f172a',
              }
            : {
                backgroundColor: 'rgba(241, 245, 249, 0.9)',
                borderColor: 'rgba(203, 213, 225, 0.9)',
                color: '#64748b',
              }
        }
      >
        <span>{currentRole ? currentRole.icon : '🏷️'}</span>
        <span className="truncate">{currentRole ? currentRole.name : 'Definir cargo hoje'}</span>
        <ChevronDown className="h-3 w-3 shrink-0 opacity-70" />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ top: coords.top, left: coords.left }}
            data-testid={`role-popover-${memberId}`}
            className="liquid-glass-strong fixed z-50 w-66 rounded-3xl p-3 shadow-2xl"
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700">
                  Cargo de Hoje
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {memberName} • {dateLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setCreatingNew(false);
                }}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {!creatingNew ? (
              <div className="space-y-1">
                {roles.map((role) => {
                  const active = role.id === assignedRoleId;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => {
                        onSelectRole(role.id);
                        setOpen(false);
                      }}
                      data-testid={`role-option-${role.id}`}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-2xl px-3 py-2 text-left text-xs font-bold transition-colors ${
                        active
                          ? 'bg-indigo-50 text-indigo-950 ring-1 ring-indigo-300'
                          : 'text-slate-700 hover:bg-slate-100/80'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xl text-sm"
                          style={{ backgroundColor: `${role.color}20` }}
                        >
                          {role.icon}
                        </span>
                        <span className="truncate">{role.name}</span>
                      </span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" />}
                    </button>
                  );
                })}

                {assignedRoleId && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectRole(null);
                      setOpen(false);
                    }}
                    className="w-full cursor-pointer rounded-2xl px-3 py-1.5 text-left text-[11px] font-semibold text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    Limpar cargo apenas neste dia
                  </button>
                )}

                <div className="border-t border-slate-200/70 pt-1.5">
                  <button
                    type="button"
                    onClick={() => setCreatingNew(true)}
                    data-testid="btn-new-role-option"
                    className="flex w-full cursor-pointer items-center gap-1.5 rounded-2xl bg-indigo-50/70 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100/80"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    + Novo Cargo
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateSubmit} className="space-y-2.5 pt-1">
                <input
                  type="text"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="Ex.: Governanta, Motorista..."
                  autoFocus
                  maxLength={36}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 outline-none focus:border-indigo-500"
                />

                <div className="flex flex-wrap gap-1">
                  {ROLE_ICON_OPTIONS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setNewRoleIcon(ic)}
                      className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-sm ${
                        newRoleIcon === ic ? 'bg-indigo-100 ring-2 ring-indigo-500' : 'bg-slate-100'
                      }`}
                    >
                      {ic}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {COLOR_PALETTE.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setNewRoleColor(c.hex)}
                      className={`h-5 w-5 cursor-pointer rounded-full transition-transform ${
                        newRoleColor === c.hex ? 'scale-115 ring-2 ring-slate-900 ring-offset-1' : ''
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setCreatingNew(false)}
                    className="cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    Criar e Aplicar
                  </button>
                </div>
              </form>
            )}
          </div>,
          document.body,
        )}
    </>
  );
};
