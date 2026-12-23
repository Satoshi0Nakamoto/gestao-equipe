import type { Receita } from '../types';
import { supabase, SUPABASE_CONFIGURADO } from './supabase';

function createDishCoverSvg(emoji: string, title: string, c1: string, c2: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="400" height="220" rx="24" fill="url(#bg)"/>
    <circle cx="330" cy="44" r="68" fill="#ffffff" fill-opacity="0.14"/>
    <circle cx="62" cy="186" r="54" fill="#ffffff" fill-opacity="0.1"/>
    <text x="36" y="122" font-size="68">${emoji}</text>
    <text x="38" y="176" fill="#ffffff" fill-opacity="0.92" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="18" font-weight="700">${title.slice(0, 28)}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Rich authentic culinary recipes compatible with App VIDA's `receitas` schema,
 * always available offline and merged seamlessly with Supabase `receitas` rows.
 */
export const FALLBACK_SAVED_RECIPES: Receita[] = [
  {
    id: 'vida-rec-strogonoff-frango',
    user_id: null,
    nome: 'Strogonoff de Frango Cremoso',
    categoria: 'Almoço & Jantar',
    foto_url: createDishCoverSvg('🍲', 'Strogonoff de Frango', '#ea580c', '#b45309'),
    tempo_minutos: 35,
    rendimento_porcoes: 4,
    dica_anti_desperdicio:
      'Aproveite talos de salsinha picados na finalização e desligue o fogo antes de misturar o creme de leite para nunca talhar.',
    origem: 'comunidade',
    publica: true,
    modo_preparo: [
      'Corte o peito de frango em cubos médios uniformes e tempere com sal, pimenta-do-reino e suco de meio limão.',
      'Aqueça a manteiga com um fio de azeite em panela larga e doure os cubos de frango em fogo alto por 6 minutos para selar os sucos.',
      'Adicione a cebola bem picadinha e o alho amassado, refogando por 3 minutos até ficarem translúcidos.',
      'Junte o molho de tomate rústico, a mostarda, o ketchup e os champignons fatiados; cozinhe em fogo baixo por 8 minutos até encorpar.',
      'Desligue o fogo, incorpore o creme de leite mexendo delicadamente, ajuste o sal e sirva acompanhado de arroz soltinho e batata palha.',
    ].join('\n'),
    ingredientes: [
      { id: 'ing-st-1', receita_id: 'vida-rec-strogonoff-frango', nome_ingrediente: 'Peito de frango em cubos', quantidade: 600, unidade_medida: 'g' },
      { id: 'ing-st-2', receita_id: 'vida-rec-strogonoff-frango', nome_ingrediente: 'Creme de leite', quantidade: 200, unidade_medida: 'g' },
      { id: 'ing-st-3', receita_id: 'vida-rec-strogonoff-frango', nome_ingrediente: 'Molho de tomate', quantidade: 150, unidade_medida: 'ml' },
      { id: 'ing-st-4', receita_id: 'vida-rec-strogonoff-frango', nome_ingrediente: 'Champignon fatiado', quantidade: 100, unidade_medida: 'g' },
      { id: 'ing-st-5', receita_id: 'vida-rec-strogonoff-frango', nome_ingrediente: 'Cebola média picada', quantidade: 1, unidade_medida: 'un' },
      { id: 'ing-st-6', receita_id: 'vida-rec-strogonoff-frango', nome_ingrediente: 'Dentes de alho', quantidade: 2, unidade_medida: 'un' },
      { id: 'ing-st-7', receita_id: 'vida-rec-strogonoff-frango', nome_ingrediente: 'Mostarda amarela', quantidade: 1, unidade_medida: 'colher de sopa' },
      { id: 'ing-st-8', receita_id: 'vida-rec-strogonoff-frango', nome_ingrediente: 'Manteiga', quantidade: 1, unidade_medida: 'colher de sopa' },
    ],
  },
  {
    id: 'vida-rec-lasanha-bolonhesa',
    user_id: null,
    nome: 'Lasanha à Bolonhesa Artesanal',
    categoria: 'Forno & Família',
    foto_url: createDishCoverSvg('🍝', 'Lasanha à Bolonhesa', '#dc2626', '#991b1b'),
    tempo_minutos: 60,
    rendimento_porcoes: 6,
    dica_anti_desperdicio:
      'Pode montar na véspera na geladeira; raspe todo o molho com espátula de silicone e use pontas de queijos variados no gratinado.',
    origem: 'comunidade',
    publica: true,
    modo_preparo: [
      'Refogue a cebola e o alho no azeite até dourarem levemente, acrescente a carne moída e cozinhe por 10 minutos soltando bem.',
      'Adicione o molho de tomate, meio copo de água morna, folhas de manjericão, sal e pimenta; deixe apurar por 12 minutos.',
      'Em um refratário médio, espalhe uma concha generosa de molho bolonhesa no fundo para hidratar a primeira camada.',
      'Intercale camadas de massa de lasanha, molho bolonhesa, fatias de presunto e fatias de queijo muçarela até completar a travessa.',
      'Finalize com muçarela e queijo parmesão ralado por cima e leve ao forno preaquecido a 200°C por 25 minutos até borbulhar e gratinar.',
    ].join('\n'),
    ingredientes: [
      { id: 'ing-la-1', receita_id: 'vida-rec-lasanha-bolonhesa', nome_ingrediente: 'Massa para lasanha pré-cozida', quantidade: 300, unidade_medida: 'g' },
      { id: 'ing-la-2', receita_id: 'vida-rec-lasanha-bolonhesa', nome_ingrediente: 'Carne moída (patinho ou acém)', quantidade: 500, unidade_medida: 'g' },
      { id: 'ing-la-3', receita_id: 'vida-rec-lasanha-bolonhesa', nome_ingrediente: 'Molho de tomate tradicional', quantidade: 600, unidade_medida: 'g' },
      { id: 'ing-la-4', receita_id: 'vida-rec-lasanha-bolonhesa', nome_ingrediente: 'Queijo muçarela fatiado', quantidade: 300, unidade_medida: 'g' },
      { id: 'ing-la-5', receita_id: 'vida-rec-lasanha-bolonhesa', nome_ingrediente: 'Presunto magro fatiado', quantidade: 200, unidade_medida: 'g' },
      { id: 'ing-la-6', receita_id: 'vida-rec-lasanha-bolonhesa', nome_ingrediente: 'Queijo parmesão ralado', quantidade: 50, unidade_medida: 'g' },
    ],
  },
  {
    id: 'vida-rec-arroz-feijao-caseiro',
    user_id: null,
    nome: 'Arroz Soltinho & Feijão Caseiro Temperado',
    categoria: 'Base do Dia a Dia',
    foto_url: createDishCoverSvg('🍛', 'Arroz & Feijão Caseiro', '#059669', '#065f46'),
    tempo_minutos: 45,
    rendimento_porcoes: 5,
    dica_anti_desperdicio:
      'Deixar o feijão de molho por 8 horas reduz o tempo de gás pela metade; congele porções prontas em potes datados.',
    origem: 'manual',
    publica: true,
    modo_preparo: [
      'Escorra o feijão deixado de molho, coloque na panela de pressão com água nova cobrindo 3 dedos acima dos grãos e 2 folhas de louro; cozinhe por 20 minutos após pegar pressão.',
      'Enquanto isso, refogue metade do alho picado em azeite, junte o arroz branco e mexa por 2 minutos para nacarar os grãos.',
      'Adicione água fervente e sal ao arroz, tampe parcialmente e cozinhe em fogo baixo por 15 minutos até secar.',
      'Retire a pressão do feijão com segurança, doure o restante do alho e cebola em frigideira à parte, amasse uma concha de grãos para engrossar o caldo e ferva por 5 minutos.',
      'Solte o arroz com um garfo, salpique cheiro-verde fresco no feijão e sirva quentinho.',
    ].join('\n'),
    ingredientes: [
      { id: 'ing-af-1', receita_id: 'vida-rec-arroz-feijao-caseiro', nome_ingrediente: 'Arroz branco agulhinha', quantidade: 2, unidade_medida: 'xícaras' },
      { id: 'ing-af-2', receita_id: 'vida-rec-arroz-feijao-caseiro', nome_ingrediente: 'Feijão carioca', quantidade: 500, unidade_medida: 'g' },
      { id: 'ing-af-3', receita_id: 'vida-rec-arroz-feijao-caseiro', nome_ingrediente: 'Dentes de alho picados', quantidade: 5, unidade_medida: 'un' },
      { id: 'ing-af-4', receita_id: 'vida-rec-arroz-feijao-caseiro', nome_ingrediente: 'Cebola picada', quantidade: 1, unidade_medida: 'un' },
      { id: 'ing-af-5', receita_id: 'vida-rec-arroz-feijao-caseiro', nome_ingrediente: 'Folhas de louro', quantidade: 2, unidade_medida: 'un' },
      { id: 'ing-af-6', receita_id: 'vida-rec-arroz-feijao-caseiro', nome_ingrediente: 'Cheiro-verde fresco', quantidade: 1, unidade_medida: 'maço' },
    ],
  },
  {
    id: 'vida-rec-frango-grelhado-ervas',
    user_id: null,
    nome: 'Filé de Frango Grelhado com Ervas & Legumes',
    categoria: 'Leve & Saudável',
    foto_url: createDishCoverSvg('🥗', 'Frango com Ervas & Legumes', '#16a34a', '#15803d'),
    tempo_minutos: 30,
    rendimento_porcoes: 3,
    dica_anti_desperdicio:
      'Use legumes da gaveta da geladeira com casca bem higienizada (abobrinha e cenoura mantêm fibras e nutrientes).',
    origem: 'comunidade',
    publica: true,
    modo_preparo: [
      'Tempere os filés de peito de frango com azeite, raspas e suco de limão, alho, alecrim, sal e pimenta; deixe marinar por 10 minutos.',
      'Corte a abobrinha, a cenoura e o tomate-cereja em pedaços médios para saltear mantendo a crocância.',
      'Aqueça bem uma frigideira antiaderente e grelhe os filés de frango por 4 minutos de cada lado até ficarem dourados e suculentos.',
      'Retire os filés para descansar e, na mesma frigideira aproveitando o dourado do fundo, salteie os legumes com um fio de azeite por 6 minutos.',
      'Sirva os filés fatiados ao lado dos legumes coloridos com ervas frescas.',
    ].join('\n'),
    ingredientes: [
      { id: 'ing-fg-1', receita_id: 'vida-rec-frango-grelhado-ervas', nome_ingrediente: 'Filé de peito de frango', quantidade: 500, unidade_medida: 'g' },
      { id: 'ing-fg-2', receita_id: 'vida-rec-frango-grelhado-ervas', nome_ingrediente: 'Abobrinha italiana', quantidade: 1, unidade_medida: 'un' },
      { id: 'ing-fg-3', receita_id: 'vida-rec-frango-grelhado-ervas', nome_ingrediente: 'Cenoura média', quantidade: 1, unidade_medida: 'un' },
      { id: 'ing-fg-4', receita_id: 'vida-rec-frango-grelhado-ervas', nome_ingrediente: 'Tomate-cereja', quantidade: 150, unidade_medida: 'g' },
      { id: 'ing-fg-5', receita_id: 'vida-rec-frango-grelhado-ervas', nome_ingrediente: 'Azeite extravirgem', quantidade: 2, unidade_medida: 'colheres de sopa' },
      { id: 'ing-fg-6', receita_id: 'vida-rec-frango-grelhado-ervas', nome_ingrediente: 'Limão e alecrim fresco', quantidade: 1, unidade_medida: 'un' },
    ],
  },
  {
    id: 'vida-rec-panqueca-carne',
    user_id: null,
    nome: 'Panqueca Caseira de Carne Moída ao Sugo',
    categoria: 'Almoço & Jantar',
    foto_url: createDishCoverSvg('🥞', 'Panqueca de Carne Moída', '#d97706', '#92400e'),
    tempo_minutos: 45,
    rendimento_porcoes: 4,
    dica_anti_desperdicio:
      'Adicione cenoura ralada fina junto à carne moída para aumentar o rendimento e aproveitar legumes da geladeira.',
    origem: 'manual',
    publica: true,
    modo_preparo: [
      'Bata no liquidificador o leite, os ovos, a farinha de trigo, uma colher de óleo e uma pitada de sal por 1 minuto até obter massa lisa.',
      'Refogue a carne moída com cebola, alho, tomate picado e cheiro-verde por 10 minutos até ficar bem temperada e úmida, sem excesso de caldo.',
      'Unte levemente uma frigideira antiaderente e espalhe uma concha rasa de massa girando a frigideira; doure 1 minuto de cada lado.',
      'Recheie cada disco com 2 colheres de carne moída, enrole firme e disponha lado a lado em um refratário.',
      'Cubra com molho de tomate ao sugo, polvilhe queijo ralado e leve ao forno por 10 minutos para aquecer e derreter.',
    ].join('\n'),
    ingredientes: [
      { id: 'ing-pq-1', receita_id: 'vida-rec-panqueca-carne', nome_ingrediente: 'Leite integral', quantidade: 250, unidade_medida: 'ml' },
      { id: 'ing-pq-2', receita_id: 'vida-rec-panqueca-carne', nome_ingrediente: 'Ovos', quantidade: 2, unidade_medida: 'un' },
      { id: 'ing-pq-3', receita_id: 'vida-rec-panqueca-carne', nome_ingrediente: 'Farinha de trigo', quantidade: 1.5, unidade_medida: 'xícaras' },
      { id: 'ing-pq-4', receita_id: 'vida-rec-panqueca-carne', nome_ingrediente: 'Carne moída refogada', quantidade: 400, unidade_medida: 'g' },
      { id: 'ing-pq-5', receita_id: 'vida-rec-panqueca-carne', nome_ingrediente: 'Molho de tomate ao sugo', quantidade: 300, unidade_medida: 'ml' },
      { id: 'ing-pq-6', receita_id: 'vida-rec-panqueca-carne', nome_ingrediente: 'Queijo parmesão ou muçarela', quantidade: 80, unidade_medida: 'g' },
    ],
  },
  {
    id: 'vida-rec-omelete-queijo-tomate',
    user_id: null,
    nome: 'Omelete Cremoso de Queijo, Tomate & Manjericão',
    categoria: 'Café & Preparo Rápido',
    foto_url: createDishCoverSvg('🍳', 'Omelete Cremoso', '#f59e0b', '#d97706'),
    tempo_minutos: 15,
    rendimento_porcoes: 2,
    dica_anti_desperdicio:
      'Ideal para usar tomates bem maduros e restos de queijos abertos antes do vencimento.',
    origem: 'voz_ia',
    publica: true,
    modo_preparo: [
      'Bata os ovos com um garfo junto com 2 colheres de leite, sal e pimenta-do-reino até espumar levemente.',
      'Aqueça uma frigideira média com manteiga ou azeite em fogo médio-baixo e despeje os ovos batidos.',
      'Quando as bordas começarem a firmar (cerca de 3 minutos), distribua o queijo em cubinhos, o tomate sem sementes e as folhas de manjericão.',
      'Dobre a omelete ao meio com espátula, tampe por 1 minuto para derreter o queijo e sirva imediatamente.',
    ].join('\n'),
    ingredientes: [
      { id: 'ing-om-1', receita_id: 'vida-rec-omelete-queijo-tomate', nome_ingrediente: 'Ovos frescos', quantidade: 4, unidade_medida: 'un' },
      { id: 'ing-om-2', receita_id: 'vida-rec-omelete-queijo-tomate', nome_ingrediente: 'Queijo minas ou muçarela', quantidade: 100, unidade_medida: 'g' },
      { id: 'ing-om-3', receita_id: 'vida-rec-omelete-queijo-tomate', nome_ingrediente: 'Tomate maduro picado', quantidade: 1, unidade_medida: 'un' },
      { id: 'ing-om-4', receita_id: 'vida-rec-omelete-queijo-tomate', nome_ingrediente: 'Manjericão fresco', quantidade: 6, unidade_medida: 'folhas' },
    ],
  },
  {
    id: 'vida-rec-salmao-forno-batatas',
    user_id: null,
    nome: 'Salmão Assado ao Forno com Batatas Douradas',
    categoria: 'Jantar Especial',
    foto_url: createDishCoverSvg('🐟', 'Salmão Assado com Batatas', '#0284c7', '#1e40af'),
    tempo_minutos: 45,
    rendimento_porcoes: 3,
    dica_anti_desperdicio:
      'Asse as batatas bolinha com a própria casca bem lavada — ficam crocantes por fora e macias por dentro.',
    origem: 'comunidade',
    publica: true,
    modo_preparo: [
      'Cozinhe as batatas bolinha cortadas ao meio em água com sal por 8 minutos apenas para pré-amaciar e escorra.',
      'Disponha as batatas em uma assadeira com azeite, dentes de alho amassados e alecrim; leve ao forno a 200°C por 12 minutos.',
      'Acomode as postas de salmão no centro da assadeira, regue com azeite, suco de limão siciliano, sal e endro (dill).',
      'Retorne ao forno por 15 minutos até o salmão lascar facilmente com o garfo e sirva.',
    ].join('\n'),
    ingredientes: [
      { id: 'ing-sa-1', receita_id: 'vida-rec-salmao-forno-batatas', nome_ingrediente: 'Postas de salmão fresco', quantidade: 500, unidade_medida: 'g' },
      { id: 'ing-sa-2', receita_id: 'vida-rec-salmao-forno-batatas', nome_ingrediente: 'Batata bolinha', quantidade: 400, unidade_medida: 'g' },
      { id: 'ing-sa-3', receita_id: 'vida-rec-salmao-forno-batatas', nome_ingrediente: 'Limão siciliano', quantidade: 1, unidade_medida: 'un' },
      { id: 'ing-sa-4', receita_id: 'vida-rec-salmao-forno-batatas', nome_ingrediente: 'Azeite extravirgem', quantidade: 3, unidade_medida: 'colheres de sopa' },
    ],
  },
  {
    id: 'vida-rec-pudim-leite-condensado',
    user_id: null,
    nome: 'Pudim Clássico de Leite Condensado Liso',
    categoria: 'Sobremesa',
    foto_url: createDishCoverSvg('🍮', 'Pudim de Leite Condensado', '#ca8a04', '#854d0e'),
    tempo_minutos: 60,
    rendimento_porcoes: 8,
    dica_anti_desperdicio:
      'Peneire as gemas delicadamente e bata pouco para obter textura lisinha sem furinhos.',
    origem: 'patrocinada',
    publica: true,
    modo_preparo: [
      'Derreta o açúcar em fogo baixo direto na forma de furo central até formar caramelo âmbar; adicione meia xícara de água quente com cuidado e espalhe nas laterais.',
      'Bata no liquidificador o leite condensado, a mesma medida de leite integral e os ovos por apenas 1 minuto.',
      'Despeje a mistura passando por uma peneira fina sobre a forma caramelizada e cubra com papel-alumínio.',
      'Asse em banho-maria no forno a 180°C por 50 minutos até firmar nas bordas e leve à geladeira antes de desenformar.',
    ].join('\n'),
    ingredientes: [
      { id: 'ing-pu-1', receita_id: 'vida-rec-pudim-leite-condensado', nome_ingrediente: 'Leite condensado', quantidade: 395, unidade_medida: 'g' },
      { id: 'ing-pu-2', receita_id: 'vida-rec-pudim-leite-condensado', nome_ingrediente: 'Leite integral', quantidade: 395, unidade_medida: 'ml' },
      { id: 'ing-pu-3', receita_id: 'vida-rec-pudim-leite-condensado', nome_ingrediente: 'Ovos inteiros', quantidade: 3, unidade_medida: 'un' },
      { id: 'ing-pu-4', receita_id: 'vida-rec-pudim-leite-condensado', nome_ingrediente: 'Açúcar refinado para calda', quantidade: 1, unidade_medida: 'xícara' },
    ],
  },
];

function readLocalVidaDemoRecipes(): Receita[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem('vida_demo_bancada_v1');
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { receitasLocais?: Receita[] };
    if (!Array.isArray(parsed?.receitasLocais)) return [];
    return parsed.receitasLocais.filter((r) => r && typeof r.nome === 'string');
  } catch {
    return [];
  }
}

export interface RecipesSyncResult {
  recipes: Receita[];
  source: 'supabase' | 'cache+seed';
}

/**
 * Fetches saved recipes from the shared VIDA Supabase `receitas` table (when reachable/permitted),
 * merges with any local VIDA or cached custom recipes, and ensures rich fallback recipes are always present.
 */
export async function syncSavedRecipes(cachedRecipes: Receita[]): Promise<RecipesSyncResult> {
  const map = new Map<string, Receita>();

  for (const r of FALLBACK_SAVED_RECIPES) {
    map.set(r.id, r);
  }
  for (const r of cachedRecipes) {
    if (r?.id && r?.nome) {
      map.set(r.id, r);
    }
  }
  for (const r of readLocalVidaDemoRecipes()) {
    if (r?.id && r?.nome) {
      map.set(r.id, {
        ...r,
        categoria: r.categoria || 'Salva no VIDA',
        foto_url:
          r.foto_url || createDishCoverSvg('📖', r.nome, '#10b981', '#047857'),
      });
    }
  }

  if (SUPABASE_CONFIGURADO && supabase) {
    try {
      const { data, error } = await supabase
        .from('receitas')
        .select('*, receita_ingredientes(*)')
        .order('created_at', { ascending: false })
        .limit(100);

      if (!error && Array.isArray(data) && data.length > 0) {
        for (const row of data as Array<Record<string, unknown>>) {
          const id = String(row.id || '');
          const nome = String(row.nome || '').trim();
          if (!id || !nome) continue;

          const rawIngs = Array.isArray(row.receita_ingredientes)
            ? (row.receita_ingredientes as Array<Record<string, unknown>>)
            : [];

          const mapped: Receita = {
            id,
            user_id: typeof row.user_id === 'string' ? row.user_id : null,
            nome,
            categoria: 'Sincronizada VIDA',
            foto_url: createDishCoverSvg('🍽️', nome, '#059669', '#0f766e'),
            modo_preparo: String(row.modo_preparo || ''),
            tempo_minutos: Number(row.tempo_minutos || 30),
            rendimento_porcoes: Number(row.rendimento_porcoes || 2),
            dica_anti_desperdicio:
              typeof row.dica_anti_desperdicio === 'string' ? row.dica_anti_desperdicio : null,
            origem:
              (row.origem as Receita['origem']) || 'manual',
            publica: Boolean(row.publica),
            ingredientes: rawIngs.map((ing, idx) => ({
              id: String(ing.id || `${id}-ing-${idx}`),
              receita_id: id,
              nome_ingrediente: String(ing.nome_ingrediente || 'Ingrediente'),
              quantidade: Number(ing.quantidade || 1),
              unidade_medida: String(ing.unidade_medida || 'un'),
            })),
            created_at: typeof row.created_at === 'string' ? row.created_at : undefined,
          };
          map.set(id, mapped);
        }
        return {
          recipes: Array.from(map.values()),
          source: 'supabase',
        };
      }
    } catch {
      // Offline or unauthenticated anon role: gracefully fall back to local cache + seed
    }
  }

  return {
    recipes: Array.from(map.values()),
    source: 'cache+seed',
  };
}

export function buildCustomRecipeCover(name: string): string {
  return createDishCoverSvg('🥘', name, '#4f46e5', '#7c3aed');
}
