import React, { useState } from 'react';
import { ArrowLeft, Key, Check, Users, LogOut, Mail } from 'lucide-react';
import { UserId, UserStats } from '../types';
import { saveManualGeminiKey } from '../js/gemini';
import { logoutUser } from '../js/auth';

interface SettingsScreenProps {
  stats: UserStats;
  userEmail: string;
  activeUser: UserId;
  onSwitchUser: (user: UserId) => void;
  onUpdateStats: (updated: UserStats) => void;
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  stats,
  userEmail,
  activeUser,
  onSwitchUser,
  onUpdateStats,
  onBack
}) => {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('duonerd_gemini_key') || '');
  const [savedKey, setSavedKey] = useState(false);
  const [isabelaEmail, setIsabelaEmail] = useState(
    () => localStorage.getItem('duonerd_isabela_email') || ''
  );
  const [savedEmail, setSavedEmail] = useState(false);

  const handleSaveKey = () => {
    saveManualGeminiKey(apiKey);
    setSavedKey(true);
    setTimeout(() => setSavedKey(false), 2000);
  };

  const handleSaveIsabelaEmail = () => {
    localStorage.setItem('duonerd_isabela_email', isabelaEmail.trim());
    setSavedEmail(true);
    setTimeout(() => setSavedEmail(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#0D1318] text-white max-w-lg mx-auto w-full flex flex-col">
      <header className="flex items-center gap-3 px-4 py-4 border-b border-white/5">
        <button onClick={onBack} className="p-1.5 text-slate-300 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-lg">Configurações</h1>
      </header>

      <div className="p-4 space-y-6 pb-10 overflow-y-auto">
        {/* Conta Autenticada */}
        <section className="bg-[#19232C] rounded-2xl p-4 border border-white/5 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400">Conectado como</div>
            <div className="text-sm font-bold text-white">{userEmail || stats.name}</div>
          </div>
          <button
            onClick={() => logoutUser()}
            className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 font-bold text-xs flex items-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair
          </button>
        </section>

        {/* Seletor da Dupla: Paulo e Isabela */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" /> Perfil Ativo (DuoNerd)
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onSwitchUser('paulo')}
              className={`p-3.5 rounded-2xl border font-semibold text-sm transition ${
                activeUser === 'paulo'
                  ? 'bg-[#9BE529]/15 border-[#9BE529] text-[#9BE529]'
                  : 'bg-[#19232C] border-white/5 text-slate-300'
              }`}
            >
              Paulo
            </button>
            <button
              onClick={() => onSwitchUser('isabela')}
              className={`p-3.5 rounded-2xl border font-semibold text-sm transition ${
                activeUser === 'isabela'
                  ? 'bg-[#9BE529]/15 border-[#9BE529] text-[#9BE529]'
                  : 'bg-[#19232C] border-white/5 text-slate-300'
              }`}
            >
              Isabela
            </button>
          </div>
        </section>

        {/* Vincular e-mail da Isabela */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5" /> Identificação Automática de E-mail
          </h2>
          <div className="bg-[#19232C] rounded-2xl p-4 border border-white/5 space-y-3">
            <p className="text-xs text-slate-400 leading-relaxed">
              Informe o e-mail de login da Isabela para selecionar o perfil dela automaticamente ao entrar:
            </p>
            <input
              type="email"
              value={isabelaEmail}
              onChange={(e) => setIsabelaEmail(e.target.value)}
              placeholder="email-da-isabela@gmail.com"
              className="w-full bg-[#0D1318] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#9BE529]"
            />
            <button
              onClick={handleSaveIsabelaEmail}
              className="w-full py-2.5 rounded-xl bg-[#222F3B] hover:bg-[#2C3C4B] text-white font-bold text-xs flex items-center justify-center gap-1.5"
            >
              {savedEmail ? (
                <>
                  <Check className="w-4 h-4 text-[#9BE529]" /> E-mail vinculado!
                </>
              ) : (
                'Vincular E-mail da Isabela'
              )}
            </button>
          </div>
        </section>

        {/* Preferências */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Geral</h2>
          <div className="bg-[#19232C] rounded-2xl divide-y divide-white/5 border border-white/5">
            <div className="flex items-center justify-between p-4">
              <span className="text-sm font-medium">Efeitos sonoros</span>
              <button
                onClick={() => onUpdateStats({ ...stats, soundEnabled: !stats.soundEnabled })}
                className={`w-12 h-6 rounded-full transition p-0.5 ${
                  stats.soundEnabled ? 'bg-[#9BE529]' : 'bg-slate-600'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    stats.soundEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between p-4">
              <span className="text-sm font-medium">Modo claro</span>
              <button
                onClick={() => onUpdateStats({ ...stats, lightMode: !stats.lightMode })}
                className={`w-12 h-6 rounded-full transition p-0.5 ${
                  stats.lightMode ? 'bg-[#9BE529]' : 'bg-slate-600'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    stats.lightMode ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between p-4">
              <span className="text-sm font-medium">Feedback tátil (vibração)</span>
              <button
                onClick={() => onUpdateStats({ ...stats, hapticsEnabled: !stats.hapticsEnabled })}
                className={`w-12 h-6 rounded-full transition p-0.5 ${
                  stats.hapticsEnabled ? 'bg-[#9BE529]' : 'bg-slate-600'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    stats.hapticsEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Chave da API Gemini */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Key className="w-3.5 h-3.5" /> Chave da API Gemini (IA)
          </h2>
          <div className="bg-[#19232C] rounded-2xl p-4 border border-white/5 space-y-3">
            <p className="text-xs text-slate-400 leading-relaxed">
              Caso não tenha configurado nos Secrets do GitHub, cole sua chave gratuita do Google AI Studio aqui:
            </p>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full bg-[#0D1318] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#9BE529]"
            />
            <button
              onClick={handleSaveKey}
              className="w-full py-2.5 rounded-xl bg-[#9BE529] text-[#0D1318] font-bold text-xs flex items-center justify-center gap-1.5"
            >
              {savedKey ? (
                <>
                  <Check className="w-4 h-4" /> Chave salva!
                </>
              ) : (
                'Salvar Chave'
              )}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
