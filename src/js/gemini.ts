import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { Question, Topic, Track } from '../types';

const MODEL = 'gemini-4-hydrogen';

const EXAM_STYLES = [
  'situação hipotética / caso prático típico da banca Vunesp/FCC',
  'questões pedindo a alternativa INCORRETA ou EXCETO',
  'comparação entre dois conceitos, regras ou exceções presentes no texto',
  'literalidade da regra/conceito com pegadinha sutil de troca de palavra',
  'interpretação de consequência prática ou aplicação direta do conteúdo'
];

async function ask(apiKey: string, contents: any, config: any = {}) {
  const { GoogleGenAI } = await import('@google/genai');
  return new GoogleGenAI({ apiKey }).models.generateContent({ model: MODEL, contents, config });
}

async function readLink(apiKey: string, url: string): Promise<any> {
  if (/^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(url)) {
    return { fileData: { fileUri: url, mimeType: 'video/*' } };
  }
  const res = await ask(apiKey, `Extraia em português, com detalhes, o conteúdo de estudo desta página: ${url}`, {
    tools: [{ urlContext: {} }]
  });
  const meta = res.candidates?.[0]?.urlContextMetadata?.urlMetadata || [];
  if (!meta.some((m) => m.urlRetrievalStatus === 'URL_RETRIEVAL_STATUS_SUCCESS') || !res.text) {
    throw new Error('Não consegui ler esse link. Cole o texto da página em "Colar Texto".');
  }
  return `Material de estudo (de ${url}):\n${res.text}`;
}

function getApiKey(): string {
  // nunca entra no site publicado
  return (localStorage.getItem('duonerd_gemini_key') || '').trim();
}

export function hasGeminiKey(): boolean {
  return Boolean(getApiKey());
}

// A chave fica no Firestore (config/gemini); o localStorage é só a cópia do aparelho
export async function saveManualGeminiKey(key: string) {
  localStorage.setItem('duonerd_gemini_key', key.trim());
  if (!db) throw new Error('Firebase não configurado.');
  await setDoc(doc(db, 'config', 'gemini'), { key: key.trim() });
}

export async function syncGeminiKey() {
  if (!db) return;
  try {
    const snap = await getDoc(doc(db, 'config', 'gemini'));
    if (snap.exists()) localStorage.setItem('duonerd_gemini_key', snap.data().key || '');
  } catch (err) {
    console.warn('Não foi possível carregar a chave do Gemini:', err);
  }
}

export interface MaterialInput {
  titleHint?: string;
  textContent?: string;
  url?: string;
  fileData?: {
    mimeType: string;
    base64: string;
    fileName: string;
  };
  createdBy: string;
  isKidsMode?: boolean;
  /** Opcional: enunciados já existentes para evitar repetição ao expandir uma trilha */
  previousPrompts?: string[];
}

export async function generateStudyTrack(input: MaterialInput): Promise<Track> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error(
      'Chave da API do Gemini não configurada. Adicione nas Configurações (ícone de engrenagem) ou nos Secrets do GitHub.'
    );
  }

  const estiloSorteado = EXAM_STYLES[Math.floor(Math.random() * EXAM_STYLES.length)];

  const kidsInstruction = input.isKidsMode
    ? `
ATENÇÃO MODO INFANTIL (DUDA): Adapte a linguagem para uma criança de 7 a 10 anos! Use perguntas divertidas, encorajadoras, claras e objetivas (prefira "multiple_choice" com 4 opções bem distintas e 1 ou 2 "fill_blank" simples). Evite jargões difíceis.`
    : `
MODO CONCURSO / APROFUNDADO:
- Elabore questões inéditas, densas e variadas no padrão de bancas como Vunesp e FCC.
- Não repita o mesmo conceito ou ângulo em perguntas diferentes.
- Nesta rodada, dê preferência a: ${estiloSorteado}.
- Nas questões de múltipla escolha, crie distratores (alternativas erradas) plausíveis, evitando opções obviamente absurdas.`;

  const historyInstruction =
    input.previousPrompts && input.previousPrompts.length > 0
      ? `\n\nNÃO REPITA conceitos, ângulos ou exemplos já cobrados nas perguntas abaixo:\n${input.previousPrompts
          .slice(-15)
          .map((q, i) => `${i + 1}. ${q}`)
          .join('\n')}`
      : '';

  const systemPrompt = `Você é o motor pedagógico do aplicativo DuoNerd.
Analise o material de estudo enviado (pode ser texto, PDF, imagem ou gravação de áudio) e gere uma trilha estruturada de aprendizado ativo em Português do Brasil.${kidsInstruction}${historyInstruction}
Retorne EXCLUSIVAMENTE um JSON válido com esta estrutura exata:
{
  "title": "Título curto e claro da trilha",
  "summary": "Resumo didático em tópicos claros dos principais pontos da matéria",
  "topics": [
    { "id": "t1", "title": "Nome do Tópico 1" },
    { "id": "t2", "title": "Nome do Tópico 2" }
  ],
  "questions": [
    {
      "id": "q1",
      "topicId": "t1",
      "type": "multiple_choice",
      "prompt": "Pergunta clara e objetiva sobre o conteúdo",
      "options": ["Opção A", "Opção B", "Opção C", "Opção D"],
      "correctAnswer": "Opção A",
      "explanation": "Explicação breve do porquê esta é a resposta certa."
    },
    {
      "id": "q2",
      "topicId": "t1",
      "type": "fill_blank",
      "prompt": "Complete a frase: O processo de _____ ocorre quando...",
      "correctAnswer": "palavra-chave",
      "explanation": "Explicação curta."
    },
    {
      "id": "q3",
      "topicId": "t2",
      "type": "open_ended",
      "prompt": "Explique com suas palavras o conceito X.",
      "correctAnswer": "Resumo esperado dos pontos-chave",
      "explanation": "Pontos principais que deveriam ser citados."
    }
  ]
}
Regras:
- Crie entre 2 e 4 tópicos lógicos.
- Crie entre 8 e 15 questões variadas cobrindo todos os tópicos.
- Em "multiple_choice", "correctAnswer" DEVE ser idêntico a uma das 4 strings de "options".`;

  const parts: any[] = [systemPrompt];

  if (input.textContent) {
    parts.push(`Material de estudo:\n${input.textContent}`);
  }

  if (input.fileData) {
    parts.push({
      inlineData: {
        mimeType: input.fileData.mimeType,
        data: input.fileData.base64
      }
    });
  }

  if (input.url) {
    parts.push(await readLink(apiKey, input.url));
  }

  const result = await ask(apiKey, parts, {
    responseMimeType: 'application/json',
    temperature: 0.8
  });
  const rawText = result.text || '';
  const parsed = JSON.parse(rawText);

  const uidPrefix = Date.now().toString(36);

  const topics: Topic[] = (parsed.topics || []).map(
    (t: { id: string; title: string }, idx: number) => ({
      id: `${uidPrefix}_${t.id || `t${idx + 1}`}`,
      title: t.title || `Tópico ${idx + 1}`,
      conceptCount: (parsed.questions || []).filter((q: { topicId: string }) => q.topicId === t.id)
        .length
    })
  );

  const questions: Question[] = (parsed.questions || []).map((q: Question, idx: number) => ({
    id: `${uidPrefix}_${q.id || `q${idx + 1}`}`,
    topicId: q.topicId ? `${uidPrefix}_${q.topicId}` : topics[0]?.id ?? `${uidPrefix}_t1`,
    type: q.type || 'multiple_choice',
    prompt: q.prompt,
    options: q.options || [],
    correctAnswer: q.correctAnswer,
    explanation: q.explanation || '',
    status: 'desconhecido',
    correctCount: 0
  }));

  // descarta questões incompletas ou sem resposta possível
  const valid = questions.filter(
    (q) =>
      q.prompt &&
      typeof q.correctAnswer === 'string' &&
      (q.type !== 'multiple_choice' ||
        q.options?.some((o) => o.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()))
  );
  if (!valid.length) {
    throw new Error('A IA não gerou questões válidas. Tente novamente.');
  }

  return {
    id: `track_${Date.now()}`,
    title: parsed.title || input.titleHint || 'Nova Trilha de Estudo',
    summary: parsed.summary || '',
    createdAt: Date.now(),
    createdBy: input.createdBy,
    isKidsTrack: Boolean(input.isKidsMode),
    topics,
    questions: valid
  };
}

export async function generateTrackSummary(track: Track): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return track.questions.map((q) => `• ${q.prompt} → ${q.correctAnswer}`).join('\n');
  }

  const content = track.questions
    .map((q) => `Pergunta: ${q.prompt} | Resposta: ${q.correctAnswer} | Nota: ${q.explanation}`)
    .join('\n');

  const res = await ask(
    apiKey,
    `Crie um resumo didático, organizado em tópicos curtos e claros em Português, cobrindo todos estes conceitos da trilha "${track.title}":\n\n${content}`
  );
  return res.text || '';
}

export async function evaluateOpenAnswer(
  questionPrompt: string,
  expectedAnswer: string,
  userAnswer: string
): Promise<{ isCorrect: boolean; feedback: string; unavailable?: boolean }> {
  const fail = {
    isCorrect: false,
    unavailable: true,
    feedback: `Não foi possível avaliar agora (sem chave ou conexão). Referência: ${expectedAnswer}`
  };
  const apiKey = getApiKey();
  if (!apiKey) return fail;

  try {
    const res = await ask(
      apiKey,
      `Avalie semanticamente a resposta de um estudante (aceite sinônimos, ordem diferente e variações naturais, sem rigidez excessiva).
Pergunta: ${questionPrompt}
Resposta esperada: ${expectedAnswer}
Resposta do estudante: ${userAnswer}

Retorne JSON: { "isCorrect": true ou false, "feedback": "comentário curto e encorajador em português" }`,
      { responseMimeType: 'application/json' }
    );
    const data = JSON.parse(res.text || '');
    return typeof data.isCorrect === 'boolean' ? data : fail;
  } catch {
    return fail;
  }
}
