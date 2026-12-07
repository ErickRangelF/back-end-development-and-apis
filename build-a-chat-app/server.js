
import http from 'http';
import fs from 'fs';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = 3001;

// 1. Crear servidor HTTP

const server = http.createServer((req, res) => {
  const file = req.url === '/' ? './public/index.html' : `./public${req.url}`;

  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('File not found');
      return;
    }

    const contentType = file.endsWith('.js')
      ? 'text/javascript'
      : file.endsWith('.css')
      ? 'text/css'
      : 'text/html';

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});


// 2. Crear servidor WebSocket
const wss = new WebSocketServer({ server });

// 3. Detectar nuevas conexiones
wss.on('connection', (socket, req) => {

  // 4. Obtener nombre de usuario
  const username = new URL(req.url, "http://localhost").searchParams.get("username");

  // 5. Avisar que alguien entró
  const joinMessage = JSON.stringify({
    type: "system",
    text: `${username} joined`
  });

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(joinMessage);
    }
  });

  // 6. Recibir y distribuir mensajes
  socket.on('message', (message) => {
    const { username, text } = JSON.parse(message.toString());

    const chatMessage = JSON.stringify({
      type: 'chat',
      username,
      text
    });

    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(chatMessage);
      }
    });
  });

  // 7. Avisar que alguien salió
  socket.on('close', () => {
    const leaveMessage = JSON.stringify({
      type: "system",
      text: `${username} left`
    });

    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(leaveMessage);
      }
    });
  });
});

// 8. Iniciar servidor
server.listen(PORT, () => {
  console.log('Chat server running at http://localhost:3001');
});
