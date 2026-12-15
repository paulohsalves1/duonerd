import React, { useState } from 'react';
import { ArrowLeft, Key, Check, LogOut, Mail, Webhook } from 'lucide-react';
import { UserId, UserStats } from '../types';
import { saveManualGeminiKey } from '../js/gemini';
import { logoutUser } from '../js/auth';

interface SettingsScreenProps {
  stats: UserStats;
  userEmail: string;
  activeUser: UserId;
  onSwitchUser?: (user: UserId) => void;
  onUpdateStats: (updated: UserStats) => void;
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  stats,
  userEmail,
  onUpdateStats,
  onBack
}) => {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('duonerd_gemini_key') || '');
  const [savedKey, setSavedKey] = useState(false);

  const [isabelaEmail, setIsabelaEmail] = useState(
    () => localStorage.getItem('duonerd_isabela_email') || ''
  );
  const [dudaEmail, setDudaEmail] = useState(
    () => localStorage.getItem('duonerd_duda_email') || ''
  );
  const [savedEmails, setSavedEmails] = useState(false);

  const [webhookUrl, setWebhookUrl] = useState(
    () => localStorage.getItem('duonerd_routine_webhook') || ''
  );
  const [savedWebhook, setSavedWebhook] = useState(false);

  const handleSaveKey = () => {
    saveManualGeminiKey(apiKey);
    setSavedKey(true);
    setTimeout(() => setSavedKey(false), 2000);
  };

  const handleSaveEmails = () => {
    localStorage.setItem('duonerd_isabela_email', isabelaEmail.trim());
    localStorage.setItem('duonerd_duda_email', dudaEmail.trim());
    setSavedEmails(true);
    setTimeout(() => setSavedEmails(false), 2000);
  };

  const handleSaveWebhook = () => {
    localStorage.setItem('duonerd_routine_webhook', webhookUrl.trim());
    setSavedWebhook(true);
    setTimeout(() => setSavedWebhook(false), 2000);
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
            <div className="text-[11px] text-slate-400">Conectado como ({stats.name})</div>
            <div className="text-sm font-bold text-white">{userEmail || stats.name}</div>
          </div>
          <button
            onClick={() => logoutUser()}
            className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 font-bold text-xs flex items-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5"
