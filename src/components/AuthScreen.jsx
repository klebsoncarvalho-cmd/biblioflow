import React, { useState } from 'react';
import { Library, BookOpen, ArrowLeftRight, Shield, AlertTriangle, Lock, User } from 'lucide-react';

export function AuthScreen({ onLogin, externalError = '' }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await onLogin(identifier.trim(), password);
      if (!result.ok) setError(result.error);
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = error || externalError;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Lado Esquerdo - Identidade Visual */}
      <div className="lg:w-1/2 bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-600 text-white p-8 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-cyan-300/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2.5 bg-white/15 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/20">
            <div className="w-8 h-8 rounded-lg bg-white text-[#6366F1] flex items-center justify-center shadow-sm">
              <Library className="w-5 h-5" />
            </div>
            <span className="font-bold tracking-tight text-lg">BiblioFlow</span>
          </div>

          <h1 className="text-3xl lg:text-4xl font-extrabold mt-10 leading-tight tracking-tight">
            Gestão inteligente de acervo bibliográfico e circulação.
          </h1>
          <p className="text-indigo-100 mt-4 text-base leading-relaxed max-w-lg">
            Catalogação completa de obras e exemplares físicos, controle de empréstimos em tempo real e alertas automáticos de devolução em uma interface moderna.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 mt-10">
          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-4">
            <BookOpen className="w-5 h-5 text-cyan-200 mb-2" />
            <p className="text-sm font-semibold">Obras & Exemplares</p>
            <p className="text-xs text-indigo-100/90 mt-0.5">Tombamento único e CDD</p>
          </div>
          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-4">
            <ArrowLeftRight className="w-5 h-5 text-emerald-200 mb-2" />
            <p className="text-sm font-semibold">Circulação Ágil</p>
            <p className="text-xs text-indigo-100/90 mt-0.5">Devolução em 1 clique</p>
          </div>
          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-4">
            <Shield className="w-5 h-5 text-amber-200 mb-2" />
            <p className="text-sm font-semibold">Acesso Seguro</p>
            <p className="text-xs text-indigo-100/90 mt-0.5">Autenticação Firebase</p>
          </div>
        </div>
      </div>

      {/* Lado Direito - Somente Login de Administradores */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] shadow-xl shadow-slate-200/50 p-7 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-extrabold text-slate-900">Entrar no BiblioFlow</h2>
            <p className="text-xs text-slate-500 mt-1">
              Acesso exclusivo para Administradores autorizados.
            </p>
          </div>

          {displayError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{displayError}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Usuário ou E-mail
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Digite seu usuário ou e-mail"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Senha</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-[#6366F1] hover:bg-indigo-600 disabled:opacity-60 text-white font-semibold text-sm rounded-xl shadow-md shadow-indigo-500/20 transition-all"
            >
              {submitting ? 'Verificando acesso...' : 'Acessar Biblioteca'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
