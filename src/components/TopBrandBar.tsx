import * as React from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  Clock,
  ImagePlus,
  LayoutGrid,
  Pencil,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { compressImageFileToDataUrl } from '../lib/imageCompressor';
import type { BrandConfig } from '../types';

interface TopBrandBarProps {
  brand: BrandConfig;
  activeView: 'month' | 'day' | 'recipe';
  activeDate: string;
  recipesCount: number;
  recipesSyncSource: 'supabase' | 'cache+seed';
  onUpdateBrand: (patch: Partial<BrandConfig>) => void;
  onNavigateMonth: () => void;
  onNavigateDay: () => void;
  onOpenTaskCatalog: () => void;
  onToast: (message: string) => void;
}

export const TopBrandBar: React.FC<TopBrandBarProps> = ({
  brand,
  activeView,
  recipesCount,
  recipesSyncSource,
  onUpdateBrand,
  onNavigateMonth,
  onNavigateDay,
  onOpenTaskCatalog,
  onToast,
}) => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [editingTitle, setEditingTitle] = React.useState(false);
  const [draftTitle, setDraftTitle] = React.useState(brand.organizationName);

  React.useEffect(() => {
    setDraftTitle(brand.organizationName);
  }, [brand.organizationName]);

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const compressedDataUrl = await compressImageFileToDataUrl(file, {
        maxDimension: 320,
        quality: 0.84,
      });
      onUpdateBrand({ logoDataUrl: compressedDataUrl });
      onToast('✨ Logo comprimida em WebP/JPEG leve e salva automaticamente!');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Não foi possível carregar esta imagem.');
    }
  };

  const commitTitle = () => {
    const clean = draftTitle.trim() || 'Gestão & Escala da Casa';
    onUpdateBrand({ organizationName: clean });
    setEditingTitle(false);
  };

  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
      <div className="liquid-glass-strong mx-auto flex max-w-[1620px] flex-wrap items-center justify-between gap-3 rounded-3xl px-4 py-2.5 sm:px-5">
        {/* Left: 1-Click Customizable Logo + Editable Name */}
        <div className="flex min-w-0 items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="hidden"
            onChange={handleLogoFileChange}
            data-testid="brand-logo-file-input"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Clique na imagem para escolher outra logo do computador"
            data-testid="brand-logo-trigger"
            className="group relative flex shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-white/80 bg-white/80 p-1 shadow-sm transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
            {brand.logoDataUrl ? (
              <img
                src={brand.logoDataUrl}
                alt={brand.organizationName}
                draggable={false}
                data-testid="brand-logo-img"
                className="h-10 w-auto max-w-[128px] rounded-xl object-contain"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-orange-500 text-white shadow-inner">
                <Sparkles className="h-5 w-5" />
              </div>
            )}
            <span className="pointer-events-none absolute -right-1.5 -bottom-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 bg-white text-indigo-600 shadow-sm transition-transform group-hover:scale-110">
              <ImagePlus className="h-3 w-3" />
            </span>
          </button>

          <div className="min-w-0">
            {editingTitle ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitTitle();
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  onBlur={commitTitle}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setDraftTitle(brand.organizationName);
                      setEditingTitle(false);
                    }
                  }}
                  autoFocus
                  maxLength={48}
                  className="w-48 rounded-xl border border-indigo-300 bg-white px-2.5 py-1 text-sm font-bold text-slate-900 outline-none ring-2 ring-indigo-500/20 sm:w-64"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 p-1 text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setDraftTitle(brand.organizationName);
                    setEditingTitle(false);
                  }}
                  className="rounded-lg bg-slate-100 p-1 text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </form>
            ) : (
              <div className="group flex items-center gap-1.5">
                <h1
                  onDoubleClick={() => setEditingTitle(true)}
                  className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg"
                >
                  {brand.organizationName}
                </h1>
                <button
                  type="button"
                  onClick={() => setEditingTitle(true)}
                  title="Editar nome"
                  className="rounded-lg p-1 text-slate-400 opacity-0 transition-opacity hover:bg-slate-100 hover:text-slate-700 group-hover:opacity-100 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <p className="hidden truncate text-[11px] font-medium text-slate-500 sm:block">
              Clique na logo para personalizar • Escala diária & receitas conectadas
            </p>
          </div>
        </div>

        {/* Right: Primary View Switcher & Quick Catalog Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-2xl border border-slate-200/80 bg-slate-100/75 p-1">
            <button
              type="button"
              onClick={onNavigateMonth}
              data-testid="nav-month-btn"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeView === 'month'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar className="h-3.5 w-3.5 text-indigo-600" />
              Calendário Mensal
            </button>

            <button
              type="button"
              onClick={onNavigateDay}
              data-testid="nav-day-btn"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeView === 'day'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-orange-500" />
              Escala do Dia
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenTaskCatalog}
            data-testid="btn-open-task-catalog"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white/90 px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition-all hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-900"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-600" />
            Funções & Tempos
          </button>

          <div
            title={
              recipesSyncSource === 'supabase'
                ? 'Sincronizado com banco Supabase VIDA'
                : 'Receitas salvas carregadas em cache local'
            }
            className="hidden items-center gap-1.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/80 px-3 py-1.5 text-[11px] font-bold text-emerald-800 md:inline-flex"
          >
            <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
            {recipesCount} receitas salvas
            <LayoutGrid className="h-3 w-3 opacity-60" />
          </div>
        </div>
      </div>
    </header>
  );
};
