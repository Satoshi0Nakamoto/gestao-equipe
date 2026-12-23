import * as React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChefHat,
  ExternalLink,
  ListChecks,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Sun,
  Timer,
  Volume2,
} from 'lucide-react';
import { VIDA_APP_URL } from '../lib/supabase';
import { extractMinutesFromStep } from '../lib/timelineEngine';
import type { Receita } from '../types';

type NarrationTarget = 'full' | 'ingredients' | `step-${number}` | null;

interface RecipePrepViewProps {
  recipe: Receita;
  returnDate: string;
  scheduledMemberName?: string;
  scheduledTimeRange?: string;
  onBackToDaySchedule: () => void;
}

export const RecipePrepView: React.FC<RecipePrepViewProps> = ({
  recipe,
  returnDate,
  scheduledMemberName,
  scheduledTimeRange,
  onBackToDaySchedule,
}) => {
  const [checkedIngredients, setCheckedIngredients] = React.useState<Record<string, boolean>>({});
  const [completedSteps, setCompletedSteps] = React.useState<Record<number, boolean>>({});
  const [targetPortions, setTargetPortions] = React.useState(
    Math.max(1, recipe.rendimento_porcoes || 2),
  );
  const [wakeLockActive, setWakeLockActive] = React.useState(false);

  // Embedded Step Countdown Timer (mirrors App VIDA's Modo Cozinha)
  const [timerSecondsLeft, setTimerSecondsLeft] = React.useState<number | null>(null);
  const [timerRunning, setTimerRunning] = React.useState(false);
  const [timerLabel, setTimerLabel] = React.useState('');

  // Optional Voice Narration via Web Speech API (pt-BR)
  const [narrationTarget, setNarrationTarget] = React.useState<NarrationTarget>(null);
  const [activeReadingStep, setActiveReadingStep] = React.useState<number | null>(null);
  const [speechRate, setSpeechRate] = React.useState<0.9 | 1 | 1.15>(1);
  const [speechNotice, setSpeechNotice] = React.useState<string | null>(null);
  const narrationSessionRef = React.useRef(0);

  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [recipe.id]);

  const stopNarration = React.useCallback(() => {
    narrationSessionRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech cancel errors
      }
    }
    setNarrationTarget(null);
    setActiveReadingStep(null);
  }, []);

  // Screen Wake Lock for kitchen counter hands-busy mode
  React.useEffect(() => {
    let sentinel: { release: () => Promise<void> } | null = null;
    const requestWake = async () => {
      try {
        if ('wakeLock' in navigator && navigator.wakeLock) {
          sentinel = await navigator.wakeLock.request('screen');
          setWakeLockActive(true);
        }
      } catch {
        setWakeLockActive(false);
      }
    };
    void requestWake();

    return () => {
      stopNarration();
      if (sentinel) {
        sentinel.release().catch(() => {});
      }
    };
  }, [stopNarration]);

  const playTimerChime = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.35);
      gain.gain.setValueAtTime(0.22, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.1);
    } catch {
      // Audio context optional
    }
  };

  React.useEffect(() => {
    if (!timerRunning || timerSecondsLeft === null) return;
    if (timerSecondsLeft <= 0) {
      setTimerRunning(false);
      playTimerChime();
      return;
    }
    const id = window.setInterval(() => {
      setTimerSecondsLeft((s) => (s !== null && s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerSecondsLeft]);

  const steps = React.useMemo(() => {
    const raw = recipe.modo_preparo
      .split(/\n+/)
      .map((s) => s.replace(/^\d+[).\-\s]+/, '').trim())
      .filter(Boolean);
    return raw.length > 0 ? raw : [recipe.modo_preparo];
  }, [recipe.modo_preparo]);

  const portionFactor = targetPortions / Math.max(1, recipe.rendimento_porcoes || 1);

  const formatQuantity = (qty: number): string => {
    const scaled = Math.round(qty * portionFactor * 100) / 100;
    return Number.isInteger(scaled) ? String(scaled) : scaled.toFixed(1).replace('.0', '');
  };

  const speakUtterance = (text: string, sessionId: number): Promise<boolean> => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechNotice('Leitura em voz não suportada neste navegador.');
      return Promise.resolve(false);
    }
    setSpeechNotice(null);
    return new Promise((resolve) => {
      try {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'pt-BR';
        utter.rate = speechRate;
        const voices = window.speechSynthesis.getVoices() || [];
        const ptVoice =
          voices.find((v) => /pt[-_]br/i.test(v.lang)) || voices.find((v) => /^pt/i.test(v.lang));
        if (ptVoice) utter.voice = ptVoice;
        utter.onend = () => resolve(narrationSessionRef.current === sessionId);
        utter.onerror = () => resolve(false);
        window.speechSynthesis.speak(utter);
      } catch {
        resolve(false);
      }
    });
  };

  const handleSpeakIngredients = async () => {
    if (narrationTarget === 'ingredients') {
      stopNarration();
      return;
    }
    stopNarration();
    const sid = narrationSessionRef.current;
    setNarrationTarget('ingredients');
    const listText = recipe.ingredientes
      .map(
        (i) =>
          `${formatQuantity(i.quantidade)} ${i.unidade_medida} de ${i.nome_ingrediente}`,
      )
      .join(', ');
    await speakUtterance(`Ingredientes para ${recipe.nome}: ${listText}.`, sid);
    if (narrationSessionRef.current === sid) setNarrationTarget(null);
  };

  const handleSpeakStep = async (idx: number) => {
    const key: NarrationTarget = `step-${idx}`;
    if (narrationTarget === key) {
      stopNarration();
      return;
    }
    stopNarration();
    const sid = narrationSessionRef.current;
    setNarrationTarget(key);
    setActiveReadingStep(idx);
    await speakUtterance(`Passo ${idx + 1}. ${steps[idx]}`, sid);
    if (narrationSessionRef.current === sid) {
      setNarrationTarget(null);
      setActiveReadingStep(null);
    }
  };

  const handleSpeakFullRecipe = async () => {
    if (narrationTarget === 'full') {
      stopNarration();
      return;
    }
    stopNarration();
    const sid = narrationSessionRef.current;
    setNarrationTarget('full');

    const intro = `${recipe.nome}. Tempo de preparo: ${recipe.tempo_minutos} minutos, rende ${targetPortions} porções.`;
    const okIntro = await speakUtterance(intro, sid);
    if (!okIntro || narrationSessionRef.current !== sid) return;

    for (let i = 0; i < steps.length; i++) {
      if (narrationSessionRef.current !== sid) return;
      setActiveReadingStep(i);
      const ok = await speakUtterance(`Passo ${i + 1}. ${steps[i]}`, sid);
      if (!ok || narrationSessionRef.current !== sid) return;
    }

    if (narrationSessionRef.current === sid) {
      setNarrationTarget(null);
      setActiveReadingStep(null);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const checkedCount = Object.values(checkedIngredients).filter(Boolean).length;
  const completedStepsCount = Object.values(completedSteps).filter(Boolean).length;

  return (
    <main
      className="mx-auto max-w-5xl space-y-5 px-3 py-5 pb-20 sm:px-6"
      data-testid="recipe-prep-view"
    >
      {/* Top Navigation Bar: "← Voltar para Escala do Dia" */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            stopNarration();
            onBackToDaySchedule();
          }}
          data-testid="btn-back-to-day-schedule"
          className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-900 shadow-sm transition-all hover:-translate-x-0.5 hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-900"
        >
          <ArrowLeft className="h-4 w-4 text-indigo-600" />
          ← Voltar para Escala do Dia ({returnDate})
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-extrabold text-emerald-800">
            <Sun className="h-3.5 w-3.5 text-emerald-600" />
            {wakeLockActive
              ? 'Modo Cozinha • Tela Sempre Acesa'
              : 'Área de Preparo • Modo Cozinha VIDA'}
          </span>

          {VIDA_APP_URL && (
            <a
              href={VIDA_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-white hover:text-emerald-700"
            >
              Abrir App VIDA
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Hero Recipe Card */}
      <section className="liquid-glass-strong overflow-hidden rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center">
          {recipe.foto_url ? (
            <img
              src={recipe.foto_url}
              alt={recipe.nome}
              className="h-44 w-full shrink-0 rounded-2xl object-cover shadow-sm md:w-72"
            />
          ) : (
            <div className="flex h-44 w-full shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 text-6xl text-white md:w-72">
              🍲
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {recipe.categoria && (
                <span className="rounded-full bg-orange-500/12 px-3 py-1 text-xs font-extrabold text-orange-800">
                  {recipe.categoria}
                </span>
              )}
              {scheduledMemberName && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/12 px-3 py-1 text-xs font-extrabold text-indigo-900">
                  <ChefHat className="h-3.5 w-3.5 text-indigo-600" />
                  Escalado: {scheduledMemberName}
                  {scheduledTimeRange ? ` • ${scheduledTimeRange}` : ''}
                </span>
              )}
            </div>

            <h1
              data-testid="prep-recipe-title"
              className="text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl"
            >
              {recipe.nome}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-slate-700">
              <span className="rounded-xl bg-slate-100 px-3 py-1.5">
                ⏱️ Preparo: <strong>{recipe.tempo_minutos} min</strong>
              </span>

              {/* Dynamic Portions Adjuster */}
              <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1">
                <span className="text-xs font-bold text-slate-600">🍽️ Porções:</span>
                <button
                  type="button"
                  onClick={() => setTargetPortions((p) => Math.max(1, p - 1))}
                  className="cursor-pointer rounded-lg bg-slate-100 p-1 text-slate-700 hover:bg-slate-200"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="min-w-[20px] text-center font-mono text-sm font-extrabold text-slate-900">
                  {targetPortions}
                </span>
                <button
                  type="button"
                  onClick={() => setTargetPortions((p) => Math.min(50, p + 1))}
                  className="cursor-pointer rounded-lg bg-slate-100 p-1 text-slate-700 hover:bg-slate-200"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </div>

            {recipe.dica_anti_desperdicio && (
              <div className="flex items-start gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/80 p-3 text-xs font-medium text-amber-950">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Dica de Bancada:</strong> {recipe.dica_anti_desperdicio}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Voice Synthesis Bar (speechSynthesis pt-BR) */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200/75 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSpeakFullRecipe}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-2xl px-4 py-2 text-xs font-extrabold text-white shadow-xs transition-colors ${
                narrationTarget === 'full'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {narrationTarget === 'full' ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Parar Leitura
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" />
                  Ouvir Receita Completa
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSpeakIngredients}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                narrationTarget === 'ingredients'
                  ? 'border-rose-300 bg-rose-50 text-rose-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-emerald-50'
              }`}
            >
              <ListChecks className="h-4 w-4 text-emerald-600" />
              {narrationTarget === 'ingredients' ? 'Parar Ingredientes' : 'Ouvir Ingredientes'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {speechNotice && <span className="text-xs text-amber-700">{speechNotice}</span>}
            <button
              type="button"
              onClick={() =>
                setSpeechRate((r) => (r === 1 ? 1.15 : r === 1.15 ? 0.9 : 1))
              }
              title="Velocidade da leitura em voz"
              className="cursor-pointer rounded-xl bg-slate-100 px-3 py-1.5 font-mono text-xs font-extrabold text-slate-700 hover:bg-slate-200"
            >
              🔊 {speechRate}x
            </button>
          </div>
        </div>
      </section>

      {/* Active Floating Step Timer */}
      {timerSecondsLeft !== null && (
        <div className="liquid-glass-strong sticky top-20 z-20 flex items-center justify-between gap-3 rounded-3xl border-2 border-emerald-400 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white">
              <Timer className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500">{timerLabel}</p>
              <p className="font-mono text-2xl font-extrabold tabular-nums text-slate-900">
                {timerSecondsLeft === 0 ? '🔔 Tempo concluído!' : formatTimer(timerSecondsLeft)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="cursor-pointer rounded-2xl bg-emerald-100 p-2.5 text-emerald-800 hover:bg-emerald-200"
            >
              {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSecondsLeft(null);
              }}
              className="cursor-pointer rounded-2xl bg-slate-100 p-2.5 text-slate-600 hover:bg-slate-200"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Two-Column Kitchen Layout: Ingredients Checklist + Step-by-Step Preparation */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Interactive Ingredients Checklist */}
        <section
          aria-label="Ingredientes da receita"
          className="liquid-glass h-fit space-y-3 rounded-3xl p-5 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
              🧺 Ingredientes na Bancada
            </h2>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800">
              {checkedCount}/{recipe.ingredientes.length} separados
            </span>
          </div>

          <div className="space-y-2">
            {recipe.ingredientes.map((ing) => {
              const checked = Boolean(checkedIngredients[ing.id]);
              return (
                <button
                  key={ing.id}
                  type="button"
                  onClick={() =>
                    setCheckedIngredients((prev) => ({ ...prev, [ing.id]: !prev[ing.id] }))
                  }
                  data-testid={`prep-ingredient-${ing.id}`}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-all ${
                    checked
                      ? 'border-emerald-300 bg-emerald-50/80 opacity-80'
                      : 'border-slate-200/80 bg-white/90 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                        checked
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-300 bg-slate-50 text-transparent'
                      }`}
                    >
                      ✓
                    </span>
                    <span
                      className={`truncate text-sm font-bold ${
                        checked ? 'text-slate-500 line-through' : 'text-slate-900'
                      }`}
                    >
                      {ing.nome_ingrediente}
                    </span>
                  </div>

                  <span className="shrink-0 rounded-xl bg-emerald-50 px-2.5 py-1 font-mono text-xs font-extrabold text-emerald-800">
                    {formatQuantity(ing.quantidade)} {ing.unidade_medida}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Step-by-Step Preparation ("Como a Receita é Feita") */}
        <section
          aria-label="Modo de preparo passo a passo"
          className="space-y-3.5 lg:col-span-7"
        >
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
              👩‍🍳 Modo de Preparo Passo a Passo
            </h2>
            <span className="text-xs font-bold text-slate-500">
              {completedStepsCount} de {steps.length} passos concluídos
            </span>
          </div>

          {steps.map((stepText, idx) => {
            const done = Boolean(completedSteps[idx]);
            const readingThis = activeReadingStep === idx;
            const detectedMinutes = extractMinutesFromStep(stepText);

            return (
              <div
                key={idx}
                onClick={() =>
                  setCompletedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
                }
                data-testid={`prep-step-${idx}`}
                className={`cursor-pointer rounded-3xl border p-5 transition-all select-none ${
                  readingThis
                    ? 'border-emerald-400 bg-emerald-50/95 shadow-md ring-2 ring-emerald-300'
                    : done
                      ? 'border-emerald-300 bg-emerald-50/75 opacity-80'
                      : 'liquid-glass hover:border-emerald-300'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-base font-extrabold transition-transform ${
                      readingThis || done
                        ? 'scale-105 bg-emerald-600 text-white'
                        : 'bg-slate-200/85 text-slate-800'
                    }`}
                  >
                    {done ? '✓' : idx + 1}
                  </div>

                  <div className="flex-1 space-y-3">
                    <p
                      className={`text-base leading-relaxed font-semibold sm:text-lg ${
                        done ? 'text-slate-500 line-through' : 'text-slate-900'
                      }`}
                    >
                      {stepText}
                    </p>

                    <div
                      className="flex flex-wrap items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => handleSpeakStep(idx)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                          narrationTarget === `step-${idx}`
                            ? 'border-rose-300 bg-rose-100 text-rose-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-emerald-50'
                        }`}
                      >
                        <Volume2 className="h-3.5 w-3.5 text-emerald-600" />
                        {narrationTarget === `step-${idx}` ? 'Parar áudio' : 'Ouvir passo'}
                      </button>

                      {detectedMinutes && (
                        <button
                          type="button"
                          onClick={() => {
                            setTimerLabel(`Passo ${idx + 1} (${detectedMinutes} min)`);
                            setTimerSecondsLeft(detectedMinutes * 60);
                            setTimerRunning(true);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-extrabold text-emerald-900 hover:bg-emerald-200"
                        >
                          <Timer className="h-3.5 w-3.5 text-emerald-700" />
                          ⏱️ Iniciar Timer {String(detectedMinutes).padStart(2, '0')}:00
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => {
              stopNarration();
              onBackToDaySchedule();
            }}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-3xl bg-slate-900 py-4 text-sm font-extrabold text-white shadow-lg transition-transform hover:scale-[1.01] hover:bg-slate-800"
          >
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            Concluir Visualização e Voltar para Escala do Dia
          </button>
        </section>
      </div>
    </main>
  );
};
