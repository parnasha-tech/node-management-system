# node-management-system

Central Management Server (CMS) + Node App(s) with a simple React UI.

## How to run CMS, UI, and Node App

Prereqs: Node 18+, PostgreSQL with DB `node_management` (user `postgres`, password `posgres`).

1) Start CMS (backend)

```bash
cd server
npm install
npm run cms   # CMS on http://localhost:4000
```

2) Start Node Apps (in separate terminals)

```bash
cd server
npm run node1  # NODE_ID=node-1, PORT=5001
npm run node2  # NODE_ID=node-2, PORT=5002
npm run node3  # NODE_ID=node-3, PORT=5003
```

3) Start UI (frontend)

```bash
cd client
npm install
npm run dev 
```

In the UI, use the “Register node-1 / node-2 / node-3” buttons. Make sure the matching node process is running on that port; otherwise uploads to that node will fail.

## Sample cURL commands

Register a node:
```bash
curl -X POST http://localhost:4000/register \
  -H "Content-Type: application/json" \
  -d '{"nodeId":"node-1","ip":"127.0.0.1","port":5001}'
```

List nodes:
```bash
curl http://localhost:4000/nodes
```

Upload a file (CMS receives, then propagates to connected nodes):
```bash
curl -X POST http://localhost:4000/upload \
  -F file=@path/to/file.txt
```

Disconnect a node:
```bash
curl -X POST http://localhost:4000/disconnect \
  -H "Content-Type: application/json" \
  -d '{"nodeId":"node-1"}'
```
