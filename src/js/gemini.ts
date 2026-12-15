import { GoogleGenerativeAI } from '@google/generative-ai';
import { Question, Topic, Track } from '../types';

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

export interface MaterialInput {
  titleHint?: string;
  textContent?: string;
  fileData?: {
    mimeType: string;
    base64: string;
    fileName: string;
  };
  createdBy: string;
  isKidsMode?: boolean;
}

export async function generateStudyTrack(input: MaterialInput): Promise<Track> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error(
      'Chave da API do Gemini não configurada. Adicione nas Configurações (ícone de engrenagem) ou nos Secrets do GitHub.'
    );
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      responseMimeType: 'application/json'
    }
  });

  const kidsInstruction = input.isKidsMode
    ? `
ATENÇÃO MODO INFANTIL (DUDA): Adapte a linguagem para uma criança de 7 a 10 anos! Use perguntas divertidas, encorajadoras, claras e objetivas (prefira "multiple_choice" com 4 opções bem distintas e 1 ou 2 "fill_blank" simples). Evite jargões difíceis.`
    : '';

  const systemPrompt = `Você é o motor pedagógico do aplicativo DuoNerd.
Analise o material de estudo enviado (pode ser texto, PDF, imagem ou gravação de áudio) e gere uma trilha estruturada de aprendizado ativo em Português do Brasil.${kidsInstruction}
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

  const parts: Array<string | { inlineData: { mimeType: string; data: string } }> = [
    systemPrompt
  ];

  if (input.textContent) {
    parts.push(`Material de estudo:
${input.textContent}`);
  }

  if (input.fileData) {
    parts.push({
      inlineData: {
        mimeType: input.fileData.mimeType,
        data: input.fileData.base64
      }
    });
  }

  const result = await model.generateContent(parts);
  const rawText = result.response.text();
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

  return {
    id: `track_${Date.now()}`,
    title: parsed.title || input.titleHint || 'Nova Trilha de Estudo',
    summary: parsed.summary || '',
    createdAt: Date.now(),
    createdBy: input.createdBy,
    isKidsTrack: Boolean(input.isKidsMode),
    topics,
    questions
  };
}

export async function generateTrackSummary(track: Track): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return track.questions.map((q) => `• ${q.prompt} → ${q.correctAnswer}`).join('\n')
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-3.5-flash-lite' });
  const content = track.questions
    .map((q) => `Pergunta: ${q.prompt} | Resposta: ${q.correctAnswer} | Nota: ${q.explanation}`)
    .join('\n')

  const res = await model.generateContent(
    `Crie um resumo didático, organizado em tópicos curtos e claros em Português, cobrindo todos estes conceitos da trilha "${track.title}":

${content}`
  );
  return res.response.text();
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
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: { responseMimeType: 'application/json' }
    });

    const prompt = `Avalie semanticamente a resposta de um estudante (aceite sinônimos, ordem diferente de palavras e variações naturais, sem rigidez excessiva).
Pergunta: ${questionPrompt}
Resposta esperada: ${expectedAnswer}
Resposta do estudante: ${userAnswer}

Retorne JSON: { "isCorrect": true ou false, "feedback": "comentário curto e encorajador em português" }`;

    const res = await model.generateContent(prompt);
    return JSON.parse(res.response.text());
  } catch {
    return {
      isCorrect: userAnswer.trim().length > 3,
      feedback: `Referência: ${expectedAnswer}`
    };
  }
}
