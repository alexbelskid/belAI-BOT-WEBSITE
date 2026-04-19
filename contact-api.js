const http = require('http');
const fs = require('fs');
const path = require('path');

const CONTACTS_FILE = '/var/www/belagent-landing/contacts.json';
const PORT = 3099;

const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'POST' && req.url === '/api/contact') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        // Validate required fields
        if (!data.name || !data.contact) {
          res.writeHead(400);
          res.end(JSON.stringify({ error: 'name and contact are required' }));
          return;
        }
        // Sanitize — only keep expected fields
        const entry = {
          name: String(data.name).slice(0, 200),
          contact: String(data.contact).slice(0, 200),
          message: String(data.message || '').slice(0, 2000),
          timestamp: new Date().toISOString()
        };

        // Read existing contacts
        let contacts = [];
        try {
          contacts = JSON.parse(fs.readFileSync(CONTACTS_FILE, 'utf8'));
        } catch { /* file doesn't exist yet */ }

        contacts.push(entry);
        fs.writeFileSync(CONTACTS_FILE, JSON.stringify(contacts, null, 2));

        console.log(`[${entry.timestamp}] New contact: ${entry.name} (${entry.contact})`);
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true }));
      } catch (err) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
  } else {
    res.writeHead(404);
    res.end(JSON.stringify({ error: 'Not found' }));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Contact API listening on 127.0.0.1:${PORT}`);
});
