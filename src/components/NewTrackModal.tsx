import React, { useRef, useState } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Camera,
  Youtube,
  Type,
  Mic,
  Square,
  Upload,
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
  isKidsMode?: boolean;
  modalTitle?: string;
}

export const NewTrackModal: React.FC<NewTrackModalProps> = ({
  isOpen,
  onClose,
  onTrackCreated,
  currentUser,
  isKidsMode = false,
  modalTitle = 'Nova trilha'
}) => {
  const [mode, setMode] = useState<'menu' | 'text' | 'link' | 'audio'>('menu');
  const [textInput, setTextInput] = useState('');
  const [linkInput, setLinkInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Gravação de áudio
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const cancelRecordingRef = useRef(false);

  const docInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const resetAndClose = () => {
    if (recording && mediaRecorderRef.current) {
      cancelRecordingRef.current = true;
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, fallbackMime = 'application/pdf') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      setLoading(true);
      setError(null);
      setStatusMsg(`Lendo "${file.name}" e montando questões com IA...`);
      const base64 = await blobToBase64(file);
      const track = await generateStudyTrack({
        titleHint: file.name.replace(/\.[^/.]+$/, ''),
        fileData: {
          mimeType: /\.(txt|md|csv)$/i.test(file.name) ? 'text/plain' : file.type || fallbackMime,
          base64,
          fileName: file.name
        },
        createdBy: currentUser,
        isKidsMode
      });
      onTrackCreated(track);
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar arquivo.');
    } finally {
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
        if (cancelRecordingRef.current) return;
        const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (audioBlob.size < 500) return;

        try {
          setLoading(true);
          setStatusMsg('Ouvindo sua gravação e criando trilha de estudos...');
          const base64 = await blobToBase64(audioBlob);
          const track = await generateStudyTrack({
            titleHint: 'Resumo Gravado por Voz',
            fileData: {
              mimeType: (audioBlob.type || 'audio/webm').split(';')[0],
              base64,
              fileName: 'gravacao.webm'
            },
            createdBy: currentUser,
            isKidsMode
          });
          onTrackCreated(track);
          resetAndClose();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Erro ao processar áudio.');
          setLoading(false);
        }
      };

      cancelRecordingRef.current = false;
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError('Não foi possível acessar o microfone. Verifique as permissões.');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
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
        isKidsMode
      });
      onTrackCreated(track);
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível abrir a câmera.');
      setLoading(false);
    }
  };

  const handleGenerateFromText = async () => {
    if (!textInput.trim()) return;
    try {
      setLoading(true);
      setError(null);
      setStatusMsg('Extraindo conceitos e criando sua trilha...');
      const track = await generateStudyTrack({
        textContent: textInput,
        createdBy: currentUser,
        isKidsMode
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
        url: linkInput.trim(),
        createdBy: currentUser,
        isKidsMode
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
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/75 backdrop-blur-sm">
      <div className="flex-1" onClick={!loading ? resetAndClose : undefined} />

      <div className="bg-[#161F27] rounded-t-3xl px-5 pt-3 pb-8 border-t border-white/10 shadow-2xl max-w-lg w-full mx-auto max-h-[90vh] overflow-y-auto">
        <div className="w-10 h-1 bg-slate-600 rounded-full mx-auto mb-4" />

        <div className="flex items-center justify-between mb-5">
          {mode !== 'menu' && !loading ? (
            <button
              onClick={() => setMode('menu')}
              className="text-xs text-slate-400 hover:text-white"
            >
              ← Voltar
            </button>
          ) : (
            <div className="w-10" />
          )}
          <h2 className="text-lg font-bold">
            {isKidsMode ? `${modalTitle} (Duda ⭐)` : modalTitle}
          </h2>
          <button
            onClick={resetAndClose}
            disabled={loading}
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
          onChange={(e) => handleFileUpload(e, 'application/pdf')}
        />
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileUpload(e, 'image/jpeg')}
        />
        <input
          ref={audioInputRef}
          type="file"
          accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm"
          className="hidden"
          onChange={(e) => handleFileUpload(e, 'audio/mp3')}
        />

        {loading ? (
          <div className="py-12 flex flex-col items-center text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#9BE529]/15 flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-[#9BE529] animate-spin" />
            </div>
            <div>
              <p className="font-semibold text-white">Gerando conteúdo com IA...</p>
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
              onClick={() => setMode('audio')}
              className="w-full bg-[#1F2B36] hover:bg-[#263542] active:scale-[0.99] transition rounded-2xl p-3.5 flex items-center justify-between text-left border border-white/5"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#141D24] flex items-center justify-center shrink-0">
                  <Mic className="w-5 h-5 text-[#9BE529]" />
                </div>
                <div>
                  <div className="font-semibold text-sm text-white">Áudio ou Gravação</div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">
                    GRAVAR VOZ OU ENVIAR MP3 / M4A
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
            <div className="bg-[#0D1318] border border-white/10 rounded-2xl p-5 text-center space-y-4">
              <p className="text-xs text-slate-300">
                Grave uma explicação da matéria em voz alta ou envie um arquivo de áudio de aula:
              </p>

              {!recording ? (
                <button
                  onClick={handleStartRecording}
                  className="w-full py-3.5 rounded-2xl bg-[#9BE529] text-[#0D1318] font-extrabold text-xs flex items-center justify-center gap-2"
                >
                  <Mic className="w-4 h-4" />
                  INICIAR GRAVAÇÃO DE VOZ
                </button>
              ) : (
                <button
                  onClick={handleStopRecording}
                  className="w-full py-3.5 rounded-2xl bg-rose-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 animate-pulse"
                >
                  <Square className="w-4 h-4 fill-white" />
                  PARAR E GERAR TRILHA
                </button>
              )}

              <div className="text-[11px] text-slate-500">ou</div>

              <button
                onClick={() => audioInputRef.current?.click()}
                disabled={recording}
                className="w-full py-3 rounded-2xl bg-[#19232C] hover:bg-[#222F3B] border border-white/10 text-xs font-bold text-slate-200 flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <Upload className="w-4 h-4 text-sky-400" />
                ENVIAR ARQUIVO DE ÁUDIO (.MP3, .M4A)
              </button>
            </div>
          </div>
        ) : mode === 'text' ? (
          <div className="space-y-4">
            <textarea
              rows={6}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Cole aqui o texto da aula, resumo ou matéria..."
              className="w-full bg-[#0D1318] border border-white/10 rounded-2xl p-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9BE529]"
            />
            <button
              onClick={handleGenerateFromText}
              disabled={!textInput.trim()}
              className="w-full py-3.5 rounded-2xl bg-[#9BE529] text-[#0D1318] font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Sparkles className="w-4 h-4" />
              GERAR COM IA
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
              GERAR DO LINK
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
