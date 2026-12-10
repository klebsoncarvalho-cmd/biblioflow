import { toISODate } from '../utils/formatters';

function stripSensitiveFields(item) {
  if (!item || typeof item !== 'object') return item;
  const { password, ...safe } = item;
  return safe;
}

export function exportBackupJson({ books = [], copies = [], loans = [], readers = [], exportedBy = '' }) {
  const safeReaders = readers.map(stripSensitiveFields);
  const dateTag = toISODate(new Date());
  const filename = `biblioflow-backup-${dateTag}.json`;

  const payload = {
    app: 'BiblioFlow',
    version: 2,
    exportedAt: new Date().toISOString(),
    exportedBy: exportedBy || 'Administrador',
    counts: {
      books: books.length,
      copies: copies.length,
      loans: loans.length,
      readers: safeReaders.length,
    },
    books,
    copies,
    loans,
    readers: safeReaders,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return { filename, counts: payload.counts };
}
