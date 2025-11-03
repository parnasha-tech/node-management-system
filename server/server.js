const express = require('express');
const cors = require('cors');
const multer = require('multer');
const axios = require('axios');
const { pool, initDB } = require('./db');
const path = require('path');

const app = express();
app.use(express.json());
app.use(cors());

// Initialize DB
initDB().then(() => {
  console.log('[CMS] Database initialized');
}).catch((err) => {
  console.error('[CMS] Database initialization failed', err);
});

// Configure multer for file uploads
const upload = multer({ dest: path.join(__dirname, 'upload') });


// 1️ REGISTER / CONNECT NODE
app.post('/register', async (req, res) => {
  const { nodeId, ip, port } = req.body;

  if (!nodeId || !ip || !port) {
    return res.status(400).json({ message: 'Missing node details' });
  }

  try {
    console.log(`[CMS] Register request: nodeId=${nodeId}, ip=${ip}, port=${port}`);
    await pool.query(
      `INSERT INTO nodes (node_id, ip, port, connected, last_upload_status)
       VALUES ($1, $2, $3, true, $4)
       ON CONFLICT (node_id)
       DO UPDATE SET ip = EXCLUDED.ip, port = EXCLUDED.port, connected = true`,
      [nodeId, ip, port, 'N/A']
    );
    console.log(`[CMS] Node connected: ${nodeId}`);
    res.json({ message: `✅ Node ${nodeId} connected successfully` });
  } catch (err) {
    console.error('[CMS] Register failed', err);
    res.status(500).json({ error: err.message });
  }
});


// 2️ DISCONNECT NODE
app.post('/disconnect', async (req, res) => {
  const { nodeId } = req.body;
  if (!nodeId) return res.status(400).json({ message: 'Missing nodeId' });

  try {
    console.log(`[CMS] Disconnect request: nodeId=${nodeId}`);
    await pool.query(`UPDATE nodes SET connected = false WHERE node_id = $1`, [nodeId]);
    console.log(`[CMS] Node disconnected: ${nodeId}`);
    res.json({ message: `🔌 Node ${nodeId} disconnected` });
  } catch (err) {
    console.error('[CMS] Disconnect failed', err);
    res.status(500).json({ error: err.message });
  }
});


// 3️ UPLOAD FILE TO ALL CONNECTED NODES
app.post('/upload', upload.single('file'), async (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ message: 'File missing' });

  try {
    console.log(`[CMS] Upload received: filename=${file.originalname}, storedPath=${file.path}, size=${file.size}B`);
    // Fetch all connected nodes
    const { rows: nodes } = await pool.query(`SELECT * FROM nodes WHERE connected = true`);
    console.log(`[CMS] Connected nodes: ${nodes.length}`);

    // Loop through nodes and upload the file
    for (const node of nodes) {
      const nodeUrl = `http://${node.ip}:${node.port}/upload`;
      console.log(`[CMS] → Sending file reference to node=${node.node_id} url=${nodeUrl}`);
      try {
        const response = await axios.post(nodeUrl, {
          filePath: file.path,
        }, { timeout: 5000 });

        console.log(`[CMS] ← Node responded: node=${node.node_id} status=${response.data?.status}`);

        await pool.query(
          `UPDATE nodes SET last_upload_status = $1 WHERE node_id = $2`,
          [response.data.status, node.node_id]
        );
      } catch (err) {
        console.error(`[CMS] Node upload failed: node=${node.node_id}`, err.message);
        await pool.query(
          `UPDATE nodes SET last_upload_status = $1 WHERE node_id = $2`,
          ['FAILED', node.node_id]
        );
      }
    }

    console.log('[CMS] Upload dispatch completed for all connected nodes');
    res.json({ message: '📤 File uploaded to all connected nodes' });
  } catch (err) {
    console.error('[CMS] Upload handling failed', err);
    res.status(500).json({ error: err.message });
  }
});


app.get('/nodes', async (req, res) => {
  try {
    const { rows } = await pool.query(`SELECT * FROM nodes ORDER BY node_id ASC`);
    console.log(`[CMS] Nodes requested: count=${rows.length}`);
    res.json(rows);
  } catch (err) {
    console.error('[CMS] Get nodes failed', err);
    res.status(500).json({ error: err.message });
  }
});


const PORT = 4000;
app.listen(PORT, () => console.log(`🧠 CMS running on port ${PORT}`));


