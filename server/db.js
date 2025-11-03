const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',       
  host: 'localhost',
  database: 'node_management',
  password: 'posgres',  
  port: 5432,             
});

const initDB = async () => {
  const client = await pool.connect();
  await client.query(`
    CREATE TABLE IF NOT EXISTS nodes (
      node_id VARCHAR(50) PRIMARY KEY,
      ip VARCHAR(50),
      port VARCHAR(10),
      connected BOOLEAN,
      last_upload_status VARCHAR(50)
    );
  `);
  client.release();
  console.log("✅ PostgreSQL table ready");
};

module.exports = { pool, initDB };


