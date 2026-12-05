import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  BookOpen, LayoutDashboard, Library, ArrowLeftRight, Users,
  LogOut, Menu, X, ChevronLeft, ChevronRight, RefreshCw,
} from 'lucide-react';
import { storageService } from './services/storageService';
import { generateId, toISODate, formatDateBR, getOverdueDays, normalizeText } from './utils/formatters';
import { ROLE_LABELS, ROLE_STYLES } from './constants/uiConstants';
import { ToastContainer } from './components/ToastContainer';
import { ConfirmModal } from './components/ConfirmModal';
import { AuthScreen } from './components/AuthScreen';
import { BookModal } from './components/BookModal';
import { CopyModal } from './components/CopyModal';
import { LoanModal } from './components/LoanModal';
import { DashboardView } from './components/DashboardView';
import { CatalogView } from './components/CatalogView';
import { BookDetailView } from './components/BookDetailView';
import { LoansView } from './components/LoansView';
import { UsersView } from './components/UsersView';

export default function App() {
  const [data, setData] = useState(() => storageService.init());
  const [currentUserId, setCurrentUserId] = useState(() => storageService.getSession());
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedBookId, setSelectedBookId] = useState(null);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [syncStatus, setSyncStatus] = useState('connecting');

  // Sincronização em tempo real com Firebase Firestore
  useEffect(() => {
    const unsubscribe = storageService.subscribeAll(
      (partial) => {
        setData((prev) => ({ ...prev, ...partial }));
      },
      (status) => {
        setSyncStatus(status);
      }
    );
    return () => unsubscribe();
  }, []);

  // Modais
  const [bookModal, setBookModal] = useState({ open: false, book: null });
  const [copyModal, setCopyModal] = useState({ open: false, book: null, copy: null });
  const [loanModal, setLoanModal] = useState({ open: false, copyId: null });
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    description: '',
    confirmLabel: '',
    tone: 'danger',
    onConfirm: null,
  });

  const addToast = useCallback((type, title, message = '') => {
    const id = generateId('tst');
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const currentUser = useMemo(
    () => data.users.find((u) => u.id === currentUserId && u.active) || null,
    [data.users, currentUserId]
  );

  // Autenticação por usuário e senha
  const handleLogin = (usernameInput, password) => {
    const normalizedUser = normalizeText(usernameInput);
    const found = data.users.find(
      (u) => u.username && normalizeText(u.username) === normalizedUser
    );
    if (!found) {
      return { ok: false, error: 'Usuário ou senha inválidos.' };
    }
    if (found.role !== 'admin') {
      return {
        ok: false,
        error: 'Contas do tipo Usuário são atendidas pelo Administrador e não possuem acesso por login.',
      };
    }
    if (found.password !== password) {
      return { ok: false, error: 'Usuário ou senha inválidos.' };
    }
    if (!found.active) {
      return { ok: false, error: 'Esta conta foi desativada pelo administrador.' };
    }
    setCurrentUserId(found.id);
    storageService.setSession(found.id);
    setActivePage('dashboard');
    addToast('success', `Bem-vindo(a), ${found.name}!`, `Perfil: ${ROLE_LABELS[found.role]}`);
    return { ok: true };
  };

  const handleRegister = ({ name, username, email, password, role }) => {
    const exists = data.users.some(
      (u) => normalizeText(u.username) === normalizeText(username)
    );
    if (exists) {
      return { ok: false, error: 'Este nome de usuário já está em uso.' };
    }
    const newUser = {
      id: generateId('usr'),
      name,
      username,
      email,
      password,
      role,
      active: true,
      createdAt: toISODate(new Date()),
    };
    const nextUsers = [...data.users, newUser];
    storageService.saveUsers(nextUsers);
    setData((prev) => ({ ...prev, users: nextUsers }));
    setCurrentUserId(newUser.id);
    storageService.setSession(newUser.id);
    setActivePage('dashboard');
    addToast('success', 'Conta criada com sucesso!', `Olá, ${newUser.name}.`);
    return { ok: true };
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    storageService.setSession(null);
    setSelectedBookId(null);
    setActivePage('dashboard');
    addToast('info', 'Sessão encerrada', 'Você saiu do BiblioFlow.');
  };

  // CRUD Obras
  const handleSaveBook = (bookObj) => {
    const exists = data.books.some((b) => b.id === bookObj.id);
    const nextBooks = exists
      ? data.books.map((b) => (b.id === bookObj.id ? bookObj : b))
      : [bookObj, ...data.books];
    storageService.saveBooks(nextBooks);
    setData((prev) => ({ ...prev, books: nextBooks }));
    setBookModal({ open: false, book: null });
    addToast(
      'success',
      exists ? 'Obra atualizada!' : 'Obra cadastrada!',
      `"${bookObj.title}" salva no acervo.`
    );
  };

  const handleRequestDeleteBook = (book) => {
    const hasActiveLoan = data.loans.some(
      (l) => l.bookId === book.id && l.status === 'active'
    );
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
      onConfirm: () => {
        const nextBooks = data.books.filter((b) => b.id !== book.id);
        const nextCopies = data.copies.filter((c) => c.bookId !== book.id);
        storageService.saveBooks(nextBooks);
        storageService.saveCopies(nextCopies);
        setData((prev) => ({ ...prev, books: nextBooks, copies: nextCopies }));
        setSelectedBookId(null);
        setActivePage('catalog');
        setConfirmState((s) => ({ ...s, open: false }));
        addToast('success', 'Obra removida', `"${book.title}" foi excluída do catálogo.`);
      },
    });
  };

  // CRUD Exemplares
  const handleSaveCopy = (copyObj) => {
    const exists = data.copies.some((c) => c.id === copyObj.id);
    const nextCopies = exists
      ? data.copies.map((c) => (c.id === copyObj.id ? copyObj : c))
      : [...data.copies, copyObj];
    storageService.saveCopies(nextCopies);
    setData((prev) => ({ ...prev, copies: nextCopies }));
    setCopyModal({ open: false, book: null, copy: null });
    addToast(
      'success',
      exists ? 'Exemplar atualizado!' : 'Exemplar adicionado!',
      `Tombamento ${copyObj.code} salvo com sucesso.`
    );
  };

  const handleRequestDeleteCopy = (copy) => {
    setConfirmState({
      open: true,
      title: 'Excluir exemplar físico?',
      description: `O exemplar ${copy.code} será removido permanentemente do acervo.`,
      confirmLabel: 'Excluir Exemplar',
      tone: 'danger',
      onConfirm: () => {
        const nextCopies = data.copies.filter((c) => c.id !== copy.id);
        storageService.saveCopies(nextCopies);
        setData((prev) => ({ ...prev, copies: nextCopies }));
        setConfirmState((s) => ({ ...s, open: false }));
        addToast('success', 'Exemplar excluído', `Tombamento ${copy.code} removido.`);
      },
    });
  };

  // Empréstimos e Devoluções
  const handleCreateLoan = ({ copyId, bookId, userId, loanDate, dueDate }) => {
    const newLoan = {
      id: generateId('ln'),
      copyId,
      bookId,
      userId,
      loanDate,
      dueDate,
      returnDate: null,
      status: 'active',
    };
    const nextLoans = [newLoan, ...data.loans];
    const nextCopies = data.copies.map((c) =>
      c.id === copyId ? { ...c, status: 'Emprestado' } : c
    );
    storageService.saveLoans(nextLoans);
    storageService.saveCopies(nextCopies);
    setData((prev) => ({ ...prev, loans: nextLoans, copies: nextCopies }));
    setLoanModal({ open: false, copyId: null });

    const cp = data.copies.find((c) => c.id === copyId);
    const usr = data.users.find((u) => u.id === userId);
    addToast(
      'success',
      'Empréstimo registrado!',
      `${cp?.code} emprestado para ${usr?.name} até ${formatDateBR(dueDate)}.`
    );
  };

  const handleReturnLoan = (loanId) => {
    const loan = data.loans.find((l) => l.id === loanId);
    if (!loan || loan.status === 'returned') return;
    const todayISO = toISODate(new Date());

    const nextLoans = data.loans.map((l) =>
      l.id === loanId ? { ...l, status: 'returned', returnDate: todayISO } : l
    );
    const nextCopies = data.copies.map((c) =>
      c.id === loan.copyId ? { ...c, status: 'Disponível' } : c
    );
    storageService.saveLoans(nextLoans);
    storageService.saveCopies(nextCopies);
    setData((prev) => ({ ...prev, loans: nextLoans, copies: nextCopies }));

    const cp = data.copies.find((c) => c.id === loan.copyId);
    addToast(
      'success',
      'Devolução registrada!',
      `Exemplar ${cp?.code} voltou ao status Disponível.`
    );
  };

  // Usuários
  const handleSaveUser = (userObj) => {
    const exists = data.users.some((u) => u.id === userObj.id);
    const nextUsers = exists
      ? data.users.map((u) => (u.id === userObj.id ? userObj : u))
      : [...data.users, userObj];
    storageService.saveUsers(nextUsers);
    setData((prev) => ({ ...prev, users: nextUsers }));
    addToast(
      'success',
      exists ? 'Usuário atualizado!' : 'Usuário criado!',
      `${userObj.name} (${ROLE_LABELS[userObj.role]}).`
    );
  };

  const handleToggleUserActive = (userId) => {
    const nextUsers = data.users.map((u) =>
      u.id === userId ? { ...u, active: !u.active } : u
    );
    storageService.saveUsers(nextUsers);
    setData((prev) => ({ ...prev, users: nextUsers }));
    const target = nextUsers.find((u) => u.id === userId);
    addToast(
      target.active ? 'success' : 'warning',
      target.active ? 'Usuário reativado' : 'Usuário desativado',
      target.name
    );
  };

  const handleRequestDeleteUser = (user) => {
    const hasActiveLoan = data.loans.some(
      (l) => l.userId === user.id && l.status === 'active'
    );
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
      description: `O cadastro de "${user.name}" será removido permanentemente do sistema.`,
      confirmLabel: 'Excluir Usuário',
      tone: 'danger',
      onConfirm: () => {
        const nextUsers = data.users.filter((u) => u.id !== user.id);
        storageService.saveUsers(nextUsers);
        setData((prev) => ({ ...prev, users: nextUsers }));
        setConfirmState((s) => ({ ...s, open: false }));
        addToast('success', 'Usuário excluído', `"${user.name}" foi removido.`);
      },
    });
  };

  const handleResetDemo = () => {
    setConfirmState({
      open: true,
      title: 'Zerar banco de dados?',
      description:
        'Isso apagará todos os títulos, exemplares, empréstimos e usuários cadastrados, mantendo apenas o Administrador inicial.',
      confirmLabel: 'Zerar Banco',
      tone: 'danger',
      onConfirm: () => {
        const fresh = storageService.resetAll();
        setData(fresh);
        setSelectedBookId(null);
        setConfirmState((s) => ({ ...s, open: false }));
        addToast('info', 'Banco zerado', 'Todos os registros foram limpos.');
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

  // Se não autenticado, exibe tela Split-Screen
  if (!currentUser) {
    return (
      <>
        <AuthScreen onLogin={handleLogin} onRegister={handleRegister} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const overdueCount = data.loans.filter((l) => {
    if (l.status !== 'active') return false;
    if (currentUser.role !== 'admin' && l.userId !== currentUser.id) return false;
    return getOverdueDays(l.dueDate) > 0;
  }).length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'catalog', label: 'Catálogo do Acervo', icon: BookOpen },
    {
      id: 'loans',
      label: 'Empréstimos',
      icon: ArrowLeftRight,
      badge: overdueCount > 0 ? overdueCount : null,
    },
    ...(currentUser.role === 'admin'
      ? [{ id: 'users', label: 'Usuários', icon: Users }]
      : []),
  ];

  const selectedBook = data.books.find((b) => b.id === selectedBookId) || null;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {/* Backdrop Mobile */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar Retrátil */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen bg-white border-r border-[#E2E8F0] flex flex-col transition-all duration-200 ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
        } ${mobileMenuOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Logo */}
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

        {/* Navegação */}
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

        {/* Rodapé do Sidebar */}
        <div className="p-3 border-t border-[#E2E8F0] space-y-2">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-500">
              <span
                className={`w-2 h-2 rounded-full ${
                  syncStatus === 'online'
                    ? 'bg-emerald-500'
                    : syncStatus === 'error'
                    ? 'bg-rose-500'
                    : 'bg-amber-400 animate-pulse'
                }`}
              />
              {syncStatus === 'online'
                ? 'Nuvem conectada'
                : syncStatus === 'error'
                ? 'Modo offline (cache local)'
                : 'Conectando à nuvem...'}
            </div>
          )}
          {!sidebarCollapsed && (
            <button
              onClick={handleResetDemo}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Zerar Banco de Dados
            </button>
          )}
          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-[#E2E8F0]">
            <div className="w-8 h-8 rounded-lg bg-[#6366F1] text-white font-bold text-xs flex items-center justify-center shrink-0">
              {currentUser.name.slice(0, 2).toUpperCase()}
            </div>
            {!sidebarCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">{currentUser.name}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  {ROLE_LABELS[currentUser.role]}
                </p>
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

      {/* Conteúdo Principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar Mobile */}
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
          <span
            className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${ROLE_STYLES[currentUser.role]}`}
          >
            {ROLE_LABELS[currentUser.role]}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardView
              currentUser={currentUser}
              books={data.books}
              copies={data.copies}
              loans={data.loans}
              users={data.users}
              onReturnLoan={handleReturnLoan}
              onNavigate={navigateTo}
              onOpenNewLoan={(copyId) => setLoanModal({ open: true, copyId })}
              onSelectBook={handleSelectBook}
            />
          )}

          {activePage === 'catalog' && (
            <CatalogView
              currentUser={currentUser}
              books={data.books}
              copies={data.copies}
              searchQuery={catalogSearch}
              setSearchQuery={setCatalogSearch}
              onSelectBook={handleSelectBook}
              onOpenNewBook={() => setBookModal({ open: true, book: null })}
            />
          )}

          {activePage === 'book-detail' && selectedBook && (
            <BookDetailView
              currentUser={currentUser}
              book={selectedBook}
              copies={data.copies}
              loans={data.loans}
              users={data.users}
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
              currentUser={currentUser}
              books={data.books}
              copies={data.copies}
              loans={data.loans}
              users={data.users}
              onOpenNewLoan={(copyId) => setLoanModal({ open: true, copyId })}
              onReturnLoan={handleReturnLoan}
              onSelectBook={handleSelectBook}
            />
          )}

          {activePage === 'users' && currentUser.role === 'admin' && (
            <UsersView
              currentUser={currentUser}
              users={data.users}
              onSaveUser={handleSaveUser}
              onToggleActive={handleToggleUserActive}
              onDeleteUser={handleRequestDeleteUser}
            />
          )}
        </main>
      </div>

      {/* Modais */}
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
        existingCopies={data.copies}
        onClose={() => setCopyModal({ open: false, book: null, copy: null })}
        onSave={handleSaveCopy}
      />

      <LoanModal
        isOpen={loanModal.open}
        preselectedCopyId={loanModal.copyId}
        books={data.books}
        copies={data.copies}
        users={data.users}
        onClose={() => setLoanModal({ open: false, copyId: null })}
        onCreateLoan={handleCreateLoan}
      />

      <ConfirmModal
        isOpen={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        tone={confirmState.tone}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
