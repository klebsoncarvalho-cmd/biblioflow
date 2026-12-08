import React, { useState, useEffect } from 'react';
import { Database, Download, CheckCircle2, AlertTriangle, X, RefreshCw } from 'lucide-react';
import { inspectLegacyData, runLegacyMigration } from '../services/migrationService';

export function MigrationModal({ isOpen, onClose, onMigrationDone }) {
  const [loading, setLoading] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [inspection, setInspection] = useState(null);
  const [migrationReport, setMigrationReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setMigrationReport(null);
    setLoading(true);
    inspectLegacyData()
      .then((res) => setInspection(res))
      .catch((err) => {
        setError(err?.message || 'Não foi possível ler os dados antigos na coleção "biblioflow".');
      })
      .finally(() => setLoading(false));
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRunMigration = async () => {
    if (!inspection) return;
    setError('');
    setMigrating(true);
    try {
      const report = await runLegacyMigration(inspection.legacy);
      setMigrationReport(report);
      if (onMigrationDone) onMigrationDone(report);
    } catch (err) {
      setError(err?.message || 'Ocorreu um erro durante a migração dos dados.');
    } finally {
      setMigrating(false);
    }
  };

  const rows = [
    { key: 'books', legacyKey: 'books', label: 'Títulos (books)' },
    { key: 'copies', legacyKey: 'copies', label: 'Exemplares (copies)' },
    { key: 'loans', legacyKey: 'loans', label: 'Empréstimos (loans)' },
    { key: 'readers', legacyKey: 'users', label: 'Leitores (users → readers)' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-xl w-full overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-[#6366F1] flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Migrar dados antigos</h3>
              <p className="text-xs text-slate-500">
                Converte a coleção antiga "biblioflow" para documentos individuais
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={migrating}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="py-8 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
              <RefreshCw className="w-5 h-5 animate-spin text-[#6366F1]" />
              <span>Lendo coleção antiga "biblioflow"...</span>
            </div>
          ) : inspection ? (
            <>
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed space-y-1">
                <p>
                  <strong>Como funciona com segurança:</strong>
                </p>
                <p>
                  • Um arquivo JSON de backup (sem senhas) será baixado automaticamente antes da migração.
                </p>
                <p>
                  • Os IDs originais são mantidos e documentos já existentes não serão sobrescritos.
                </p>
                <p>
                  • Todos os registros antigos de <code>users</code> viram <code>readers</code> (sem senha, usuário ou perfil) para preservar o histórico de empréstimos.
                </p>
                <p>• Os dados antigos na coleção <code>biblioflow</code> não serão apagados.</p>
              </div>

              <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-[#E2E8F0] text-slate-500 uppercase font-bold">
                      <th className="py-2.5 px-3">Coleção</th>
                      <th className="py-2.5 px-3 text-right">Na base antiga</th>
                      <th className="py-2.5 px-3 text-right">Antes (nova)</th>
                      {migrationReport && (
                        <>
                          <th className="py-2.5 px-3 text-right">Criados</th>
                          <th className="py-2.5 px-3 text-right">Depois (nova)</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((r) => (
                      <tr key={r.key}>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">{r.label}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                          {inspection.legacyCounts[r.legacyKey]}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                          {inspection.currentCounts[r.key]}
                        </td>
                        {migrationReport && (
                          <>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-[#10B981]">
                              +{migrationReport.results[r.key].created}
                              {migrationReport.results[r.key].skipped > 0
                                ? ` (${migrationReport.results[r.key].skipped} já existiam)`
                                : ''}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                              {migrationReport.afterCounts[r.key]}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {migrationReport && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span>
                    Migração concluída! Backup JSON baixado, documentos preservados e chaves antigas{' '}
                    <code>biblioflow_v3_*</code> removidas do navegador.
                  </span>
                </div>
              )}
            </>
          ) : null}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={migrating}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors disabled:opacity-50"
            >
              Fechar
            </button>
            {!migrationReport && inspection && (
              <button
                type="button"
                onClick={handleRunMigration}
                disabled={migrating || loading}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#6366F1] hover:bg-indigo-600 disabled:opacity-60 rounded-xl shadow-sm transition-colors"
              >
                <Download className="w-4 h-4" />
                {migrating ? 'Migrando dados...' : 'Baixar backup e migrar'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
