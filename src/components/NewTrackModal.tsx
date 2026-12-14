import React, { useRef, useState } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Camera,
  Youtube,
  Type,
  Mic,
  Upload,
  Square,
  ChevronRight,
  X,
  Loader2,
  Sparkles
} from 'lucide-react';
import { Camera as CapCamera, CameraResultType, CameraSource } from '@capacitor/camera';
import { generateStudyTrack } from '../js/gemini';
import { Track } from '../types';

interface NewTrackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTrackCreated: (track: Track) => void;
  currentUser: string;
  existingTrack?: Track;
}

export const NewTrackModal: React.FC<NewTrackModalProps> = ({
  isOpen,
  onClose,
  onTrackCreated,
  currentUser,
  existingTrack
}) => {
  const [mode, setMode] = useState<'menu' | 'text' | 'link' | 'audio'>('menu');
  const [textInput, setTextInput] = useState('');
  const [linkInput, setLinkInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Gravação de áudio
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const docInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const resetAndClose = () => {
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
    }
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRecording(false);
    setRecordSeconds(0);
    setMode('menu');
    setTextInput('');
    setLinkInput('');
    setError(null);
    setLoading(false);
    onClose();
  };

  const blobToBase64 = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = reader.result as string;
        resolve(res.split(',')[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setLoading(true);
      setError(null);
      setStatusMsg(
        existingTrack
          ? `Incorporando "${file.name}" à trilha atual...`
          : `Lendo "${file.name}" e montando questões e resumo com IA...`
      );
      const base64 = await blobToBase64(file);
      const track = await generateStudyTrack({
        titleHint: file.name.replace(/\.[^/.]+$/, ''),
        fileData: {
          mimeType: file.type || 'application/pdf',
          base64,
          fileName: file.name
        },
        createdBy: currentUser,
        existingTrack
      });
      onTrackCreated(track);
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar arquivo.');
    } finally {
      setLoading(false);
    }
  };

  const handleTakePhoto = async () => {
    try {
      const photo = await CapCamera.getPhoto({
        quality: 80,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera
      });

      if (!photo.base64String) return;

      setLoading(true);
      setError(null);
      setStatusMsg('Analisando foto do caderno/livro com IA...');
      const track = await generateStudyTrack({
        titleHint: 'Anotações da Câmera',
        fileData: {
          mimeType: `image/${photo.format || 'jpeg'}`,
          base64: photo.base64String,
          fileName: 'camera.jpg'
        },
        createdBy: currentUser,
        existingTrack
      });
      onTrackCreated(track);
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível abrir a câmera.');
      setLoading(false);
    }
  };

  const handleStartRecording = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (audioBlob.size < 500) return;

        try {
          setLoading(true);
          setStatusMsg('Ouvindo sua gravação e gerando questões com IA...');
          const base64 = await blobToBase64(audioBlob);
          const track = await generateStudyTrack({
            titleHint: 'Resumo Gravado em Áudio',
            fileData: {
              mimeType: 'audio/webm',
              base64,
              fileName: 'gravacao.webm'
            },
            createdBy: currentUser,
            existingTrack
          });
          onTrackCreated(track);
          resetAndClose();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Erro ao processar gravação.');
          setLoading(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError('Permissão de microfone negada ou indisponível neste dispositivo.');
    }
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    mediaRecorderRef.current?.stop();
  };

  const handleGenerateFromText = async () => {
    if (!textInput.trim()) return;
    try {
      setLoading(true);
      setError(null);
      setStatusMsg(
        existingTrack
          ? 'Adicionando novos conceitos à trilha...'
          : 'Extraindo conceitos, resumo e flashcards...'
      );
      const track = await generateStudyTrack({
        textContent: textInput,
        createdBy: currentUser,
        existingTrack
      });
      onTrackCreated(track);
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar trilha.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFromLink = async () => {
    if (!linkInput.trim()) return;
    try {
      setLoading(true);
      setError(null);
      setStatusMsg('Analisando conteúdo do link/assunto com IA...');
      const track = await generateStudyTrack({
        textContent: `Crie conteúdo de estudo completo baseado nesta URL/assunto: ${linkInput.trim()}`,
        createdBy: currentUser,
        existingTrack
      });
      onTrackCreated(track);
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/75 backdrop-blur-xs">
      <div className="flex-1" onClick={!loading && !isRecording ? resetAndClose : undefined} />

      <div className="bg-[#161F27] rounded-t-3xl px-5 pt-3 pb-8 border-t border-white/10 shadow-2xl max-w-lg w-full mx-auto">
        <div className="w-10 h-1 bg-slate-600 rounded-full mx-auto mb-4" />

        <div className="flex items-center justify-between mb-5">
          {mode !== 'menu' && !loading && !isRecording ? (
            <button
              onClick={() => setMode('menu')}
              className="text-xs text-slate-400 hover:text-white"
            >
              ← Voltar
            </button>
          ) : (
            <div className="w-10" />
          )}
          <h2 className="text-base font-bold text-center">
            {existingTrack ? 'Adicionar material à trilha' : 'Nova trilha'}
          </h2>
          <button
            onClick={resetAndClose}
            disabled={loading || isRecording}
            className="text-slate-400 hover:text-white p-1 disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <input
          ref={docInputRef}
          type="file"
          accept=".pdf,.txt,.md,.csv,application/pdf,text/plain"
          className="hidden"
          onChange={handleFileUpload}
        />
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileUpload}
        />
        <input
          ref={audioInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={handleFileUpload}
        />

        {loading ? (
          <div className="py-12 flex flex-col items-center text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#9BE529]/15 flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-[#9BE529] animate-spin" />
            </div>
            <div>
              <p className="font-semibold text-white">Processando com IA...</p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">{statusMsg}</p>
            </div>
          </div>
        ) : mode === 'menu' ? (
          <div className="space-y-2.5">
            <button
              onClick={() => docInputRef.current?.click()}
              className="w-full bg-[#1F2B36] hover:bg-[#263542] active:scale-[0.99] transition rounded-2xl p-3.5 flex items-center justify-between text-left border border-white/5"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#141D24] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-sky-400" />
                </div>
                <div>
                  <div className="font-semibold text-sm text-white">Documento</div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">
                    PDF, TXT, RESUMOS
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-500" />
            </button>

            <button
              onClick={() => photoInputRef.current?.click()}
              className="w-full bg-[#1F2B36] hover:bg-[#263542] active:scale-[0.99] transition rounded-2xl p-3.5 flex items-center justify-between text-left border border-white/5"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#141D24] flex items-center justify-center shrink-0">
                  <ImageIcon className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <div className="font-semibold text-sm text-white">Foto ou Print</div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">
                    GALERIA OU CAPTURA DE TELA
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-500" />
            </button>

            <button
              onClick={handleTakePhoto}
              className="w-full bg-[#1F2B36] hover:bg-[#263542] active:scale-[0.99] transition rounded-2xl p-3.5 flex items-center justify-between text-left border border-white/5"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#141D24] flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <div className="font-semibold text-sm text-white">Câmera</div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">
                    FOTOGRAFAR PÁGINA OU CADERNO
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-500" />
            </button>

            <button
              onClick={() => setMode('link')}
              className="w-full bg-[#1F2B36] hover:bg-[#263542] active:scale-[0.99] transition rounded-2xl p-3.5 flex items-center justify-between text-left border border-white/5"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#141D24] flex items-center justify-center shrink-0">
                  <Youtube className="w-5 h-5 text-rose-500" />
                </div>
                <div>
                  <div className="font-semibold text-sm text-white">Site ou link do YouTube</div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">
                    INSIRA QUALQUER URL OU TEMA DE VÍDEO
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-500" />
            </button>

            <button
              onClick={() => setMode('audio')}
              className="w-full bg-[#1F2B36] hover:bg-[#263542] active:scale-[0.99] transition rounded-2xl p-3.5 flex items-center justify-between text-left border border-white/5"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#141D24] flex items-center justify-center shrink-0">
                  <Mic className="w-5 h-5 text-indigo-400" />
                </div>
                <div>
                  <div className="font-semibold text-sm text-white">Áudio ou Gravação</div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">
                    ENVIE UM ÁUDIO DE AULA OU GRAVE SUA VOZ
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-500" />
            </button>

            <button
              onClick={() => setMode('text')}
              className="w-full bg-[#1F2B36] hover:bg-[#263542] active:scale-[0.99] transition rounded-2xl p-3.5 flex items-center justify-between text-left border border-white/5"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#141D24] flex items-center justify-center shrink-0">
                  <Type className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <div className="font-semibold text-sm text-white">Colar Texto ou Resumo</div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">
                    IDEAL PARA ANOTAÇÕES RÁPIDAS NO PC
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-500" />
            </button>
          </div>
        ) : mode === 'audio' ? (
          <div className="space-y-4 py-2">
            {isRecording ? (
              <div className="bg-[#0D1318] border border-rose-500/40 rounded-2xl p-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-rose-500/20 flex items-center justify-center mx-auto animate-pulse">
                  <Mic className="w-7 h-7 text-rose-500" />
                </div>
                <div>
                  <div className="text-lg font-extrabold text-rose-400">
                    Gravando... {Math.floor(recordSeconds / 60)}:
                    {String(recordSeconds % 60).padStart(2, '0')}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Explique o assunto ou deixe captando a aula
                  </p>
                </div>
                <button
                  onClick={handleStopRecording}
                  className="w-full py-3.5 rounded-2xl bg-rose-500 text-white font-extrabold text-xs flex items-center justify-center gap-2"
                >
                  <Square className="w-4 h-4 fill-white" />
                  PARAR E GERAR TRILHA
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  onClick={handleStartRecording}
                  className="w-full py-4 rounded-2xl bg-indigo-500 hover:bg-indigo-400 text-white font-extrabold text-xs flex items-center justify-center gap-2"
                >
                  <Mic className="w-4 h-4" />
                  GRAVAR ÁUDIO PELO MICROFONE
                </button>

                <button
                  onClick={() => audioInputRef.current?.click()}
                  className="w-full py-4 rounded-2xl bg-[#222F3B] hover:bg-[#2B3B4A] text-slate-200 font-extrabold text-xs flex items-center justify-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  ENVIAR ARQUIVO DE ÁUDIO (MP3, M4A, OGG)
                </button>
              </div>
            )}
          </div>
        ) : mode === 'text' ? (
          <div className="space-y-4">
            <textarea
              rows={6}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Cole aqui o texto da aula, resumo ou matéria que Paulo e Isabela querem estudar..."
              className="w-full bg-[#0D1318] border border-white/10 rounded-2xl p-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9BE529]"
            />
            <button
              onClick={handleGenerateFromText}
              disabled={!textInput.trim()}
              className="w-full py-3.5 rounded-2xl bg-[#9BE529] text-[#0D1318] font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Sparkles className="w-4 h-4" />
              {existingTrack ? 'ADICIONAR À TRILHA' : 'GERAR TRILHA COM IA'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <input
              type="url"
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              placeholder="https://youtube.com/... ou link do artigo"
              className="w-full bg-[#0D1318] border border-white/10 rounded-2xl p-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9BE529]"
            />
            <button
              onClick={handleGenerateFromLink}
              disabled={!linkInput.trim()}
              className="w-full py-3.5 rounded-2xl bg-[#9BE529] text-[#0D1318] font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Sparkles className="w-4 h-4" />
              {existingTrack ? 'ADICIONAR À TRILHA' : 'GERAR TRILHA DO LINK'}
            </button>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300">
            {error}
          </div>
        )}
      </div>
    </div>
  );
};
