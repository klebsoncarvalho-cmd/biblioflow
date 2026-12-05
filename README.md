# BiblioFlow — Gestão de Acervo Bibliográfico e Controle de Empréstimos

Aplicação web modular em **React + Vite + Tailwind CSS + Lucide React**, com persistência desacoplada via `localStorage` (`src/services/storageService.js`) pronta para migração para Supabase/PostgreSQL.

## Como executar localmente

```bash
npm install
npm run dev
```

## Conta Inicial Cadastrada

- **Administrador**: usuário `admin` | senha `123`

## Estrutura de Pastas

```text
biblioflow/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── src/
    ├── main.jsx
    ├── index.css
    ├── App.jsx
    ├── constants/uiConstants.js
    ├── data/seedData.js
    ├── services/storageService.js
    ├── utils/formatters.js
    └── components/
        ├── AuthScreen.jsx
        ├── BookDetailView.jsx
        ├── BookModal.jsx
        ├── CatalogView.jsx
        ├── ConfirmModal.jsx
        ├── CopyModal.jsx
        ├── DashboardView.jsx
        ├── LoanModal.jsx
        ├── LoansView.jsx
        ├── ToastContainer.jsx
        └── UsersView.jsx
```
