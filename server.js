require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const expect = require('chai');
const socket = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');

const PlayerModule = require('./public/Player.mjs');
const CollectibleModule = require('./public/Collectible.mjs');

const Player = PlayerModule.default || PlayerModule;
const Collectible = CollectibleModule.default || CollectibleModule;
const fccTestingRoutes = require('./routes/fcctesting.js');
const runner = require('./test-runner.js');

const app = express();

app.use(helmet.noSniff());
app.use(helmet.xssFilter());
app.use(helmet.noCache());
app.use(helmet.hidePoweredBy({ setTo: 'PHP 7.4.3' }));

app.use('/public', express.static(process.cwd() + '/public'));
app.use('/assets', express.static(process.cwd() + '/assets'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

//For FCC testing purposes and enables user to connect from outside the hosting platform
app.use(cors({origin: '*'})); 

// Index page (static HTML)
app.route('/')
  .get(function (req, res) {
    res.sendFile(process.cwd() + '/views/index.html');
  }); 

//For FCC testing purposes
fccTestingRoutes(app);
    
// 404 Not Found Middleware
app.use(function(req, res, next) {
  res.status(404)
    .type('text')
    .send('Not Found');
});

const portNum = process.env.PORT || 3000;

// Set up server and tests
const server = app.listen(portNum, () => {
  console.log(`Listening on port ${portNum}`);
  if (process.env.NODE_ENV==='test') {
    console.log('Running Tests...');
    setTimeout(function () {
      try {
        runner.run();
      } catch (error) {
        console.log('Tests are not valid:');
        console.error(error);
      }
    }, 1500);
  }
});

const io = socket(server);
const players = {};
let collectible = new Collectible({
  x: 100,
  y: 100,
  value: 1,
  id: Date.now()
});

io.on('connection', (client) => {
  const newPlayer = new Player({
    x: Math.floor(Math.random() * 500) + 20,
    y: Math.floor(Math.random() * 400) + 20,
    score: 0,
    id: client.id,
    avatar: 'default.png'
  });

  players[client.id] = newPlayer;

  client.emit('init', {
    id: client.id,
    players,
    collectible
  });

  client.broadcast.emit('new-player', newPlayer);

  client.on('move', (data) => {
    const player = players[client.id];
    if (!player) return;

    player.movePlayer(data.dir, data.speed || 5);

    if (player.collision(collectible)) {
      player.score += collectible.value;
      collectible = new Collectible({
        x: Math.floor(Math.random() * 500) + 20,
        y: Math.floor(Math.random() * 400) + 20,
        value: 1,
        id: Date.now()
      });
      io.emit('collectible-update', collectible);
    }

    io.emit('player-update', player);
  });

  client.on('disconnect', () => {
    delete players[client.id];
    io.emit('remove-player', client.id);
  });
});

module.exports = app; // For testing