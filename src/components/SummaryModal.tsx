import React, { useState } from 'react';
import { X, Sparkles, Loader2, RefreshCw, BookOpen } from 'lucide-react';
import { Track } from '../types';
import { generateTrackSummary } from '../js/gemini';

interface SummaryModalProps {
  isOpen: boolean;
  track: Track;
  onClose: () => void;
  onSummaryUpdated: (updatedTrack: Track) => void;
}

export const SummaryModal: React.FC<SummaryModalProps> = ({
  isOpen,
  track,
  onClose,
  onSummaryUpdated
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    try {
      setLoading(true);
      setError(null);
      const summaryText = await generateTrackSummary(track);
      onSummaryUpdated({ ...track, summary: summaryText });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar resumo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/80 backdrop-blur-xs">
      <div className="flex-1" onClick={!loading ? onClose : undefined} />

      <div className="bg-[#161F27] rounded-t-3xl px-5 pt-3 pb-8 border-t border-white/10 shadow-2xl max-w-lg w-full mx-auto max-h-[85vh] flex flex-col">
        <div className="w-10 h-1 bg-slate-600 rounded-full mx-auto mb-4 shrink-0" />

        <div className="flex items-center justify-between mb-4 shrink-0">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#29B6F6]" />
            <h2 className="text-base font-bold">Resumo Inteligente</h2>
          </div>
          <div className="flex items-center gap-1">
            {track.summary && !loading && (
              <button
                onClick={handleGenerate}
                title="Regenerar resumo"
                className="p-1.5 text-slate-400 hover:text-[#9BE529] transition"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              disabled={loading}
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-1 space-y-4">
          {loading ? (
            <div className="py-12 flex flex-col items-center text-center space-y-3">
              <Loader2 className="w-8 h-8 text-[#29B6F6] animate-spin" />
              <p className="text-sm font-semibold">Sintetizando os pontos-chave...</p>
              <p className="text-xs text-slate-400">
                A IA está organizando os tópicos para você revisar rápido.
              </p>
            </div>
          ) : track.summary ? (
            <div className="bg-[#19232C] border border-white/5 rounded-2xl p-4 text-sm text-slate-200 leading-relaxed whitespace-pre-line">
              {track.summary}
            </div>
          ) : (
            <div className="py-8 text-center space-y-4">
              <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                Esta trilha ainda não tem um resumo salvo. Gere agora um guia rápido com os conceitos essenciais antes de jogar!
              </p>
              <button
                onClick={handleGenerate}
                className="px-5 py-3 rounded-2xl bg-[#29B6F6] text-[#0D1318] font-extrabold text-xs inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                GERAR RESUMO COM IA
              </button>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
