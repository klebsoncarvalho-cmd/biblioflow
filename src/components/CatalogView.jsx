import React, { useState, useMemo } from 'react';
import { Plus, Search, X, LayoutGrid, List, BookOpen, MapPin, Eye } from 'lucide-react';
import { matchesMultiTermSearch } from '../utils/formatters';

export function CatalogView({
  currentUser,
  books,
  copies,
  searchQuery,
  setSearchQuery,
  onSelectBook,
  onOpenNewBook,
}) {
  const isStaff = currentUser.role === 'admin';
  const [viewMode, setViewMode] = useState('grid');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');

  const filteredBooks = useMemo(() => {
    return books.filter((book) => {
      const bookCopies = copies.filter((c) => c.bookId === book.id);
      const hasAvailable = bookCopies.some((c) => c.status === 'Disponível');

      if (availabilityFilter === 'available' && !hasAvailable) return false;
      if (availabilityFilter === 'unavailable' && hasAvailable) return false;

      return matchesMultiTermSearch(searchQuery, [
        book.title,
        book.subtitle,
        ...(book.authors || []),
        book.isbn,
        book.publisher,
        book.year,
        ...(book.keywords || []),
        book.defaultLocation,
        ...bookCopies.flatMap((c) => [c.code, c.location]),
      ]);
    });
  }, [books, copies, searchQuery, availabilityFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Catálogo do Acervo
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pesquise por título, autor, ISBN, palavra-chave ou localização física.
          </p>
        </div>
        {isStaff && (
          <button
            onClick={onOpenNewBook}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6366F1] hover:bg-indigo-600 rounded-xl shadow-sm shadow-indigo-500/20 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Novo Título
          </button>
        )}
      </div>

      {/* Barra de Busca e Controles */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar por Título, Autor, ISBN, Palavra-chave ou Localização..."
            className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Limpar busca"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5">
          <select
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            className="px-3 py-2.5 text-xs font-semibold text-slate-700 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25"
          >
            <option value="all">Todos os status</option>
            <option value="available">Com exemplar disponível</option>
            <option value="unavailable">Sem disponíveis</option>
          </select>

          <div className="flex bg-slate-100 p-1 rounded-xl border border-[#E2E8F0]">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-all ${
                viewMode === 'grid'
                  ? 'bg-white text-[#6366F1] shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
              title="Visualização em Grade"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-all ${
                viewMode === 'list'
                  ? 'bg-white text-[#6366F1] shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
              title="Visualização em Lista"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Resultados */}
      {filteredBooks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <BookOpen className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800">Nenhuma obra encontrada</h3>
          <p className="text-sm text-slate-500 mt-1">
            Tente ajustar os termos de busca ou limpar os filtros ativos.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBooks.map((book) => {
            const bookCopies = copies.filter((c) => c.bookId === book.id);
            const avail = bookCopies.filter((c) => c.status === 'Disponível').length;
            return (
              <div
                key={book.id}
                onClick={() => onSelectBook(book.id)}
                className="group cursor-pointer bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#6366F1]/50 hover:shadow-lg hover:shadow-indigo-500/5 transition-all overflow-hidden flex flex-col"
              >
                <div className={`h-2.5 bg-gradient-to-r ${book.coverGradient}`} />
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                        avail > 0
                          ? 'bg-emerald-50 text-[#10B981] border-emerald-200'
                          : 'bg-amber-50 text-[#F59E0B] border-amber-200'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          avail > 0 ? 'bg-[#10B981]' : 'bg-[#F59E0B]'
                        }`}
                      />
                      {avail > 0 ? `${avail} disponível` : 'Indisponível'} ({bookCopies.length}{' '}
                      {bookCopies.length === 1 ? 'ex.' : 'exs.'})
                    </span>
                    <span className="text-xs font-mono text-slate-400">{book.year}</span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mt-3 group-hover:text-[#6366F1] transition-colors leading-snug">
                    {book.title}
                  </h3>
                  {book.subtitle && (
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{book.subtitle}</p>
                  )}

                  <p className="text-xs font-semibold text-slate-700 mt-2">
                    {book.authors.join(' • ')}
                  </p>

                  <p className="text-xs text-slate-500 mt-2.5 line-clamp-2 leading-relaxed">
                    {book.summary || 'Sem resumo cadastrado.'}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mt-3.5">
                    {book.keywords.slice(0, 3).map((kw, i) => (
                      <span
                        key={i}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSearchQuery(kw);
                        }}
                        className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-cyan-50 text-cyan-700 border border-cyan-100 hover:bg-cyan-100 transition-colors"
                      >
                        #{kw}
                      </span>
                    ))}
                  </div>

                  <div className="mt-auto pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{book.defaultLocation}</span>
                    </span>
                    <span className="text-[#6366F1] font-semibold shrink-0 ml-2">
                      Ver ficha →
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-[#E2E8F0] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Obra / Autores</th>
                  <th className="py-3.5 px-4">ISBN</th>
                  <th className="py-3.5 px-4">Localização</th>
                  <th className="py-3.5 px-4">Exemplares</th>
                  <th className="py-3.5 px-5 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredBooks.map((book) => {
                  const bookCopies = copies.filter((c) => c.bookId === book.id);
                  const avail = bookCopies.filter((c) => c.status === 'Disponível').length;
                  return (
                    <tr
                      key={book.id}
                      onClick={() => onSelectBook(book.id)}
                      className="hover:bg-indigo-50/30 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <p className="font-bold text-slate-900">{book.title}</p>
                        <p className="text-xs text-slate-500">
                          {book.authors.join(', ')} • {book.publisher} ({book.year})
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {book.isbn || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">{book.defaultLocation}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${
                            avail > 0
                              ? 'bg-emerald-50 text-[#10B981] border-emerald-200'
                              : 'bg-amber-50 text-[#F59E0B] border-amber-200'
                          }`}
                        >
                          {avail}/{bookCopies.length} disponíveis
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6366F1]">
                          <Eye className="w-3.5 h-3.5" />
                          Abrir
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

