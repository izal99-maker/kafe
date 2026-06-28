const http = require('http');
const server = http.createServer((req, res) => {
  res.statusCode = 200;
  res.end('Hello World');
});
server.listen(3001, () => {
  console.log('Server running at http://localhost:3001/');
});