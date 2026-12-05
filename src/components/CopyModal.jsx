import React, { useState, useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { generateId } from '../utils/formatters';

export function CopyModal({ isOpen, book, initialCopy, existingCopies, onClose, onSave }) {
  const [code, setCode] = useState('');
  const [copyNumber, setCopyNumber] = useState('');
  const [volume, setVolume] = useState('');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState('Disponível');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && book) {
      setError('');
      if (initialCopy) {
        setCode(String(initialCopy.code || '').replace(/\D/g, ''));
        setCopyNumber(initialCopy.copyNumber || '');
        setVolume(initialCopy.volume || '');
        setLocation(initialCopy.location || '');
        setStatus(initialCopy.status || 'Disponível');
      } else {
        const numericCodes = existingCopies
          .map((c) => parseInt(String(c.code || '').replace(/\D/g, ''), 10))
          .filter((n) => !Number.isNaN(n));
        const nextNum = numericCodes.length > 0 ? Math.max(...numericCodes) + 1 : 101;
        const bookCopiesCount = existingCopies.filter((c) => c.bookId === book.id).length;
        setCode(String(nextNum).padStart(5, '0'));
        setCopyNumber(String(bookCopiesCount + 1));
        setVolume('');
        setLocation(book.defaultLocation || '');
        setStatus('Disponível');
      }
    }
  }, [isOpen, book, initialCopy, existingCopies]);

  if (!isOpen || !book) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericCode = code.replace(/\D/g, '');
    if (!numericCode) {
      setError('Informe o código de tombamento/patrimônio (somente números).');
      return;
    }
    const duplicate = existingCopies.find(
      (c) => String(c.code || '').replace(/\D/g, '') === numericCode && c.id !== initialCopy?.id
    );
    if (duplicate) {
      setError(`O código "${numericCode}" já está cadastrado em outro exemplar.`);
      return;
    }

    onSave({
      id: initialCopy?.id || generateId('cp'),
      bookId: book.id,
      code: numericCode,
      copyNumber: copyNumber.trim(),
      volume: volume.trim(),
      location: location.trim() || book.defaultLocation,
      status,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-md w-full overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between bg-slate-50/70">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {initialCopy ? 'Editar Exemplar' : 'Novo Exemplar Físico'}
            </h3>
            <p className="text-xs text-slate-500 truncate max-w-xs">{book.title}</p>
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Código de Tombamento / Patrimônio <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="Ex: 00142"
              className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
            />
          </div>

          <div className="grid grid-cols-12 gap-3">
            <div className="col-span-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Número do exemplar
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={copyNumber}
                onChange={(e) => setCopyNumber(e.target.value.replace(/\D/g, ''))}
                placeholder="Ex: 1"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
              />
            </div>
            <div className="col-span-7">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Volume
              </label>
              <input
                type="text"
                value={volume}
                onChange={(e) => setVolume(e.target.value)}
                placeholder="Ex: v. 1, Tomo II"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Localização Específica
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Herdada do título, mas editável"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              disabled={initialCopy?.status === 'Emprestado'}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E2E8F0] bg-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1] disabled:bg-slate-100 disabled:text-slate-500"
            >
              <option value="Disponível">Disponível</option>
              <option value="Em Manutenção">Em Manutenção</option>
              {initialCopy?.status === 'Emprestado' && (
                <option value="Emprestado">Emprestado</option>
              )}
            </select>
          </div>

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
              className="px-5 py-2 text-sm font-semibold text-white bg-[#6366F1] hover:bg-indigo-600 rounded-xl shadow-sm transition-colors"
            >
              {initialCopy ? 'Salvar Exemplar' : 'Adicionar Exemplar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

