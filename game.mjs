import Player from './Player.mjs';
import Collectible from './Collectible.mjs';

const socket = io();
const canvas = document.getElementById('game-window');
const context = canvas.getContext('2d');

let myId = null;
let players = {};
let collectible = null;

socket.on('init', (data) => {
  myId = data.id;
  players = {};
  for (const id in data.players) {
    players[id] = new Player(data.players[id]);
  }
  collectible = data.collectible ? new Collectible(data.collectible) : null;
  render();
});

socket.on('new-player', (playerData) => {
  players[playerData.id] = new Player(playerData);
  render();
});

socket.on('player-update', (playerData) => {
  players[playerData.id] = new Player(playerData);
  render();
});

socket.on('collectible-update', (itemData) => {
  collectible = new Collectible(itemData);
  render();
});

socket.on('remove-player', (id) => {
  delete players[id];
  render();
});

document.addEventListener('keydown', (e) => {
  if (!myId || !players[myId]) return;
  let dir = null;
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dir = 'up';
  if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dir = 'down';
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dir = 'left';
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dir = 'right';
  if (dir) {
    socket.emit('move', { dir, speed: 5 });
  }
});

function render() {
  context.clearRect(0, 0, canvas.width, canvas.height);

  if (collectible) {
    context.fillStyle = 'gold';
    context.fillRect(collectible.x, collectible.y, 15, 15);
  }

  const allPlayers = Object.values(players);
  for (const p of allPlayers) {
    context.fillStyle = p.id === myId ? 'blue' : 'red';
    context.fillRect(p.x, p.y, 20, 20);

    context.fillStyle = 'black';
    context.font = '12px Arial';
    context.fillText(p.calculateRank(allPlayers), p.x, p.y - 5);
  }
}
