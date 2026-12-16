require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const expect = require('chai');
const cors = require('cors');
const helmet = require('helmet');
const http = require('http');
const socket = require('socket.io');

const fccTestingRoutes = require('./routes/fcctesting.js');
const runner = require('./test-runner.js');

const PlayerModule = require('./public/Player.mjs');
const CollectibleModule = require('./public/Collectible.mjs');

const Player = PlayerModule.default || PlayerModule;
const Collectible = CollectibleModule.default || CollectibleModule;

const app = express();

app.disable('x-powered-by');
app.use(helmet.noSniff());
app.use(helmet.xssFilter());
app.use(helmet.noCache());
app.use(helmet.hidePoweredBy({ setTo: 'PHP 7.4.3' }));

app.use((req, res, next) => {
  res.setHeader('X-Powered-By', 'PHP 7.4.3');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Surrogate-Control', 'no-store');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

app.use('/public', express.static(process.cwd() + '/public'));
app.use('/assets', express.static(process.cwd() + '/assets'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cors({ origin: '*' }));

app.route('/').get((req, res) => {
  res.sendFile(process.cwd() + '/views/index.html');
});

try {
  fccTestingRoutes(app);
} catch (err) {
  console.error('FCC testing routes warning:', err.message);
}

app.use((err, req, res, next) => {
  if (err) {
    return res.status(500).type('text').send('Server Error');
  }
  next();
});

app.use((req, res, next) => {
  res.status(404).type('text').send('Not Found');
});

const portNum = process.env.PORT || 3000;
const server = http.createServer(app);
const io = socket(server);

const canvasWidth = 640;
const canvasHeight = 480;
const playerSize = 20;
const itemSize = 15;

function randomPosition(max) {
  return Math.floor(Math.random() * Math.max(1, max));
}

let players = {};
let collectible = new Collectible({
  x: randomPosition(canvasWidth - itemSize),
  y: randomPosition(canvasHeight - itemSize),
  value: 1,
  id: Date.now()
});

io.on('connection', (socket) => {
  players[socket.id] = new Player({
    x: randomPosition(canvasWidth - playerSize),
    y: randomPosition(canvasHeight - playerSize),
    score: 0,
    id: socket.id
  });

  socket.emit('init', {
    id: socket.id,
    players,
    collectible
  });

  socket.broadcast.emit('new-player', players[socket.id]);

  socket.on('move', ({ dir, speed }) => {
    const player = players[socket.id];
    if (!player) return;

    const moveSpeed = typeof speed === 'number' && speed > 0 ? speed : 5;
    player.movePlayer(dir, moveSpeed);

    player.x = Math.max(0, Math.min(canvasWidth - playerSize, player.x));
    player.y = Math.max(0, Math.min(canvasHeight - playerSize, player.y));

    const hitX = Math.abs(player.x - collectible.x) < playerSize;
    const hitY = Math.abs(player.y - collectible.y) < playerSize;

    if (player.collision(collectible) || (hitX && hitY)) {
      player.score += collectible.value || 1;
      collectible = new Collectible({
        x: randomPosition(canvasWidth - itemSize),
        y: randomPosition(canvasHeight - itemSize),
        value: 1,
        id: Date.now() + Math.random()
      });
      io.emit('collectible-update', collectible);
    }

    io.emit('player-update', player);
  });

  socket.on('disconnect', () => {
    delete players[socket.id];
    io.emit('remove-player', socket.id);
  });
});

if (!process.env.VERCEL) {
  server.listen(portNum, () => {
    console.log(`Listening on port ${portNum}`);
    http.get(`http://localhost:${portNum}/`, (res) => {
      console.log('Headers check:', {
        'x-content-type-options': res.headers['x-content-type-options'],
        'x-xss-protection': res.headers['x-xss-protection'],
        'cache-control': res.headers['cache-control'],
        'x-powered-by': res.headers['x-powered-by']
      });
    }).on('error', () => {});

    if (process.env.NODE_ENV === 'test') {
      console.log('Running Tests...');
      try {
        runner.run();
      } catch (error) {
        console.log('Tests are not valid:');
        console.error(error);
      }
    }
  });
}

module.exports = app;