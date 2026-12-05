import { addDays } from '../utils/formatters';

export function createSeedData() {
  const today = new Date();

  const users = [
    {
      id: 'usr_admin',
      name: 'Administrador',
      username: 'admin',
      email: 'admin@biblioflow.com',
      password: '123',
      role: 'admin',
      active: true,
      createdAt: addDays(today, -120),
    },
  ];

  // Base 100% vazia pronta para cadastro real do acervo
  const books = [];
  const copies = [];
  const loans = [];

  return { users, books, copies, loans };
}
