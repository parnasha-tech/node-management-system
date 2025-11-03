const express = require('express');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());


const NODE_ID = process.env.NODE_ID || `node-${Math.floor(Math.random() * 10000)}`;
const PORT = Number(process.env.PORT || 5001);
const CMS_URL = process.env.CMS_URL || 'http://localhost:4000';
const NODE_IP = process.env.NODE_IP || '127.0.0.1';

const incomingDir = path.join(__dirname, 'node_uploads');
if (!fs.existsSync(incomingDir)) {
  fs.mkdirSync(incomingDir, { recursive: true });
}


async function registerWithCMS() {
  const maxAttempts = 10;
  const delayMs = 1500;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(`[NODE ${NODE_ID}] Registering with CMS: ${CMS_URL}/register`);
      await axios.post(`${CMS_URL}/register`, {
        nodeId: NODE_ID,
        ip: NODE_IP,
        port: PORT,
      }, { timeout: 3000 });
      console.log(`[NODE ${NODE_ID}] Registered with CMS as ${NODE_ID} (${NODE_IP}:${PORT})`);
      return;
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data;
      const code = err.code;
      console.error(`[NODE ${NODE_ID}] Register attempt ${attempt}/${maxAttempts} failed`, { code, status, data, message: err.message });
      if (attempt === maxAttempts) break;
      await new Promise(r => setTimeout(r, delayMs));
    }
  }
}


app.post('/upload', async (req, res) => {
  try {
    const { filePath } = req.body || {};
    console.log(`[NODE ${NODE_ID}] Upload received: filePathRef=${filePath || 'N/A'}`);
    const markerPath = path.join(incomingDir, `${Date.now()}-upload.txt`);
    fs.writeFileSync(markerPath, `Received reference to: ${filePath || 'N/A'}`);
    console.log(`[NODE ${NODE_ID}] Marker written at ${markerPath}`);
    return res.json({ status: 'SUCCESS' });
  } catch (err) {
    console.error(`[NODE ${NODE_ID}] Upload handling failed`, err);
    return res.status(500).json({ status: 'FAILED' });
  }
});

app.get('/health', (_req, res) => res.json({ ok: true }));

app.listen(PORT, async () => {
  console.log(`[NODE ${NODE_ID}] Listening on ${PORT}`);
  await registerWithCMS();
});



