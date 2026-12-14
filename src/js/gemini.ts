import { GoogleGenerativeAI } from '@google/generative-ai';
import { Question, Topic, Track } from '../types';

const PREFERRED_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];

function getApiKey(): string {
  return (
    localStorage.getItem('duonerd_gemini_key') ||
    import.meta.env.VITE_GEMINI_API_KEY ||
    ''
  ).trim();
}

export function hasGeminiKey(): boolean {
  return Boolean(getApiKey());
}

export function saveManualGeminiKey(key: string) {
  localStorage.setItem('duonerd_gemini_key', key.trim());
}

async function generateWithFallback(
  apiKey: string,
  parts: Array<string | { inlineData: { mimeType: string; data: string } }>,
  asJson = true
): Promise<string> {
  const genAI = new GoogleGenerativeAI(apiKey);
  let lastError: unknown = null;

  for (const modelName of PREFERRED_MODELS) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        ...(asJson
          ? {
              generationConfig: {
                responseMimeType: 'application/json'
              }
            }
          : {})
      });
      const result = await model.generateContent(parts);
      return result.response.text();
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Falha ao comunicar com os modelos Gemini.');
}

export interface MaterialInput {
  titleHint?: string;
  textContent?: string;
  fileData?: {
    mimeType: string;
    base64: string;
    fileName: string;
  };
  createdBy: string;
  existingTrack?: Track;
}

export async function generateStudyTrack(input: MaterialInput): Promise<Track> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error(
      'Chave da API do Gemini não configurada. Adicione nas Configurações (ícone de engrenagem) ou nos Secrets do GitHub.'
    );
  }

  const isAppend = Boolean(input.existingTrack);
  const existingTopicsList = input.existingTrack
    ? input.existingTrack.topics.map((t) => t.title).join(', ')
    : '';

  const systemPrompt = `Você é o motor pedagógico do aplicativo DuoNerd.
Analise o material de estudo enviado (texto, PDF, imagem ou áudio transcrito) e gere conteúdo de aprendizado ativo em Português do Brasil.
${
  isAppend
    ? `ATENÇÃO: Este material está sendo ADICIONADO à trilha existente "${input.existingTrack?.title}", que já possui os tópicos: [${existingTopicsList}]. Crie NOVOS tópicos complementares e NOVAS questões que ainda não foram cobertas.`
    : ''
}
Retorne EXCLUSIVAMENTE um JSON válido com esta estrutura exata:
{
  "title": "Título curto e claro da trilha",
  "summary": "Resumo didático e bem estruturado em tópicos curtos (use quebras de linha e marcadores •) cobrindo os pontos essenciais deste material.",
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
- Crie entre 8 e 14 questões variadas cobrindo todos os tópicos (maioria "multiple_choice", algumas "fill_blank" e 1 ou 2 "open_ended").
- Em "multiple_choice", "correctAnswer" DEVE ser idêntico a uma das 4 strings de "options".`;

  const parts: Array<string | { inlineData: { mimeType: string; data: string } }> = [
    systemPrompt
  ];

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

  const rawText = await generateWithFallback(apiKey, parts, true);
  const parsed = JSON.parse(rawText);
  const batchPrefix = Date.now().toString(36);

  const newTopics: Topic[] = (parsed.topics || []).map(
    (t: { id: string; title: string }, idx: number) => {
      const mappedId = `${batchPrefix}_${t.id || `t${idx + 1}`}`;
      const count = (parsed.questions || []).filter(
        (q: { topicId: string }) => q.topicId === t.id
      ).length;
      return {
        id: mappedId,
        title: t.title || `Tópico ${idx + 1}`,
        conceptCount: count
      };
    }
  );

  const topicIdMap = new Map<string, string>();
  (parsed.topics || []).forEach((t: { id: string }, idx: number) => {
    if (t.id && newTopics[idx]) {
      topicIdMap.set(t.id, newTopics[idx].id);
    }
  });

  const newQuestions: Question[] = (parsed.questions || []).map(
    (q: Question, idx: number) => ({
      id: `${batchPrefix}_${q.id || `q${idx + 1}`}`,
      topicId: topicIdMap.get(q.topicId) || (newTopics[0]?.id ?? 't1'),
      type: q.type || 'multiple_choice',
      prompt: q.prompt,
      options: q.options || [],
      correctAnswer: q.correctAnswer,
      explanation: q.explanation || '',
      status: 'desconhecido',
      correctCount: 0
    })
  );

  if (input.existingTrack) {
    const mergedSummary = [
      input.existingTrack.summary,
      parsed.summary ? `\n--- Novo Material Adicionado ---\n${parsed.summary}` : ''
    ]
      .filter(Boolean)
      .join('\n');

    return {
      ...input.existingTrack,
      summary: mergedSummary,
      sourcesCount: (input.existingTrack.sourcesCount || 1) + 1,
      topics: [...input.existingTrack.topics, ...newTopics],
      questions: [...input.existingTrack.questions, ...newQuestions]
    };
  }

  return {
    id: `track_${Date.now()}`,
    title: parsed.title || input.titleHint || 'Nova Trilha de Estudo',
    summary: parsed.summary || '',
    sourcesCount: 1,
    createdAt: Date.now(),
    createdBy: input.createdBy,
    topics: newTopics,
    questions: newQuestions
  };
}

export async function generateTrackSummary(track: Track): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('Configure sua chave da API do Gemini nas Configurações para gerar o resumo.');
  }

  const conceptsText = track.questions
    .map((q) => `- Pergunta: ${q.prompt} | Resposta: ${q.correctAnswer} (${q.explanation})`)
    .join('\n');

  const prompt = `Crie um Resumo Inteligente de revisão rápida em Português do Brasil para a trilha "${track.title}".
Organize por tópicos usando marcadores (•), destacando conceitos-chave, regras práticas e dicas de memorização. Seja claro, direto e didático.

Base de conceitos da trilha:
${conceptsText}`;

  return await generateWithFallback(apiKey, [prompt], false);
}

export async function evaluateOpenAnswer(
  questionPrompt: string,
  expectedAnswer: string,
  userAnswer: string
): Promise<{ isCorrect: boolean; feedback: string }> {
  const apiKey = getApiKey();
  if (!apiKey) {
    const simpleMatch = userAnswer
      .trim()
      .toLowerCase()
      .includes(expectedAnswer.trim().toLowerCase().slice(0, 6));
    return {
      isCorrect: simpleMatch,
      feedback: simpleMatch ? 'Boa resposta!' : `Esperado: ${expectedAnswer}`
    };
  }

  try {
    const prompt = `Avalie semanticamente a resposta de um estudante (aceite sinônimos, ordem diferente de palavras e variações naturais, sem rigidez excessiva).
Pergunta: ${questionPrompt}
Resposta esperada: ${expectedAnswer}
Resposta do estudante: ${userAnswer}

Retorne JSON: { "isCorrect": true ou false, "feedback": "comentário curto e encorajador em português" }`;

    const resText = await generateWithFallback(apiKey, [prompt], true);
    return JSON.parse(resText);
  } catch {
    return {
      isCorrect: userAnswer.trim().length > 3,
      feedback: `Referência: ${expectedAnswer}`
    };
  }
}
