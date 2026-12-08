import React, { useState, useMemo } from 'react';
import { Plus, Edit3, UserX, UserCheck, Trash2, X } from 'lucide-react';
import { formatDateBR } from '../utils/formatters';
import { ROLE_LABELS, ROLE_STYLES } from '../constants/uiConstants';

export function UsersView({
  currentAdmin,
  admins,
  readers,
  onCreateAdmin,
  onUpdateAdmin,
  onToggleAdminActive,
  onDeleteAdmin,
  onSaveReader,
  onToggleReaderActive,
  onDeleteReader,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [role, setRole] = useState('reader');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const combinedList = useMemo(() => {
    const adminItems = admins.map((a) => ({
      ...a,
      id: a.uid || a.id,
      role: 'admin',
    }));
    const readerItems = readers.map((r) => ({
      ...r,
      role: 'reader',
    }));
    return [...adminItems, ...readerItems];
  }, [admins, readers]);

  const openCreate = () => {
    setEditingEntry(null);
    setRole('reader');
    setName('');
    setUsername('');
    setEmail('');
    setPassword('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (entry) => {
    setEditingEntry(entry);
    setRole(entry.role);
    setName(entry.name || '');
    setUsername(entry.username || '');
    setEmail(entry.email || '');
    setPassword('');
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      setError('Preencha o nome.');
      return;
    }

    setSubmitting(true);
    try {
      if (role === 'admin') {
        if (editingEntry) {
          await onUpdateAdmin(editingEntry.id, { name: cleanName, email: cleanEmail });
          setModalOpen(false);
          return;
        }
        if (password.length < 8) {
          setError('A senha do Administrador deve ter no mínimo 8 caracteres.');
          return;
        }
        const res = await onCreateAdmin({
          name: cleanName,
          username: username.trim(),
          email: cleanEmail,
          password,
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setModalOpen(false);
      } else {
        await onSaveReader({
          id: editingEntry?.id,
          name: cleanName,
          email: cleanEmail,
          active: editingEntry ? editingEntry.active !== false : true,
          createdAt: editingEntry?.createdAt,
        });
        setModalOpen(false);
      }
    } catch (err) {
      setError(err?.message || 'Não foi possível salvar o cadastro.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Gestão de Usuários
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Administre contas de Administradores e Usuários atendidos pela biblioteca.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6366F1] hover:bg-indigo-600 rounded-xl shadow-sm shadow-indigo-500/20 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Novo Usuário
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-[#E2E8F0] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">Usuário</th>
                <th className="py-3.5 px-4">Perfil</th>
                <th className="py-3.5 px-4">Cadastro</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {combinedList.map((entry) => {
                const isSelf = entry.role === 'admin' && entry.id === currentAdmin.uid;
                const isActive = entry.active !== false;

                return (
                  <tr key={`${entry.role}_${entry.id}`} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 text-[#6366F1] font-bold text-xs flex items-center justify-center shrink-0">
                          {(entry.name || 'US')
                            .split(' ')
                            .slice(0, 2)
                            .map((n) => n[0])
                            .join('')
                            .toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">
                            {entry.name}{' '}
                            {isSelf && (
                              <span className="text-[11px] font-semibold text-[#6366F1]">
                                (Você)
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500">
                            {entry.role === 'admin' ? (
                              <>
                                {entry.username && (
                                  <span className="font-mono font-semibold text-slate-700">
                                    @{entry.username}
                                  </span>
                                )}
                                {entry.username && entry.email ? ' • ' : ''}
                                {entry.email || (!entry.username ? entry.authEmail : '')}
                              </>
                            ) : (
                              <>
                                <span className="text-slate-400">Atendido pelo Administrador</span>
                                {entry.email ? ` • ${entry.email}` : ''}
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${ROLE_STYLES[entry.role]}`}
                      >
                        {ROLE_LABELS[entry.role]}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateBR(entry.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                          isActive
                            ? 'bg-emerald-50 text-[#10B981] border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {isActive ? 'Ativo' : 'Desativado'}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {!isSelf && (
                          <button
                            onClick={() => openEdit(entry)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Editar
                          </button>
                        )}
                        {!isSelf && (
                          <>
                            <button
                              onClick={() =>
                                entry.role === 'admin'
                                  ? onToggleAdminActive(entry.id, !isActive)
                                  : onToggleReaderActive(entry.id, !isActive)
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                                isActive
                                  ? 'text-[#F59E0B] bg-amber-50 hover:bg-amber-100'
                                  : 'text-[#10B981] bg-emerald-50 hover:bg-emerald-100'
                              }`}
                            >
                              {isActive ? (
                                <>
                                  <UserX className="w-3.5 h-3.5" />
                                  Desativar
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  Reativar
                                </>
                              )}
                            </button>
                            <button
                              onClick={() =>
                                entry.role === 'admin'
                                  ? onDeleteAdmin(entry)
                                  : onDeleteReader(entry)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#EF4444] bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
                              title="Excluir cadastro"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Excluir
                            </button>
                          </>
                        )}
                        {isSelf && (
                          <span className="text-xs text-slate-400">Conta atual</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between bg-slate-50/70">
              <h3 className="text-base font-bold text-slate-900">
                {editingEntry ? 'Editar Cadastro' : 'Novo Cadastro'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nome <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                />
              </div>

              {!editingEntry && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Perfil de Acesso
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E2E8F0] bg-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                  >
                    <option value="admin">Administrador</option>
                    <option value="reader">Usuário</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  E-mail <span className="text-slate-400 font-normal">(opcional)</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@exemplo.com"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                />
              </div>

              {role === 'admin' && !editingEntry && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Usuário (Login) <span className="text-slate-400 font-normal">(opcional se informar e-mail)</span>
                    </label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                      placeholder="Ex: maria.silva"
                      className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Apenas letras sem acento, números, ponto, hífen e sublinhado.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Senha <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 8 caracteres"
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:border-[#6366F1]"
                    />
                  </div>
                </>
              )}

              {role === 'reader' && (
                <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
                  Usuários não têm login nem senha — eles são cadastrados para atendimento e empréstimos realizados pelo Administrador.
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#6366F1] hover:bg-indigo-600 disabled:opacity-60 rounded-xl shadow-sm"
                >
                  {submitting ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
