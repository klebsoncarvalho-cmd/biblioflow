import React, { useState, useEffect } from 'react';
import {
  BookMarked,
  X,
  AlertTriangle,
  Plus,
  Trash2,
  Tag,
  FileCode2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { formatISBN, generateId } from '../utils/formatters';
import { parseMarc21Text, MARC_EXAMPLE_TEXT } from '../utils/marcParser';
import { COVER_GRADIENTS } from '../constants/uiConstants';

export function BookModal({ isOpen, initialBook, onClose, onSave }) {
  const [activeTab, setActiveTab] = useState('form');
  const [marcInput, setMarcInput] = useState('');
  const [marcError, setMarcError] = useState('');
  const [marcSuccess, setMarcSuccess] = useState('');

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [authors, setAuthors] = useState(['']);
  const [edition, setEdition] = useState('');
  const [city, setCity] = useState('');
  const [publisher, setPublisher] = useState('');
  const [year, setYear] = useState('');
  const [isbn, setIsbn] = useState('');
  const [summary, setSummary] = useState('');
  const [keywords, setKeywords] = useState(['']);
  const [defaultLocation, setDefaultLocation] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab('form');
      setMarcInput('');
      setMarcError('');
      setMarcSuccess('');
      setFormError('');
      if (initialBook) {
        setTitle(initialBook.title || '');
        setSubtitle(initialBook.subtitle || '');
        setAuthors(initialBook.authors?.length ? [...initialBook.authors] : ['']);
        setEdition(initialBook.edition || '');
        setCity(initialBook.city || '');
        setPublisher(initialBook.publisher || '');
        setYear(initialBook.year || '');
        setIsbn(initialBook.isbn || '');
        setSummary(initialBook.summary || '');
        setKeywords(initialBook.keywords?.length ? [...initialBook.keywords] : ['']);
        setDefaultLocation(initialBook.defaultLocation || '');
      } else {
        setTitle('');
        setSubtitle('');
        setAuthors(['']);
        setEdition('');
        setCity('');
        setPublisher('');
        setYear(String(new Date().getFullYear()));
        setIsbn('');
        setSummary('');
        setKeywords(['']);
        setDefaultLocation('');
      }
    }
  }, [isOpen, initialBook]);

  if (!isOpen) return null;

  const updateAuthor = (idx, value) => {
    setAuthors((prev) => prev.map((a, i) => (i === idx ? value : a)));
  };

  const addAuthorField = () => setAuthors((prev) => [...prev, '']);

  const removeAuthorField = (idx) => {
    if (authors.length === 1) return;
    setAuthors((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateKeyword = (idx, value) => {
    setKeywords((prev) => prev.map((k, i) => (i === idx ? value : k)));
  };

  const addKeywordField = () => setKeywords((prev) => [...prev, '']);

  const removeKeywordField = (idx) => {
    if (keywords.length === 1) {
      setKeywords(['']);
      return;
    }
    setKeywords((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleImportMarc = () => {
    setMarcError('');
    setMarcSuccess('');
    const result = parseMarc21Text(marcInput);
    if (!result.ok) {
      setMarcError(result.error);
      return;
    }

    const d = result.data;
    if (d.title) setTitle(d.title);
    setSubtitle(d.subtitle || '');
    setAuthors(d.authors);
    if (d.edition) setEdition(d.edition);
    if (d.city) setCity(d.city);
    if (d.publisher) setPublisher(d.publisher);
    if (d.year) setYear(d.year);
    if (d.isbn) setIsbn(d.isbn);
    if (d.defaultLocation) setDefaultLocation(d.defaultLocation);
    if (d.summary) setSummary(d.summary);
    setKeywords(d.keywords);

    setFormError('');
    setMarcSuccess(
      `MARC importado (${result.stats.tagsRead} campos lidos, ${result.stats.authorsCount} autor(es), ${result.stats.keywordsCount} assunto(s)). Revise os dados e clique em "${
        initialBook ? 'Salvar Alterações' : 'Cadastrar Obra'
      }".`
    );
    setActiveTab('form');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanAuthors = authors.map((a) => a.trim()).filter(Boolean);
    const cleanKeywords = keywords.map((k) => k.trim()).filter(Boolean);

    if (!cleanTitle) {
      setFormError('O campo Título é obrigatório.');
      return;
    }
    if (cleanAuthors.length === 0) {
      setFormError('Informe pelo menos um autor para a obra.');
      return;
    }
    if (year && !/^\d{4}$/.test(year.trim())) {
      setFormError('O Ano deve conter exatamente 4 dígitos (ex: 2024).');
      return;
    }

    onSave({
      id: initialBook?.id || generateId('bk'),
      title: cleanTitle,
      subtitle: subtitle.trim(),
      authors: cleanAuthors,
      edition: edition.trim(),
      city: city.trim(),
      publisher: publisher.trim(),
      year: year.trim(),
      isbn: isbn.trim(),
      summary: summary.trim(),
      keywords: cleanKeywords,
      defaultLocation: defaultLocation.trim() || 'Acervo Geral',
      coverGradient:
        initialBook?.coverGradient ||
        COVER_GRADIENTS[Math.floor(Math.random() * COVER_GRADIENTS.length)],
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-2xl w-full my-8 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-[#6366F1] flex items-center justify-center">
              <BookMarked className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {initialBook ? 'Editar Obra Bibliográfica' : 'Cadastrar Novo Título'}
              </h2>
              <p className="text-xs text-slate-500">
                Preencha os metadados catalográficos ou importe um registro MARC 21
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-3 bg-slate-50/40 border-b border-[#E2E8F0] flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('form')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors ${
              activeTab === 'form'
                ? 'border-[#6366F1] text-[#6366F1] bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BookMarked className="w-3.5 h-3.5" />
            Formulário Catalográfico
          </button>
          <button
            type="button"
            onClick={() => {
              setMarcError('');
              setActiveTab('marc');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors ${
              activeTab === 'marc'
                ? 'border-[#6366F1] text-[#6366F1] bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Importar MARC 21
          </button>
        </div>

        {activeTab === 'marc' ? (
          <div className="p-6 overflow-y-auto space-y-4">
            <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs text-indigo-900 space-y-1">
              <p className="font-bold">Como usar o Importador MARC 21:</p>
              <p className="text-indigo-800">
                Copie os campos MARC da sua base (ex.: <span className="font-mono">020, 090, 100, 245, 250, 260, 500/520, 650/697, 700</span>) e cole abaixo. Aceita subcampos com <span className="font-mono">$a</span> ou <span className="font-mono">|a</span>.
              </p>
            </div>

            {marcError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{marcError}</span>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Registro MARC 21 (cole aqui)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMarcInput(MARC_EXAMPLE_TEXT);
                    setMarcError('');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6366F1] hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-lg transition-colors"
                >
                  <Sparkles className="w-3 h-3" />
                  Carregar exemplo
                </button>
              </div>
              <textarea
                rows={12}
                value={marcInput}
                onChange={(e) => setMarcInput(e.target.value)}
                placeholder={MARC_EXAMPLE_TEXT}
                className="w-full px-3.5 py-2.5 text-xs font-mono rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1] bg-slate-50/50"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveTab('form')}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                Voltar ao formulário
              </button>
              <button
                type="button"
                onClick={handleImportMarc}
                disabled={!marcInput.trim()}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#6366F1] hover:bg-indigo-600 disabled:opacity-50 rounded-xl shadow-sm transition-colors"
              >
                <FileCode2 className="w-4 h-4" />
                Analisar e Preencher Formulário
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
            {marcSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{marcSuccess}</span>
              </div>
            )}

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Título <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Dom Casmurro"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Subtítulo <span className="text-slate-400 font-normal">(opcional)</span>
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Ex: Edição Crítica Comentada"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                />
              </div>
            </div>

            <div className="bg-slate-50/80 p-4 rounded-xl border border-[#E2E8F0]">
              <div className="flex items-center justify-between mb-2.5">
                <label className="text-xs font-semibold text-slate-700">
                  Autor(es) <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={addAuthorField}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#6366F1] hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar Autor
                </button>
              </div>
              <div className="space-y-2">
                {authors.map((author, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={author}
                      onChange={(e) => updateAuthor(idx, e.target.value)}
                      placeholder={`Nome do autor ${idx + 1}`}
                      className="flex-1 px-3.5 py-2 text-sm bg-white rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                    />
                    {authors.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeAuthorField(idx)}
                        className="p-2 text-slate-400 hover:text-[#EF4444] hover:bg-rose-50 rounded-lg transition-colors"
                        title="Remover autor"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Edição</label>
                <input
                  type="text"
                  value={edition}
                  onChange={(e) => setEdition(e.target.value)}
                  placeholder="Ex: 2ª ed."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Cidade</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="São Paulo"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Editora</label>
                <input
                  type="text"
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                  placeholder="Companhia das Letras"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Ano (4 dígitos)
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={year}
                  onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="2024"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  ISBN (10 ou 13 dígitos)
                </label>
                <input
                  type="text"
                  value={isbn}
                  onChange={(e) => setIsbn(formatISBN(e.target.value))}
                  placeholder="978-85-3593-214-0"
                  className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Localização Padrão
                </label>
                <input
                  type="text"
                  value={defaultLocation}
                  onChange={(e) => setDefaultLocation(e.target.value)}
                  placeholder="Ex: Estante B - Prateleira 2 - CDD 869.3"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Resumo</label>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Sinopse ou resumo catalográfico da obra..."
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1] resize-none"
              />
            </div>

            <div className="bg-cyan-50/40 p-4 rounded-xl border border-cyan-100">
              <div className="flex items-center justify-between mb-2.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#06B6D4]" />
                  Palavras-chave (Assuntos)
                </label>
                <button
                  type="button"
                  onClick={addKeywordField}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800 bg-cyan-100/80 hover:bg-cyan-200/70 px-2.5 py-1 rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar Palavra-chave
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {keywords.map((kw, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={kw}
                      onChange={(e) => updateKeyword(idx, e.target.value)}
                      placeholder={`Palavra-chave ${idx + 1}`}
                      className="flex-1 px-3 py-1.5 text-sm bg-white rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/30 focus:border-[#06B6D4]"
                    />
                    <button
                      type="button"
                      onClick={() => removeKeywordField(idx)}
                      className="p-1.5 text-slate-400 hover:text-[#EF4444] hover:bg-rose-50 rounded-lg transition-colors"
                      title="Remover palavra-chave"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold text-white bg-[#6366F1] hover:bg-indigo-600 rounded-xl shadow-sm transition-colors"
              >
                {initialBook ? 'Salvar Alterações' : 'Cadastrar Obra'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
