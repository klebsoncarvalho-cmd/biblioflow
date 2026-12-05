import React from 'react';
import { ChevronLeft, Edit3, Trash2, BookOpen, Building2, Hash, MapPin, FileText, Tag, Plus, Barcode, ArrowLeftRight, RotateCcw } from 'lucide-react';
import { getOverdueDays, formatDateBR } from '../utils/formatters';
import { COPY_STATUS_STYLES } from '../constants/uiConstants';

export function BookDetailView({
  currentUser,
  book,
  copies,
  loans,
  users,
  onBack,
  onEditBook,
  onDeleteBook,
  onAddCopy,
  onEditCopy,
  onDeleteCopy,
  onLoanCopy,
  onReturnLoan,
  onKeywordClick,
}) {
  const isStaff = currentUser.role === 'admin';
  if (!book) return null;

  const bookCopies = copies.filter((c) => c.bookId === book.id);
  const availCount = bookCopies.filter((c) => c.status === 'Disponível').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 bg-white border border-[#E2E8F0] px-3.5 py-2 rounded-xl transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Voltar ao Catálogo
        </button>

        {isStaff && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onEditBook(book)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-[#E2E8F0] hover:bg-slate-50 rounded-xl transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Editar Obra
            </button>
            <button
              onClick={() => onDeleteBook(book)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#EF4444] bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Excluir Obra
            </button>
          </div>
        )}
      </div>

      {/* Card Principal de Metadados */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        <div className={`h-3 bg-gradient-to-r ${book.coverGradient}`} />
        <div className="p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row gap-6">
            <div
              className={`w-24 h-32 rounded-2xl bg-gradient-to-br ${book.coverGradient} flex flex-col items-center justify-center text-white shadow-lg shrink-0 p-3 text-center`}
            >
              <BookOpen className="w-8 h-8 mb-1 opacity-90" />
              <span className="text-[11px] font-bold tracking-wider uppercase opacity-90">
                {book.year || 'S/D'}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                    availCount > 0
                      ? 'bg-emerald-50 text-[#10B981] border-emerald-200'
                      : 'bg-amber-50 text-[#F59E0B] border-amber-200'
                  }`}
                >
                  {availCount} de {bookCopies.length} exemplares disponíveis
                </span>
                {book.edition && (
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {book.edition}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {book.title}
              </h1>
              {book.subtitle && (
                <p className="text-base text-slate-500 mt-1">{book.subtitle}</p>
              )}

              <p className="text-sm font-semibold text-[#6366F1] mt-2.5">
                {book.authors.join(' • ')}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-5 border-t border-slate-100 text-xs">
                <div className="flex items-start gap-2">
                  <Building2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-slate-400 font-medium">Publicação</p>
                    <p className="text-slate-800 font-semibold mt-0.5">
                      {[book.city, book.publisher, book.year].filter(Boolean).join(', ') || '—'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Hash className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-slate-400 font-medium">ISBN</p>
                    <p className="text-slate-800 font-mono font-semibold mt-0.5">
                      {book.isbn || '—'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-slate-400 font-medium">Localização Padrão</p>
                    <p className="text-slate-800 font-semibold mt-0.5">
                      {book.defaultLocation || '—'}
                    </p>
                  </div>
                </div>
              </div>

              {book.summary && (
                <div className="mt-5 pt-5 border-t border-slate-100">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                    <FileText className="w-3.5 h-3.5" />
                    Resumo da Obra
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{book.summary}</p>
                </div>
              )}

              {book.keywords.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-400 mr-1">Assuntos:</span>
                  {book.keywords.map((kw, idx) => (
                    <button
                      key={idx}
                      onClick={() => onKeywordClick(kw)}
                      className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-cyan-50 text-cyan-700 border border-cyan-200 hover:bg-cyan-100 transition-colors"
                      title={`Filtrar catálogo por "${kw}"`}
                    >
                      <Tag className="w-3 h-3 text-[#06B6D4]" />
                      {kw}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Lista de Exemplares Físicos */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Exemplares Físicos ({bookCopies.length})
            </h2>
            <p className="text-xs text-slate-500">
              Controle individual por código de tombamento, número do exemplar, volume e circulação.
            </p>
          </div>
          {isStaff && (
            <button
              onClick={() => onAddCopy(book)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#6366F1] hover:bg-indigo-600 rounded-xl shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Novo Exemplar
            </button>
          )}
        </div>

        {bookCopies.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Nenhum exemplar físico vinculado a esta obra ainda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-[#E2E8F0] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-5">Tombamento</th>
                  <th className="py-3 px-4">Nº Exemplar / Volume</th>
                  <th className="py-3 px-4">Localização Específica</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {bookCopies.map((copy) => {
                  const activeLoan = loans.find(
                    (l) => l.copyId === copy.id && l.status === 'active'
                  );
                  const borrower = activeLoan
                    ? users.find((u) => u.id === activeLoan.userId)
                    : null;
                  const overdue = activeLoan ? getOverdueDays(activeLoan.dueDate) : 0;

                  return (
                    <tr key={copy.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 font-mono font-bold text-slate-800 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <Barcode className="w-4 h-4 text-slate-400" />
                          {copy.code}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {copy.copyNumber ? (
                            <span className="font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-[#6366F1]">
                              Ex. {copy.copyNumber}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                          {copy.volume && (
                            <span className="font-medium px-2 py-0.5 rounded-md bg-cyan-50 text-cyan-700">
                              Vol. {copy.volume}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">{copy.location}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                              COPY_STATUS_STYLES[copy.status] || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {copy.status}
                          </span>
                          {activeLoan && (
                            <span
                              className={`text-[11px] ${
                                overdue > 0 ? 'text-[#EF4444] font-semibold' : 'text-slate-500'
                              }`}
                            >
                              {borrower?.name} • Prev. {formatDateBR(activeLoan.dueDate)}
                              {overdue > 0 ? ` (${overdue}d atraso)` : ''}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {isStaff ? (
                          <div className="inline-flex items-center gap-1.5">
                            {copy.status === 'Disponível' && (
                              <button
                                onClick={() => onLoanCopy(copy.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#6366F1] hover:bg-indigo-600 rounded-lg transition-colors"
                              >
                                <ArrowLeftRight className="w-3.5 h-3.5" />
                                Emprestar
                              </button>
                            )}
                            {activeLoan && (
                              <button
                                onClick={() => onReturnLoan(activeLoan.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#10B981] hover:bg-emerald-600 rounded-lg transition-colors"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Devolver
                              </button>
                            )}
                            <button
                              onClick={() => onEditCopy(book, copy)}
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Editar exemplar"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            {copy.status !== 'Emprestado' && (
                              <button
                                onClick={() => onDeleteCopy(copy)}
                                className="p-1.5 text-slate-400 hover:text-[#EF4444] hover:bg-rose-50 rounded-lg transition-colors"
                                title="Excluir exemplar"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Somente consulta</span>
                        )}
                      </td>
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

