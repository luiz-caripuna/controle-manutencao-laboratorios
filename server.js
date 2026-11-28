const path = require('path');
const express = require('express');
const cors = require('cors');
const { openDatabase, ensureSchema, run, get, all } = require('./database/db');

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let db;

const VALID_STATUSES = ['Operacional', 'Em Manutenção', 'Com Defeito'];

function parsePositiveInt(value) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validateEquipamentoPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['Corpo da requisição inválido.'], data: null };
  }

  const errors = [];
  const nome = typeof body.nome === 'string' ? body.nome.trim() : '';
  const patrimonio = typeof body.patrimonio === 'string' ? body.patrimonio.trim().toUpperCase() : '';
  const fabricante = typeof body.fabricante === 'string' ? body.fabricante.trim() : '';
  const status = typeof body.status === 'string' ? body.status.trim() : '';
  const proximaRevisao = typeof body.proxima_revisao === 'string' ? body.proxima_revisao.trim() : '';
  const observacoes = typeof body.observacoes === 'string' ? body.observacoes.trim() : '';

  if (!nome) errors.push('O campo "nome" é obrigatório.');
  if (!patrimonio) errors.push('O campo "patrimonio" é obrigatório.');
  if (!fabricante) errors.push('O campo "fabricante" é obrigatório.');

  const laboratorioId = parsePositiveInt(body.laboratorio_id);
  if (!laboratorioId) {
    errors.push('O campo "laboratorio_id" é obrigatório e deve ser um número inteiro positivo.');
  }

  if (!VALID_STATUSES.includes(status)) {
    errors.push(
      `O campo "status" é obrigatório e deve ser um de: ${VALID_STATUSES.join(', ')}.`
    );
  }

  if (!isValidIsoDate(proximaRevisao)) {
    errors.push('O campo "proxima_revisao" é obrigatório no formato YYYY-MM-DD.');
  }

  const custoManutencao = Number(body.custo_manutencao);
  if (
    body.custo_manutencao === undefined ||
    body.custo_manutencao === null ||
    body.custo_manutencao === '' ||
    !Number.isFinite(custoManutencao) ||
    custoManutencao < 0
  ) {
    errors.push('O campo "custo_manutencao" é obrigatório e deve ser um número >= 0.');
  }

  if (errors.length > 0) {
    return { errors, data: null };
  }

  return {
    errors: [],
    data: {
      nome,
      patrimonio,
      laboratorio_id: laboratorioId,
      fabricante,
      status,
      proxima_revisao: proximaRevisao,
      custo_manutencao: Number(custoManutencao.toFixed(2)),
      observacoes,
    },
  };
}

const EQUIPAMENTO_SELECT = `
  SELECT
    e.id,
    e.nome,
    e.patrimonio,
    e.laboratorio_id,
    l.nome AS laboratorio_nome,
    l.bloco AS laboratorio_bloco,
    l.responsavel AS laboratorio_responsavel,
    e.fabricante,
    e.status,
    e.proxima_revisao,
    e.custo_manutencao,
    e.observacoes,
    e.atualizado_em
  FROM equipamentos e
  INNER JOIN laboratorios l ON l.id = e.laboratorio_id
`;

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/laboratorios', async (_req, res, next) => {
  try {
    const laboratorios = await all(
      db,
      'SELECT id, nome, bloco, responsavel, criado_em FROM laboratorios ORDER BY nome ASC'
    );
    res.json(laboratorios);
  } catch (err) {
    next(err);
  }
});

app.post('/api/laboratorios', async (req, res, next) => {
  try {
    const body = req.body || {};
    const nome = typeof body.nome === 'string' ? body.nome.trim() : '';
    const bloco = typeof body.bloco === 'string' ? body.bloco.trim() : '';
    const responsavel = typeof body.responsavel === 'string' ? body.responsavel.trim() : '';

    if (!nome) {
      return res.status(400).json({ erro: 'O campo "nome" do laboratório é obrigatório.' });
    }
    if (!bloco) {
      return res.status(400).json({ erro: 'O campo "bloco" do laboratório é obrigatório.' });
    }
    if (!responsavel) {
      return res.status(400).json({ erro: 'O campo "responsavel" do laboratório é obrigatório.' });
    }

    const result = await run(
      db,
      'INSERT INTO laboratorios (nome, bloco, responsavel) VALUES (?, ?, ?)',
      [nome, bloco, responsavel]
    );
    const created = await get(
      db,
      'SELECT id, nome, bloco, responsavel, criado_em FROM laboratorios WHERE id = ?',
      [result.lastID]
    );
    return res.status(201).json(created);
  } catch (err) {
    if (err && err.code === 'SQLITE_CONSTRAINT') {
      return res.status(409).json({ erro: 'Já existe um laboratório cadastrado com este nome.' });
    }
    return next(err);
  }
});

app.get('/api/relatorios/laboratorios', async (_req, res, next) => {
  try {
    const porLaboratorio = await all(
      db,
      `
      SELECT
        l.id,
        l.nome,
        l.bloco,
        COUNT(e.id) AS total_equipamentos,
        COALESCE(SUM(CASE WHEN e.status = 'Operacional' THEN 1 ELSE 0 END), 0) AS operacionais,
        COALESCE(SUM(CASE WHEN e.status = 'Em Manutenção' THEN 1 ELSE 0 END), 0) AS em_manutencao,
        COALESCE(SUM(CASE WHEN e.status = 'Com Defeito' THEN 1 ELSE 0 END), 0) AS com_defeito,
        ROUND(COALESCE(SUM(e.custo_manutencao), 0), 2) AS custo_total_manutencao
      FROM laboratorios l
      LEFT JOIN equipamentos e ON e.laboratorio_id = l.id
      GROUP BY l.id, l.nome, l.bloco
      ORDER BY l.nome ASC
      `
    );

    const resumo = await get(
      db,
      `
      SELECT
        COUNT(id) AS total_equipamentos,
        COALESCE(SUM(CASE WHEN status = 'Operacional' THEN 1 ELSE 0 END), 0) AS operacionais,
        COALESCE(SUM(CASE WHEN status != 'Operacional' THEN 1 ELSE 0 END), 0) AS pendentes_manutencao,
        ROUND(COALESCE(SUM(custo_manutencao), 0), 2) AS custo_total_manutencao
      FROM equipamentos
      `
    );

    res.json({ resumo, laboratorios: porLaboratorio });
  } catch (err) {
    next(err);
  }
});

app.get('/api/equipamentos', async (req, res, next) => {
  try {
    const whereClauses = [];
    const params = [];

    const nome = typeof req.query.nome === 'string' ? req.query.nome.trim() : '';
    if (nome) {
      whereClauses.push('(e.nome LIKE ? OR e.patrimonio LIKE ? OR e.fabricante LIKE ?)');
      const term = `%${nome}%`;
      params.push(term, term, term);
    }

    if (req.query.laboratorio_id !== undefined && req.query.laboratorio_id !== '') {
      const labId = parsePositiveInt(req.query.laboratorio_id);
      if (!labId) {
        return res.status(400).json({ erro: 'Parâmetro "laboratorio_id" inválido.' });
      }
      whereClauses.push('e.laboratorio_id = ?');
      params.push(labId);
    }

    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    if (status) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ erro: 'Parâmetro "status" inválido.' });
      }
      whereClauses.push('e.status = ?');
      params.push(status);
    }

    if (req.query.pendente_manutencao === 'true' || req.query.pendente_manutencao === '1') {
      whereClauses.push("e.status != 'Operacional'");
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const sortColumns = {
      id: 'e.id',
      nome: 'e.nome',
      patrimonio: 'e.patrimonio',
      status: 'e.status',
      proxima_revisao: 'e.proxima_revisao',
      custo_manutencao: 'e.custo_manutencao',
      laboratorio: 'l.nome',
      atualizado_em: 'e.atualizado_em',
    };
    const sortKey = typeof req.query.sort === 'string' ? req.query.sort : 'id';
    const sortColumn = sortColumns[sortKey] || 'e.id';
    const orderParam = typeof req.query.order === 'string' ? req.query.order.toLowerCase() : '';
    const sortOrder =
      orderParam === 'asc' || orderParam === 'desc'
        ? orderParam.toUpperCase()
        : sortKey === 'id'
          ? 'DESC'
          : 'ASC';

    const page = parsePositiveInt(req.query.page) || 1;
    const rawLimit = parsePositiveInt(req.query.limit) || 8;
    const limit = Math.min(rawLimit, 100);
    const offset = (page - 1) * limit;

    const countRow = await get(
      db,
      `SELECT COUNT(*) AS total FROM equipamentos e INNER JOIN laboratorios l ON l.id = e.laboratorio_id ${whereSql}`,
      params
    );
    const total = countRow ? countRow.total : 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const rows = await all(
      db,
      `${EQUIPAMENTO_SELECT} ${whereSql} ORDER BY ${sortColumn} ${sortOrder}, e.id DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return res.json({
      data: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    return next(err);
  }
});

app.get('/api/equipamentos/:id', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ erro: 'ID do equipamento inválido.' });
    }

    const equipamento = await get(db, `${EQUIPAMENTO_SELECT} WHERE e.id = ?`, [id]);
    if (!equipamento) {
      return res.status(404).json({ erro: 'Equipamento não encontrado.' });
    }

    return res.json(equipamento);
  } catch (err) {
    return next(err);
  }
});

app.post('/api/equipamentos', async (req, res, next) => {
  try {
    const { errors, data } = validateEquipamentoPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ erro: errors[0], detalhes: errors });
    }

    const lab = await get(db, 'SELECT id FROM laboratorios WHERE id = ?', [data.laboratorio_id]);
    if (!lab) {
      return res.status(400).json({ erro: 'O laboratório informado não existe.' });
    }

    const result = await run(
      db,
      `INSERT INTO equipamentos
        (nome, patrimonio, laboratorio_id, fabricante, status, proxima_revisao, custo_manutencao, observacoes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.nome,
        data.patrimonio,
        data.laboratorio_id,
        data.fabricante,
        data.status,
        data.proxima_revisao,
        data.custo_manutencao,
        data.observacoes,
      ]
    );

    const created = await get(db, `${EQUIPAMENTO_SELECT} WHERE e.id = ?`, [result.lastID]);
    return res.status(201).json(created);
  } catch (err) {
    if (err && err.code === 'SQLITE_CONSTRAINT') {
      return res
        .status(409)
        .json({ erro: 'Já existe um equipamento cadastrado com este número de patrimônio.' });
    }
    return next(err);
  }
});

app.put('/api/equipamentos/:id', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ erro: 'ID do equipamento inválido.' });
    }

    const existing = await get(db, 'SELECT id FROM equipamentos WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ erro: 'Equipamento não encontrado.' });
    }

    const { errors, data } = validateEquipamentoPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ erro: errors[0], detalhes: errors });
    }

    const lab = await get(db, 'SELECT id FROM laboratorios WHERE id = ?', [data.laboratorio_id]);
    if (!lab) {
      return res.status(400).json({ erro: 'O laboratório informado não existe.' });
    }

    await run(
      db,
      `UPDATE equipamentos
       SET nome = ?,
           patrimonio = ?,
           laboratorio_id = ?,
           fabricante = ?,
           status = ?,
           proxima_revisao = ?,
           custo_manutencao = ?,
           observacoes = ?,
           atualizado_em = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        data.nome,
        data.patrimonio,
        data.laboratorio_id,
        data.fabricante,
        data.status,
        data.proxima_revisao,
        data.custo_manutencao,
        data.observacoes,
        id,
      ]
    );

    const updated = await get(db, `${EQUIPAMENTO_SELECT} WHERE e.id = ?`, [id]);
    return res.json(updated);
  } catch (err) {
    if (err && err.code === 'SQLITE_CONSTRAINT') {
      return res
        .status(409)
        .json({ erro: 'Já existe outro equipamento cadastrado com este número de patrimônio.' });
    }
    return next(err);
  }
});

app.delete('/api/equipamentos/:id', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ erro: 'ID do equipamento inválido.' });
    }

    const result = await run(db, 'DELETE FROM equipamentos WHERE id = ?', [id]);
    if (result.changes === 0) {
      return res.status(404).json({ erro: 'Equipamento não encontrado.' });
    }

    return res.json({ mensagem: 'Equipamento excluído com sucesso.', id });
  } catch (err) {
    return next(err);
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ erro: 'Rota da API não encontrada.' });
});

app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição.' });
  }
  console.error('Erro inesperado no servidor:', err);
  return res.status(500).json({ erro: 'Erro interno do servidor.' });
});

async function start() {
  db = await openDatabase();
  await ensureSchema(db);
  app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Falha ao iniciar o servidor:', err);
  process.exit(1);
});
