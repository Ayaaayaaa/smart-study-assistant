const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = 3000;

// index.js injects a small API (state getter + action callbacks)
let api = {
  getState: () => ({ lastUpdate: Date.now() }),
  onStart: null,
  onNext: null,
  onHint: null,
  onSkip: null,
  onSubmit: null,
};

let clients = [];

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// SSE endpoint for real-time updates
app.get('/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  // Send initial state
  res.write(`data: ${JSON.stringify(api.getState())}\n\n`);

  clients.push(res);
  console.log(`✅ SSE client connected (${clients.length} total)`);

  req.on('close', () => {
    clients = clients.filter(c => c !== res);
    console.log(`❌ SSE client disconnected (${clients.length} remaining)`);
  });
});

// Health/state endpoint (useful for debugging)
app.get('/api/state', (req, res) => {
  res.json({ success: true, state: api.getState() });
});

function callAction(action, res, okMessage) {
  try {
    if (typeof action === 'function') {
      action();
      res.json({ success: true, message: okMessage });
    } else {
      res.status(500).json({ success: false, message: 'Action not available (agent not ready)' });
    }
  } catch (err) {
    console.error('❌ Web API error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
}

// Actions
app.post('/api/start', (req, res) => {
  console.log('📨 Web API: START requested');
  callAction(api.onStart, res, 'START triggered');
});


app.post('/api/next', (req, res) => {
  console.log('📨 Web API: NEXT requested');
  callAction(api.onNext, res, 'NEXT triggered');
});

app.post('/api/hint', (req, res) => {
  console.log('📨 Web API: HINT requested');
  callAction(api.onHint, res, 'HINT triggered');
});

app.post('/api/skip', (req, res) => {
  console.log('📨 Web API: SKIP requested');
  callAction(api.onSkip, res, 'SKIP triggered');
});

app.post('/api/submit', (req, res) => {
  try {
    const payload = req.body || {};
    const { answer, confidence_after, question_id } = payload;
    console.log(`📨 Web API: SUBMIT - qid="${question_id || ''}", answer="${answer}", confidence_after=${confidence_after}`);
    if (typeof api.onSubmit !== 'function') {
      return res.status(500).json({ success: false, message: 'Submit action not available (agent not ready)' });
    }
    api.onSubmit(payload);
    res.json({ success: true, message: 'Answer submitted' });
  } catch (err) {
    console.error('❌ Error in /api/submit:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Notify all connected SSE clients
function notifyClients(state) {
  const message = `data: ${JSON.stringify(state)}\n\n`;
  for (const client of clients) {
    try {
      client.write(message);
    } catch (err) {
      console.error('Error writing to SSE client:', err);
    }
  }
}

let server = null;

function start(injectedApi) {
  api = { ...api, ...injectedApi };

  server = app.listen(PORT, () => {
    console.log(`\n🚀 Web server started on http://localhost:${PORT}`);
    console.log(`📡 SSE endpoint: http://localhost:${PORT}/events`);
  });
}

function stop() {
  if (server) {
    server.close();
    console.log('🛑 Web server stopped');
  }
}

module.exports = {
  start,
  stop,
  notifyClients,
};
