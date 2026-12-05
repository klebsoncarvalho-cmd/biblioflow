import React, { useState, useMemo } from 'react';
import { Plus, Search, X, BookOpen, ArrowLeftRight, Check, AlertTriangle, Clock, RotateCcw } from 'lucide-react';
import { getOverdueDays, formatDateBR, matchesMultiTermSearch } from '../utils/formatters';

export function LoansView({
  currentUser,
  books,
  copies,
  loans,
  users,
  onOpenNewLoan,
  onReturnLoan,
  onSelectBook,
}) {
  const isStaff = currentUser.role === 'admin';
  const [activeTab, setActiveTab] = useState('active');
  const [search, setSearch] = useState('');

  const scopedLoans = useMemo(
    () => (isStaff ? loans : loans.filter((l) => l.userId === currentUser.id)),
    [loans, isStaff, currentUser]
  );

  const activeLoans = useMemo(
    () => scopedLoans.filter((l) => l.status === 'active'),
    [scopedLoans]
  );
  const overdueLoans = useMemo(
    () => activeLoans.filter((l) => getOverdueDays(l.dueDate) > 0),
    [activeLoans]
  );
  const historyLoans = useMemo(
    () => scopedLoans.filter((l) => l.status === 'returned'),
    [scopedLoans]
  );

  const hasSearch = search.trim().length > 0;

  // Busca direta de títulos e exemplares do acervo na tela da frente (maiúsculas/minúsculas, com ou sem acento, múltiplos campos)
  const matchingCatalogBooks = useMemo(() => {
    if (!hasSearch) return [];
    return books.filter((bk) => {
      const bkCopies = copies.filter((c) => c.bookId === bk.id);
      return matchesMultiTermSearch(search, [
        bk.title,
        bk.subtitle,
        ...(bk.authors || []),
        bk.isbn,
        bk.publisher,
        bk.year,
        ...(bk.keywords || []),
        bk.defaultLocation,
        ...bkCopies.flatMap((c) => [c.code, c.location]),
      ]);
    });
  }, [hasSearch, search, books, copies]);

  // Quando há busca digitada, pesquisa em TODAS as abas (Ativos, Atrasados e Histórico) simultaneamente
  const displayedLoans = useMemo(() => {
    const base = hasSearch
      ? scopedLoans
      : activeTab === 'active'
      ? activeLoans
      : activeTab === 'overdue'
      ? overdueLoans
      : historyLoans;
    if (!hasSearch) return base;
    return base.filter((l) => {
      const bk = books.find((b) => b.id === l.bookId);
      const cp = copies.find((c) => c.id === l.copyId);
      const usr = users.find((u) => u.id === l.userId);
      return matchesMultiTermSearch(search, [
        bk?.title,
        bk?.subtitle,
        ...(bk?.authors || []),
        bk?.isbn,
        ...(bk?.keywords || []),
        cp?.code,
        cp?.location,
        usr?.name,
        usr?.username,
        usr?.email,
      ]);
    });
  }, [hasSearch, scopedLoans, activeTab, activeLoans, overdueLoans, historyLoans, search, books, copies, users]);

  const tabs = [
    { id: 'active', label: 'Empréstimos Ativos', count: activeLoans.length, tone: 'indigo' },
    { id: 'overdue', label: 'Atrasados', count: overdueLoans.length, tone: 'rose' },
    { id: 'history', label: 'Histórico de Devoluções', count: historyLoans.length, tone: 'slate' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {isStaff ? 'Gestão de Empréstimos' : 'Meus Empréstimos'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isStaff
              ? 'Controle de circulação, prazos de devolução e alertas de atraso.'
              : 'Acompanhe os livros emprestados em seu nome e seu histórico.'}
          </p>
        </div>
        {isStaff && (
          <button
            onClick={() => onOpenNewLoan(null)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6366F1] hover:bg-indigo-600 rounded-xl shadow-sm shadow-indigo-500/20 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Novo Empréstimo
          </button>
        )}
      </div>

      {/* Abas + Busca */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                  active
                    ? t.tone === 'rose'
                      ? 'bg-[#EF4444] text-white border-[#EF4444] shadow-sm'
                      : 'bg-[#6366F1] text-white border-[#6366F1] shadow-sm'
                    : 'bg-white text-slate-600 border-[#E2E8F0] hover:bg-slate-50'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] ${
                    active
                      ? 'bg-white/20 text-white'
                      : t.tone === 'rose' && t.count > 0
                      ? 'bg-rose-100 text-[#EF4444]'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar título, autor, ISBN, tombamento ou leitor..."
            className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-[#E2E8F0] bg-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
          />
          {hasSearch && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Limpar busca"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Resultados imediatos na tela da frente para títulos encontrados no acervo */}
      {hasSearch && (
        <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 bg-indigo-50/70 border-b border-indigo-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#6366F1]" />
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Títulos encontrados no acervo ({matchingCatalogBooks.length})
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">
              Busca flexível (maiúsculas/minúsculas e sem acento)
            </span>
          </div>

          {matchingCatalogBooks.length === 0 ? (
            <div className="px-5 py-4 text-xs text-slate-500">
              Nenhum título do acervo corresponde a <strong>"{search}"</strong>.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {matchingCatalogBooks.map((bk) => {
                const bkCopies = copies.filter((c) => c.bookId === bk.id);
                const availCopies = bkCopies.filter((c) => c.status === 'Disponível');
                return (
                  <div
                    key={bk.id}
                    className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onSelectBook(bk.id)}
                          className="text-sm font-bold text-slate-900 hover:text-[#6366F1] text-left"
                        >
                          {bk.title}
                        </button>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                            availCopies.length > 0
                              ? 'bg-emerald-50 text-[#10B981] border-emerald-200'
                              : 'bg-amber-50 text-[#F59E0B] border-amber-200'
                          }`}
                        >
                          {availCopies.length}/{bkCopies.length} disponíveis
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {bk.authors.join(', ')} • ISBN: {bk.isbn || '—'} • {bk.defaultLocation}
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {bkCopies.map((cp) => (
                          <span
                            key={cp.id}
                            className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md border ${
                              cp.status === 'Disponível'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : cp.status === 'Emprestado'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {cp.code} ({cp.status})
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectBook(bk.id)}
                        className="px-3.5 py-1.5 text-xs font-semibold text-[#6366F1] bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors"
                      >
                        Ver Ficha
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tabela de Empréstimos */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        {hasSearch && (
          <div className="px-5 py-3 bg-slate-50/90 border-b border-[#E2E8F0] flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">
              Empréstimos encontrados em todas as abas ({displayedLoans.length})
            </span>
            <button
              type="button"
              onClick={() => setSearch('')}
              className="text-xs font-semibold text-[#6366F1] hover:text-indigo-700"
            >
              Limpar filtro
            </button>
          </div>
        )}
        {displayedLoans.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <ArrowLeftRight className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">Nenhum registro nesta aba</p>
            <p className="text-xs text-slate-500 mt-1">
              Os empréstimos correspondentes aparecerão aqui automaticamente.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-[#E2E8F0] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Obra & Exemplar</th>
                  <th className="py-3.5 px-4">Leitor</th>
                  <th className="py-3.5 px-4">Retirada</th>
                  <th className="py-3.5 px-4">Previsão</th>
                  <th className="py-3.5 px-4">Situação</th>
                  {isStaff && <th className="py-3.5 px-5 text-right">Ação</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {displayedLoans.map((loan) => {
                  const book = books.find((b) => b.id === loan.bookId);
                  const copy = copies.find((c) => c.id === loan.copyId);
                  const borrower = users.find((u) => u.id === loan.userId);
                  const overdue =
                    loan.status === 'active'
                      ? getOverdueDays(loan.dueDate)
                      : getOverdueDays(loan.dueDate, loan.returnDate);

                  return (
                    <tr
                      key={loan.id}
                      className={`transition-colors ${
                        loan.status === 'active' && overdue > 0
                          ? 'bg-rose-50/40 hover:bg-rose-50/70'
                          : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-3.5 px-5">
                        <button
                          onClick={() => book && onSelectBook(book.id)}
                          className="font-bold text-slate-900 hover:text-[#6366F1] text-left block"
                        >
                          {book?.title || 'Obra removida'}
                        </button>
                        <span className="font-mono text-xs text-slate-500">
                          {copy?.code || '—'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs font-semibold text-slate-800">
                          {borrower?.name || 'Usuário'}
                        </p>
                        <p className="text-[11px] text-slate-500">{borrower?.email}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {formatDateBR(loan.loanDate)}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                        <span
                          className={
                            loan.status === 'active' && overdue > 0
                              ? 'text-[#EF4444]'
                              : 'text-slate-700'
                          }
                        >
                          {formatDateBR(loan.dueDate)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {loan.status === 'returned' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#10B981] border border-emerald-200">
                            <Check className="w-3 h-3" />
                            Devolvido em {formatDateBR(loan.returnDate)}
                          </span>
                        ) : overdue > 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-[#EF4444] border border-rose-200">
                            <AlertTriangle className="w-3 h-3" />
                            Atrasado ({overdue} {overdue === 1 ? 'dia' : 'dias'})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-[#F59E0B] border border-amber-200">
                            <Clock className="w-3 h-3" />
                            No prazo
                          </span>
                        )}
                      </td>
                      {isStaff && (
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          {loan.status === 'active' ? (
                            <button
                              onClick={() => onReturnLoan(loan.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#10B981] hover:bg-emerald-600 rounded-xl shadow-sm transition-colors"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Registrar Devolução
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Concluído</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

