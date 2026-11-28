PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS equipamentos;
DROP TABLE IF EXISTS laboratorios;

CREATE TABLE laboratorios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL UNIQUE,
  bloco TEXT NOT NULL DEFAULT '',
  responsavel TEXT NOT NULL DEFAULT '',
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE equipamentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  patrimonio TEXT NOT NULL UNIQUE,
  laboratorio_id INTEGER NOT NULL,
  fabricante TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Operacional', 'Em Manutenção', 'Com Defeito')),
  proxima_revisao TEXT NOT NULL,
  custo_manutencao REAL NOT NULL DEFAULT 0 CHECK (custo_manutencao >= 0),
  observacoes TEXT NOT NULL DEFAULT '',
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (laboratorio_id) REFERENCES laboratorios(id) ON DELETE RESTRICT
);
