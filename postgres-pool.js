require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/pawn_db',
});

const getClient = () => pool.connect();

module.exports = {
  query: (text, params) => pool.query(text, params),
  getClient,
  pool
};
