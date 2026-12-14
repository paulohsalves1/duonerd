import React, { useState } from 'react';
import { Lock, Mail, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { loginWithEmail, resetUserPassword } from '../js/auth';

export const LoginScreen: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;

    try {
      setLoading(true);
      setError(null);
      setInfoMsg(null);
      await loginWithEmail(email, password);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setError('E-mail ou senha incorretos.');
      } else if (code === 'auth/too-many-requests') {
        setError('Muitas tentativas. Aguarde alguns minutos e tente novamente.');
      } else {
        setError(err instanceof Error ? err.message : 'Erro ao entrar.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    try {
      setError(null);
      setInfoMsg(null);
      await resetUserPassword(email);
      setInfoMsg('E-mail de redefinição de senha enviado! Verifique sua caixa de entrada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar o e-mail.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0D1318] text-white flex flex-col justify-center px-6 max-w-md mx-auto w-full">
      <div className="space-y-6">
        {/* Identidade Visual */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-3xl bg-[#9BE529]/15 border border-[#9BE529]/30 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(155,229,41,0.2)]">
            <ShieldCheck className="w-8 h-8 text-[#9BE529]" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Duo<span className="text-[#9BE529]">Nerd</span>
          </h1>
          <p className="text-xs text-slate-400">
            Acesso exclusivo • Paulo & Isabela
          </p>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="bg-[#19232C] border border-white/5 rounded-3xl p-5 space-y-4 shadow-xl">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">E-mail</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu-email@gmail.com"
                className="w-full bg-[#0D1318] border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[#9BE529]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300">Senha</label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-[11px] text-[#9BE529] hover:underline"
              >
                Esqueci a senha
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#0D1318] border border-white/10 rounded-xl pl-10 pr-10 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[#9BE529]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300">
              {error}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-[#9BE529]/15 border border-[#9BE529]/40 text-xs text-[#9BE529]">
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !email.trim() || !password}
            className="w-full py-3.5 rounded-2xl bg-[#9BE529] hover:bg-[#8cd41f] disabled:opacity-50 text-[#0D1318] font-extrabold text-sm tracking-wide flex items-center justify-center gap-2 transition"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                ENTRANDO...
              </>
            ) : (
              'ENTRAR NO DUONERD'
            )}
          </button>
        </form>

        <p className="text-[11px] text-center text-slate-500 leading-relaxed">
          Dados protegidos por autenticação Firebase. Apenas contas autorizadas podem ler ou gravar trilhas.
        </p>
      </div>
    </div>
  );
};
