const http = require('node:http');

const PORT = 3000;

function requestHandler(req, res) {
  if (req.method === 'GET' && req.url === '/hello-world') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Hello world');
    return;
  }
  if (req.method === 'GET' && req.url === '/good-evening') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Good evening');
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
}

const server = http.createServer(requestHandler);

if (require.main === module) {
  server.listen(PORT);
}

module.exports = { server, requestHandler, PORT };
