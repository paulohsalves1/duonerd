import React, { useState } from 'react';
import {
  User,
  Zap,
  Flame,
  Settings,
  Plus,
  FileText,
  Image as ImageIcon,
  Camera,
  Youtube,
  Mic,
  ChevronRight,
  X
} from 'lucide-react';

export default function App() {
  const [isNewTrackOpen, setIsNewTrackOpen] = useState(false);
  const [selectedSource, setSelectedSource] = useState<string | null>(null);

  const sources = [
    {
      id: 'document',
      title: 'Documento',
      subtitle: 'PDF, WORD, TXT',
      icon: <FileText className="w-6 h-6 text-sky-400" />
    },
    {
      id: 'photo',
      title: 'Foto',
      subtitle: 'SELECIONAR VÁRIAS',
      icon: <ImageIcon className="w-6 h-6 text-emerald-400" />
    },
    {
      id: 'camera',
      title: 'Câmera',
      subtitle: 'TIRAR FOTOS',
      icon: <Camera className="w-6 h-6 text-amber-400" />
    },
    {
      id: 'link',
      title: 'Site ou link do YouTube',
      subtitle: 'INSIRA QUALQUER URL DA WEB OU DO YOUTUBE',
      icon: <Youtube className="w-6 h-6 text-rose-500" />
    },
    {
      id: 'audio',
      title: 'Áudio',
      subtitle: 'ENVIE OU GRAVE UM ÁUDIO',
      icon: <Mic className="w-6 h-6 text-purple-400" />
    }
  ];

  return (
    <div className="min-h-screen bg-[#0D1318] text-white flex flex-col justify-between relative overflow-hidden">
      {/* Header Gamificado */}
      <header className="flex items-center justify-between px-4 py-3.5 border-b border-white/5 bg-[#0D1318]/90 backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-[#19232C] flex items-center justify-center border border-white/10">
            <User className="w-4 h-4 text-slate-400" />
          </div>
          <span className="font-semibold text-sm">Nv. 1</span>
        </div>

        <div className="flex items-center gap-1.5 text-sm font-semibold">
          <Zap className="w-4 h-4 text-[#F5B82E] fill-[#F5B82E]" />
          <span className="text-slate-200">0/500 XP</span>
        </div>

        <div className="flex items-center gap-1.5 text-sm font-semibold">
          <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
          <span>0</span>
        </div>

        <button className="p-1.5 text-slate-400 hover:text-white transition">
          <Settings className="w-5 h-5" />
        </button>
      </header>

      {/* Conteúdo Central (Estado Vazio Inicial) */}
      <main className="flex-1 flex flex-col items-center justify-end pb-10 px-6 text-center">
        <div className="max-w-xs space-y-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight leading-snug">
            Crie sua primeira trilha de aprendizado
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Envie qualquer documento, foto ou link e a IA transforma em um jogo de aprendizado interativo
          </p>
        </div>

        <div className="text-[#9BE529] animate-bounce mb-3 text-xs">▼</div>

        <button
          onClick={() => setIsNewTrackOpen(true)}
          className="w-14 h-14 rounded-full bg-[#9BE529] hover:bg-[#8cd41f] active:scale-95 text-[#0D1318] flex items-center justify-center shadow-[0_0_25px_rgba(155,229,41,0.45)] transition-all"
          aria-label="Criar nova trilha"
        >
          <Plus className="w-7 h-7 stroke-[2.5]" />
        </button>
      </main>

      {/* Bottom Sheet: Nova Trilha */}
      {isNewTrackOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-xs animate-fadeIn">
          <div
            className="flex-1"
            onClick={() => {
              setIsNewTrackOpen(false);
              setSelectedSource(null);
            }}
          />

          <div className="bg-[#161F27] rounded-t-3xl px-5 pt-3 pb-8 border-t border-white/10 shadow-2xl">
            <div className="w-10 h-1 bg-slate-600 rounded-full mx-auto mb-4" />

            <div className="flex items-center justify-between mb-5">
              <div className="w-6" />
              <h2 className="text-lg font-bold">Nova trilha</h2>
              <button
                onClick={() => setIsNewTrackOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {sources.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSelectedSource(item.title)}
                  className="w-full bg-[#1F2B36] hover:bg-[#263542] active:scale-[0.99] transition rounded-2xl p-4 flex items-center justify-between text-left border border-white/5"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#141D24] flex items-center justify-center shrink-0">
                      {item.icon}
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-white">{item.title}</div>
                      <div className="text-[11px] font-medium text-slate-400 tracking-wide mt-0.5">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-500" />
                </button>
              ))}
            </div>

            {selectedSource && (
              <div className="mt-4 p-3 rounded-xl bg-[#9BE529]/10 border border-[#9BE529]/30 text-xs text-[#9BE529] text-center">
                Módulo selecionado: <strong>{selectedSource}</strong> (conectaremos à IA no próximo passo!)
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
