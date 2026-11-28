const fs = require('fs');
const path = require('path');
const { DB_PATH, openDatabase, exec, get, close } = require('./db');

async function initDatabase() {
  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');

  const db = await openDatabase();
  try {
    await exec(db, schemaSql);
    await exec(db, seedSql);

    const labCount = await get(db, 'SELECT COUNT(*) AS total FROM laboratorios');
    const equipCount = await get(db, 'SELECT COUNT(*) AS total FROM equipamentos');

    console.log(`Banco SQLite inicializado em: ${DB_PATH}`);
    console.log(`Laboratórios inseridos: ${labCount.total}`);
    console.log(`Equipamentos inseridos: ${equipCount.total}`);
  } finally {
    await close(db);
  }
}

initDatabase().catch((err) => {
  console.error('Erro ao inicializar o banco de dados:', err);
  process.exit(1);
});
