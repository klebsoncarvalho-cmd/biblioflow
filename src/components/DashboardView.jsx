import React, { useMemo } from 'react';
import { BookOpen, BookCopy, ArrowLeftRight, AlertTriangle, Clock, CheckCircle2, RotateCcw } from 'lucide-react';
import { getOverdueDays, isDueToday, formatDateBR } from '../utils/formatters';

export function DashboardView({
  currentUser,
  books,
  copies,
  loans,
  users,
  onReturnLoan,
  onNavigate,
  onOpenNewLoan,
  onSelectBook,
}) {
  const isStaff = currentUser.role === 'admin';

  const visibleLoans = useMemo(
    () => (isStaff ? loans : loans.filter((l) => l.userId === currentUser.id)),
    [loans, isStaff, currentUser]
  );

  const activeLoans = useMemo(
    () => visibleLoans.filter((l) => l.status === 'active'),
    [visibleLoans]
  );

  const overdueLoans = useMemo(
    () => activeLoans.filter((l) => getOverdueDays(l.dueDate) > 0),
    [activeLoans]
  );

  const urgentLoans = useMemo(
    () =>
      activeLoans
        .filter((l) => getOverdueDays(l.dueDate) > 0 || isDueToday(l.dueDate))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [activeLoans]
  );

  const availableCopiesCount = useMemo(
    () => copies.filter((c) => c.status === 'Disponível').length,
    [copies]
  );

  const metrics = [
    {
      label: 'Total de Títulos',
      value: books.length,
      sub: 'Obras catalogadas',
      icon: BookOpen,
      bg: 'bg-indigo-50',
      text: 'text-[#6366F1]',
      ring: 'border-indigo-100',
    },
    {
      label: 'Total de Exemplares',
      value: copies.length,
      sub: `${availableCopiesCount} disponíveis agora`,
      icon: BookCopy,
      bg: 'bg-emerald-50',
      text: 'text-[#10B981]',
      ring: 'border-emerald-100',
    },
    {
      label: isStaff ? 'Empréstimos Ativos' : 'Meus Empréstimos',
      value: activeLoans.length,
      sub: 'Em circulação',
      icon: ArrowLeftRight,
      bg: 'bg-amber-50',
      text: 'text-[#F59E0B]',
      ring: 'border-amber-100',
    },
    {
      label: 'Empréstimos Atrasados',
      value: overdueLoans.length,
      sub: overdueLoans.length > 0 ? 'Requer atenção imediata' : 'Tudo em dia',
      icon: AlertTriangle,
      bg: 'bg-rose-50',
      text: 'text-[#EF4444]',
      ring: 'border-rose-100',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Olá, {currentUser.name.split(' ')[0]}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Visão geral em tempo real do acervo e da circulação da biblioteca.
        </p>
      </div>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.label}
              className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {m.label}
                  </p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2">{m.value}</p>
                </div>
                <div className={`w-11 h-11 rounded-xl ${m.bg} ${m.text} border ${m.ring} flex items-center justify-center`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-3 font-medium">{m.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Painel Inferior: Devoluções Pendentes/Atrasadas + Destaques do Acervo */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-[#EF4444] flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Devoluções Pendentes (Hoje & Atrasadas)
                </h2>
                <p className="text-xs text-slate-500">
                  Acompanhamento prioritário de prazos vencidos
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('loans')}
              className="text-xs font-semibold text-[#6366F1] hover:text-indigo-700"
            >
              Ver todos →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {urgentLoans.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#10B981] flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-slate-800">
                  Nenhuma devolução atrasada ou vencendo hoje!
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Todos os empréstimos ativos estão dentro do prazo regular.
                </p>
              </div>
            ) : (
              urgentLoans.map((loan) => {
                const book = books.find((b) => b.id === loan.bookId);
                const copy = copies.find((c) => c.id === loan.copyId);
                const borrower = users.find((u) => u.id === loan.userId);
                const overdue = getOverdueDays(loan.dueDate);

                return (
                  <div
                    key={loan.id}
                    className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-rose-50/30 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                          {copy?.code || '—'}
                        </span>
                        <button
                          onClick={() => book && onSelectBook(book.id)}
                          className="text-sm font-bold text-slate-900 hover:text-[#6366F1] truncate text-left"
                        >
                          {book?.title || 'Obra removida'}
                        </button>
                        {overdue > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-[#EF4444]">
                            <AlertTriangle className="w-3 h-3" />
                            {overdue} {overdue === 1 ? 'dia de atraso' : 'dias de atraso'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                            Vence hoje
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Leitor: <strong className="text-slate-700">{borrower?.name || '—'}</strong> • Previsto para{' '}
                        <strong className="text-rose-600">{formatDateBR(loan.dueDate)}</strong>
                      </p>
                    </div>

                    {isStaff && (
                      <button
                        onClick={() => onReturnLoan(loan.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#10B981] hover:bg-emerald-600 rounded-xl shadow-sm transition-colors shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Registrar Devolução
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Obras Recentes */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Acervo em Destaque</h2>
            <span className="text-xs font-semibold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-full">
              {books.length} obras
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {books.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-xs font-semibold text-slate-700">Nenhum título cadastrado ainda.</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Acesse o Catálogo do Acervo para cadastrar o primeiro livro.
                </p>
                <button
                  onClick={() => onNavigate('catalog')}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#6366F1] bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                >
                  Ir para o Catálogo
                </button>
              </div>
            ) : (
              books.slice(0, 4).map((book) => {
              const bookCopies = copies.filter((c) => c.bookId === book.id);
              const avail = bookCopies.filter((c) => c.status === 'Disponível').length;
              return (
                <button
                  key={book.id}
                  onClick={() => onSelectBook(book.id)}
                  className="w-full p-4 flex items-center gap-3.5 hover:bg-slate-50 text-left transition-colors"
                >
                  <div
                    className={`w-10 h-12 rounded-lg bg-gradient-to-br ${book.coverGradient} flex items-center justify-center text-white font-bold text-xs shadow-sm shrink-0`}
                  >
                    {book.title.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{book.title}</p>
                    <p className="text-xs text-slate-500 truncate">{book.authors.join(', ')}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          avail > 0
                            ? 'bg-emerald-50 text-[#10B981]'
                            : 'bg-amber-50 text-[#F59E0B]'
                        }`}
                      >
                        {avail}/{bookCopies.length} disp.
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

