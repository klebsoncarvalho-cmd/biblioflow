import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpen,
  LayoutDashboard,
  Library,
  ArrowLeftRight,
  Users,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  KeyRound,
} from 'lucide-react';
import {
  subscribeAuthAdmin,
  signInAdmin,
  createAdminAccount,
  changeOwnPassword,
  logoutAdmin,
} from './services/authService';
import {
  subscribeAllCollections,
  saveBook,
  deleteBookWithCopies,
  saveCopy,
  deleteCopy,
  createLoanTransaction,
  returnLoanTransaction,
  saveReader,
  toggleReaderActive,
  deleteReader,
  updateAdminDoc,
  toggleAdminActive,
  deleteAdminDoc,
} from './services/firestoreService';
import { exportBackupJson } from './services/backupService';
import { generateId, formatDateBR, getOverdueDays } from './utils/formatters';
import { ToastContainer } from './components/ToastContainer';
import { ConfirmModal } from './components/ConfirmModal';
import { AuthScreen } from './components/AuthScreen';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { BookModal } from './components/BookModal';
import { CopyModal } from './components/CopyModal';
import { LoanModal } from './components/LoanModal';
import { DashboardView } from './components/DashboardView';
import { CatalogView } from './components/CatalogView';
import { BookDetailView } from './components/BookDetailView';
import { LoansView } from './components/LoansView';
import { UsersView } from './components/UsersView';

export default function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [currentAdmin, setCurrentAdmin] = useState(null);
  const [authError, setAuthError] = useState('');

  const [books, setBooks] = useState([]);
  const [copies, setCopies] = useState([]);
  const [loans, setLoans] = useState([]);
  const [readers, setReaders] = useState([]);
  const [admins, setAdmins] = useState([]);

  const [activePage, setActivePage] = useState('dashboard');
  const [selectedBookId, setSelectedBookId] = useState(null);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const [bookModal, setBookModal] = useState({ open: false, book: null });
  const [copyModal, setCopyModal] = useState({ open: false, book: null, copy: null });
  const [loanModal, setLoanModal] = useState({ open: false, copyId: null });
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    description: '',
    confirmLabel: '',
    tone: 'danger',
    loading: false,
    onConfirm: null,
  });

  const addToast = useCallback((type, title, message = '') => {
    const id = generateId('tst');
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // 1. Observa Firebase Auth e valida documento admins/{uid} com active == true
  useEffect(() => {
    const unsubAuth = subscribeAuthAdmin({
      onAdminReady: (admin) => {
        setAuthError('');
        setCurrentAdmin(admin);
        setAuthLoading(false);
      },
      onSignedOut: () => {
        setCurrentAdmin(null);
        setBooks([]);
        setCopies([]);
        setLoans([]);
        setReaders([]);
        setAdmins([]);
        setSelectedBookId(null);
        setActivePage('dashboard');
        setAuthLoading(false);
      },
      onDenied: (message) => {
        setCurrentAdmin(null);
        setAuthError(message);
        setAuthLoading(false);
      },
    });
    return () => unsubAuth();
  }, []);

  // 2. Inicia consultas Firestore somente após login confirmado e encerra ao sair
  useEffect(() => {
    if (!currentAdmin) return undefined;

    const unsubAll = subscribeAllCollections({
      onBooks: setBooks,
      onCopies: setCopies,
      onLoans: setLoans,
      onReaders: setReaders,
      onAdmins: setAdmins,
      onError: () => {
        addToast('error', 'Erro ao sincronizar', 'Verifique sua conexão e as regras do Firestore.');
      },
    });

    return () => unsubAll();
  }, [currentAdmin, addToast]);

  const handleLogin = async (identifier, password) => {
    setAuthError('');
    const result = await signInAdmin(identifier, password);
    if (result.ok) {
      addToast('success', `Bem-vindo(a), ${result.admin.name}!`, 'Acesso autorizado.');
    }
    return result;
  };

  const handleLogout = async () => {
    await logoutAdmin();
    addToast('info', 'Sessão encerrada', 'Você saiu do BiblioFlow.');
  };

  const handleChangeOwnPassword = async ({ currentPassword, newPassword }) => {
    const result = await changeOwnPassword({ currentPassword, newPassword });
    if (result.ok) {
      addToast('success', 'Senha alterada!', 'Sua nova senha já está ativa.');
    }
    return result;
  };

  const handleExportBackup = () => {
    try {
      const { filename } = exportBackupJson({
        books,
        copies,
        loans,
        readers,
        exportedBy: currentAdmin?.name || 'Administrador',
      });
      addToast('success', 'Backup exportado!', `Arquivo ${filename} baixado com sucesso.`);
    } catch {
      addToast('error', 'Erro ao exportar backup', 'Não foi possível gerar o arquivo JSON.');
    }
  };

  // ---------- OBRAS ----------
  const handleSaveBook = async (bookObj) => {
    const exists = books.some((b) => b.id === bookObj.id);
    try {
      await saveBook(bookObj);
      setBookModal({ open: false, book: null });
      addToast(
        'success',
        exists ? 'Obra atualizada!' : 'Obra cadastrada!',
        `"${bookObj.title}" salva no Firestore.`
      );
    } catch (err) {
      addToast('error', 'Erro ao salvar obra', err?.message || 'Tente novamente.');
    }
  };

  const handleRequestDeleteBook = (book) => {
    const hasActiveLoan = loans.some((l) => l.bookId === book.id && l.status === 'active');
    if (hasActiveLoan) {
      addToast(
        'error',
        'Não é possível excluir',
        'Existem empréstimos ativos vinculados a exemplares desta obra.'
      );
      return;
    }
    setConfirmState({
      open: true,
      title: 'Excluir obra do acervo?',
      description: `A obra "${book.title}" e todos os seus exemplares vinculados serão removidos permanentemente.`,
      confirmLabel: 'Excluir Obra',
      tone: 'danger',
      loading: false,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, loading: true }));
        try {
          await deleteBookWithCopies(book.id);
          setSelectedBookId(null);
          setActivePage('catalog');
          setConfirmState((s) => ({ ...s, open: false, loading: false }));
          addToast('success', 'Obra removida', `"${book.title}" e seus exemplares foram excluídos.`);
        } catch (err) {
          setConfirmState((s) => ({ ...s, open: false, loading: false }));
          addToast('error', 'Erro ao excluir obra', err?.message || 'Tente novamente.');
        }
      },
    });
  };

  // ---------- EXEMPLARES ----------
  const handleSaveCopy = async (copyObj) => {
    const exists = copies.some((c) => c.id === copyObj.id);
    try {
      await saveCopy(copyObj);
      setCopyModal({ open: false, book: null, copy: null });
      addToast(
        'success',
        exists ? 'Exemplar atualizado!' : 'Exemplar adicionado!',
        `Tombamento ${copyObj.code} salvo com sucesso.`
      );
    } catch (err) {
      addToast('error', 'Erro ao salvar exemplar', err?.message || 'Tente novamente.');
    }
  };

  const handleRequestDeleteCopy = (copy) => {
    setConfirmState({
      open: true,
      title: 'Excluir exemplar físico?',
      description: `O exemplar ${copy.code} será removido permanentemente do acervo.`,
      confirmLabel: 'Excluir Exemplar',
      tone: 'danger',
      loading: false,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, loading: true }));
        try {
          await deleteCopy(copy.id);
          setConfirmState((s) => ({ ...s, open: false, loading: false }));
          addToast('success', 'Exemplar excluído', `Tombamento ${copy.code} removido.`);
        } catch (err) {
          setConfirmState((s) => ({ ...s, open: false, loading: false }));
          addToast('error', 'Erro ao excluir exemplar', err?.message || 'Tente novamente.');
        }
      },
    });
  };

  // ---------- EMPRÉSTIMOS E DEVOLUÇÕES (runTransaction) ----------
  const handleCreateLoan = async ({ copyId, bookId, userId, loanDate, dueDate }) => {
    await createLoanTransaction({ copyId, bookId, userId, loanDate, dueDate });
    setLoanModal({ open: false, copyId: null });
    const cp = copies.find((c) => c.id === copyId);
    const rdr = readers.find((r) => r.id === userId);
    addToast(
      'success',
      'Empréstimo registrado!',
      `${cp?.code || ''} emprestado para ${rdr?.name || 'Usuário'} até ${formatDateBR(dueDate)}.`
    );
  };

  const handleReturnLoan = async (loanId) => {
    try {
      const result = await returnLoanTransaction(loanId);
      const cp = copies.find((c) => c.id === result.copyId);
      addToast(
        'success',
        'Devolução registrada!',
        `Exemplar ${cp?.code || ''} voltou ao status Disponível.`
      );
    } catch (err) {
      addToast('error', 'Erro na devolução', err?.message || 'Tente novamente.');
    }
  };

  // ---------- LEITORES E ADMINISTRADORES ----------
  const handleCreateAdmin = async (payload) => {
    const res = await createAdminAccount(payload);
    if (res.ok) {
      addToast('success', 'Administrador criado!', `${res.admin.name} já pode fazer login.`);
    }
    return res;
  };

  const handleUpdateAdmin = async (uid, payload) => {
    await updateAdminDoc(uid, payload);
    addToast('success', 'Administrador atualizado!', payload.name);
  };

  const handleToggleAdminActive = async (uid, nextActive) => {
    try {
      await toggleAdminActive(uid, nextActive);
      addToast(
        nextActive ? 'success' : 'warning',
        nextActive ? 'Administrador reativado' : 'Administrador desativado'
      );
    } catch (err) {
      addToast('error', 'Erro ao alterar status', err?.message || 'Tente novamente.');
    }
  };

  const handleDeleteAdmin = (entry) => {
    setConfirmState({
      open: true,
      title: 'Excluir administrador?',
      description: `A permissão de "${entry.name}" será removida do Firestore (o acesso será bloqueado imediatamente).`,
      confirmLabel: 'Excluir Administrador',
      tone: 'danger',
      loading: false,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, loading: true }));
        try {
          await deleteAdminDoc(entry.id);
          setConfirmState((s) => ({ ...s, open: false, loading: false }));
          addToast('success', 'Administrador removido', entry.name);
        } catch (err) {
          setConfirmState((s) => ({ ...s, open: false, loading: false }));
          addToast('error', 'Erro ao excluir', err?.message || 'Tente novamente.');
        }
      },
    });
  };

  const handleSaveReader = async (readerObj) => {
    const exists = Boolean(readerObj.id);
    await saveReader(readerObj);
    addToast(
      'success',
      exists ? 'Usuário atualizado!' : 'Usuário cadastrado!',
      readerObj.name
    );
  };

  const handleToggleReaderActive = async (readerId, nextActive) => {
    try {
      await toggleReaderActive(readerId, nextActive);
      addToast(
        nextActive ? 'success' : 'warning',
        nextActive ? 'Usuário reativado' : 'Usuário desativado'
      );
    } catch (err) {
      addToast('error', 'Erro ao alterar status', err?.message || 'Tente novamente.');
    }
  };

  const handleDeleteReader = (entry) => {
    const hasActiveLoan = loans.some((l) => l.userId === entry.id && l.status === 'active');
    if (hasActiveLoan) {
      addToast(
        'error',
        'Não é possível excluir',
        'Existem empréstimos ativos vinculados a este usuário.'
      );
      return;
    }
    setConfirmState({
      open: true,
      title: 'Excluir usuário?',
      description: `O cadastro de "${entry.name}" será removido permanentemente do sistema.`,
      confirmLabel: 'Excluir Usuário',
      tone: 'danger',
      loading: false,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, loading: true }));
        try {
          await deleteReader(entry.id);
          setConfirmState((s) => ({ ...s, open: false, loading: false }));
          addToast('success', 'Usuário excluído', `"${entry.name}" foi removido.`);
        } catch (err) {
          setConfirmState((s) => ({ ...s, open: false, loading: false }));
          addToast('error', 'Erro ao excluir', err?.message || 'Tente novamente.');
        }
      },
    });
  };

  const navigateTo = (page) => {
    setSelectedBookId(null);
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  const handleSelectBook = (bookId) => {
    setSelectedBookId(bookId);
    setActivePage('book-detail');
    setMobileMenuOpen(false);
  };

  const handleKeywordClick = (kw) => {
    setCatalogSearch(kw);
    setSelectedBookId(null);
    setActivePage('catalog');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3 text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin text-[#6366F1]" />
        <p className="text-sm font-medium">Verificando sessão...</p>
      </div>
    );
  }

  if (!currentAdmin) {
    return (
      <>
        <AuthScreen onLogin={handleLogin} externalError={authError} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const overdueCount = loans.filter(
    (l) => l.status === 'active' && getOverdueDays(l.dueDate) > 0
  ).length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'catalog', label: 'Catálogo do Acervo', icon: BookOpen },
    {
      id: 'loans',
      label: 'Empréstimos',
      icon: ArrowLeftRight,
      badge: overdueCount > 0 ? overdueCount : null,
    },
    { id: 'users', label: 'Usuários', icon: Users },
  ];

  const selectedBook = books.find((b) => b.id === selectedBookId) || null;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen bg-white border-r border-[#E2E8F0] flex flex-col transition-all duration-200 ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
        } ${mobileMenuOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="h-16 px-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6366F1] to-cyan-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Library className="w-5 h-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <span className="font-extrabold text-base tracking-tight text-slate-900 block leading-none">
                  BiblioFlow
                </span>
                <span className="text-[11px] text-slate-400 font-medium">Acervo & Circulação</span>
              </div>
            )}
          </div>
          <button
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:flex p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            title={sidebarCollapsed ? 'Expandir menu' : 'Recolher menu'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              activePage === item.id ||
              (activePage === 'book-detail' && item.id === 'catalog');
            return (
              <button
                key={item.id}
                onClick={() => navigateTo(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-indigo-50 text-[#6366F1]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {!sidebarCollapsed && <span className="flex-1 text-left truncate">{item.label}</span>}
                {!sidebarCollapsed && item.badge && (
                  <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-rose-100 text-[#EF4444]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E2E8F0] space-y-2">
          <button
            onClick={() => setChangePasswordOpen(true)}
            title="Alterar minha senha"
            className={`w-full flex items-center ${
              sidebarCollapsed ? 'justify-center px-2' : 'gap-2 px-3'
            } py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors`}
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Alterar minha senha</span>}
          </button>
          <button
            onClick={handleExportBackup}
            title="Exportar Backup"
            className={`w-full flex items-center ${
              sidebarCollapsed ? 'justify-center px-2' : 'gap-2 px-3'
            } py-2 text-xs font-semibold text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/80 rounded-xl transition-colors`}
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Exportar Backup</span>}
          </button>
          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-[#E2E8F0]">
            <div className="w-8 h-8 rounded-lg bg-[#6366F1] text-white font-bold text-xs flex items-center justify-center shrink-0">
              {currentAdmin.name.slice(0, 2).toUpperCase()}
            </div>
            {!sidebarCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">{currentAdmin.name}</p>
                <p className="text-[11px] text-slate-500 truncate">Administrador</p>
              </div>
            )}
            <button
              onClick={handleLogout}
              title="Sair"
              className="p-1.5 text-slate-400 hover:text-[#EF4444] hover:bg-rose-50 rounded-lg transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-20 h-14 bg-white/90 backdrop-blur-md border-b border-[#E2E8F0] px-4 flex items-center justify-between">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-lg"
            aria-label="Abrir menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
            <Library className="w-4 h-4 text-[#6366F1]" />
            BiblioFlow
          </div>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-indigo-50 text-indigo-700 border-indigo-200">
            Administrador
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardView
              currentAdmin={currentAdmin}
              books={books}
              copies={copies}
              loans={loans}
              readers={readers}
              onReturnLoan={handleReturnLoan}
              onNavigate={navigateTo}
              onSelectBook={handleSelectBook}
            />
          )}

          {activePage === 'catalog' && (
            <CatalogView
              books={books}
              copies={copies}
              searchQuery={catalogSearch}
              setSearchQuery={setCatalogSearch}
              onSelectBook={handleSelectBook}
              onOpenNewBook={() => setBookModal({ open: true, book: null })}
            />
          )}

          {activePage === 'book-detail' && selectedBook && (
            <BookDetailView
              book={selectedBook}
              copies={copies}
              loans={loans}
              readers={readers}
              onBack={() => navigateTo('catalog')}
              onEditBook={(bk) => setBookModal({ open: true, book: bk })}
              onDeleteBook={handleRequestDeleteBook}
              onAddCopy={(bk) => setCopyModal({ open: true, book: bk, copy: null })}
              onEditCopy={(bk, cp) => setCopyModal({ open: true, book: bk, copy: cp })}
              onDeleteCopy={handleRequestDeleteCopy}
              onLoanCopy={(copyId) => setLoanModal({ open: true, copyId })}
              onReturnLoan={handleReturnLoan}
              onKeywordClick={handleKeywordClick}
            />
          )}

          {activePage === 'loans' && (
            <LoansView
              books={books}
              copies={copies}
              loans={loans}
              readers={readers}
              onOpenNewLoan={(copyId) => setLoanModal({ open: true, copyId })}
              onReturnLoan={handleReturnLoan}
              onSelectBook={handleSelectBook}
            />
          )}

          {activePage === 'users' && (
            <UsersView
              currentAdmin={currentAdmin}
              admins={admins}
              readers={readers}
              onCreateAdmin={handleCreateAdmin}
              onUpdateAdmin={handleUpdateAdmin}
              onToggleAdminActive={handleToggleAdminActive}
              onDeleteAdmin={handleDeleteAdmin}
              onSaveReader={handleSaveReader}
              onToggleReaderActive={handleToggleReaderActive}
              onDeleteReader={handleDeleteReader}
            />
          )}
        </main>
      </div>

      <BookModal
        isOpen={bookModal.open}
        initialBook={bookModal.book}
        onClose={() => setBookModal({ open: false, book: null })}
        onSave={handleSaveBook}
      />

      <CopyModal
        isOpen={copyModal.open}
        book={copyModal.book}
        initialCopy={copyModal.copy}
        existingCopies={copies}
        onClose={() => setCopyModal({ open: false, book: null, copy: null })}
        onSave={handleSaveCopy}
      />

      <LoanModal
        isOpen={loanModal.open}
        preselectedCopyId={loanModal.copyId}
        books={books}
        copies={copies}
        readers={readers}
        onClose={() => setLoanModal({ open: false, copyId: null })}
        onCreateLoan={handleCreateLoan}
      />

      <ChangePasswordModal
        isOpen={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        onSubmit={handleChangeOwnPassword}
      />

      <ConfirmModal
        isOpen={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        tone={confirmState.tone}
        loading={confirmState.loading}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
