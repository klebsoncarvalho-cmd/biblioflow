# BiblioFlow — Gestão de Acervo Bibliográfico e Controle de Empréstimos

Aplicação web em **React + Vite + Tailwind CSS + Firebase Authentication + Cloud Firestore**, pronta para publicação no GitHub Pages.

## Configuração local

1. Copie `.env.example` para `.env.local` e preencha as credenciais do seu projeto Firebase.
2. Instale as dependências e rode o projeto:

```bash
npm install
npm run dev
```

## Segurança e Regras do Firestore

Publique o arquivo `firestore.rules` no seu projeto Firebase. Apenas usuários autenticados no Firebase Authentication que possuam o documento `admins/{uid}` com `active: true` têm acesso ao sistema.
