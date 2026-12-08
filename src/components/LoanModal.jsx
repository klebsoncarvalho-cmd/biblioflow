import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeftRight, X, AlertTriangle } from 'lucide-react';
import { toISODate, addDays } from '../utils/formatters';

export function LoanModal({ isOpen, preselectedCopyId, books, copies, readers, onClose, onCreateLoan }) {
  const availableCopies = useMemo(
    () => copies.filter((c) => c.status === 'Disponível'),
    [copies]
  );
  const activeReaders = useMemo(() => readers.filter((r) => r.active !== false), [readers]);

  const [copyId, setCopyId] = useState('');
  const [userId, setUserId] = useState('');
  const [loanDate, setLoanDate] = useState(toISODate(new Date()));
  const [dueDate, setDueDate] = useState(addDays(new Date(), 14));
  const [presetDays, setPresetDays] = useState(14);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setError('');
      const todayISO = toISODate(new Date());
      setLoanDate(todayISO);
      setPresetDays(14);
      setDueDate(addDays(todayISO, 14));
      setCopyId(preselectedCopyId || availableCopies[0]?.id || '');
      setUserId(activeReaders[0]?.id || '');
    }
  }, [isOpen, preselectedCopyId, availableCopies, activeReaders]);

  if (!isOpen) return null;

  const applyPreset = (days) => {
    setPresetDays(days);
    setDueDate(addDays(loanDate || toISODate(new Date()), days));
  };

  const handleLoanDateChange = (newDate) => {
    setLoanDate(newDate);
    if (presetDays) {
      setDueDate(addDays(newDate, presetDays));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!copyId) {
      setError('Selecione um exemplar disponível.');
      return;
    }
    if (!userId) {
      setError('Selecione um usuário cadastrado.');
      return;
    }
    if (!loanDate || !dueDate || dueDate < loanDate) {
      setError('A data prevista de devolução deve ser igual ou posterior à data de retirada.');
      return;
    }
    const chosenCopy = copies.find((c) => c.id === copyId);
    if (!chosenCopy) {
      setError('Exemplar não encontrado.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreateLoan({
        copyId,
        bookId: chosenCopy.bookId,
        userId,
        loanDate,
        dueDate,
      });
    } catch (err) {
      setError(err?.message || 'Não foi possível registrar o empréstimo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-lg w-full overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#F59E0B] flex items-center justify-center">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Registrar Novo Empréstimo</h3>
              <p className="text-xs text-slate-500">Vincule um exemplar disponível a um leitor</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {availableCopies.length === 0 ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              Não há exemplares com status <strong>Disponível</strong> no momento.
            </div>
          ) : activeReaders.length === 0 ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              Cadastre pelo menos um <strong>Usuário</strong> ativo na tela de Usuários antes de registrar um empréstimo.
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Exemplar Disponível <span className="text-rose-500">*</span>
                </label>
                <select
                  value={copyId}
                  onChange={(e) => setCopyId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E2E8F0] bg-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                >
                  {availableCopies.map((cp) => {
                    const bk = books.find((b) => b.id === cp.bookId);
                    return (
                      <option key={cp.id} value={cp.id}>
                        {cp.code} — {bk?.title || 'Obra'}
                        {cp.copyNumber
                          ? ` (Ex. ${cp.copyNumber}${cp.volume ? ` • ${cp.volume}` : ''})`
                          : cp.volume
                          ? ` (${cp.volume})`
                          : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Usuário <span className="text-rose-500">*</span>
                </label>
                <select
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E2E8F0] bg-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                >
                  {activeReaders.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                      {r.email ? ` — ${r.email}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Data de Retirada
                  </label>
                  <input
                    type="date"
                    required
                    value={loanDate}
                    onChange={(e) => handleLoanDateChange(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Devolução Prevista
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => {
                      setPresetDays(0);
                      setDueDate(e.target.value);
                    }}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-medium">Prazo rápido:</span>
                <button
                  type="button"
                  onClick={() => applyPreset(7)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                    presetDays === 7
                      ? 'bg-indigo-50 text-[#6366F1] border-indigo-200'
                      : 'bg-slate-50 text-slate-600 border-[#E2E8F0] hover:bg-slate-100'
                  }`}
                >
                  7 dias
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(14)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                    presetDays === 14
                      ? 'bg-indigo-50 text-[#6366F1] border-indigo-200'
                      : 'bg-slate-50 text-slate-600 border-[#E2E8F0] hover:bg-slate-100'
                  }`}
                >
                  14 dias
                </button>
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={availableCopies.length === 0 || activeReaders.length === 0 || submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#6366F1] hover:bg-indigo-600 disabled:opacity-50 rounded-xl shadow-sm transition-colors"
            >
              {submitting ? 'Registrando...' : 'Confirmar Empréstimo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
