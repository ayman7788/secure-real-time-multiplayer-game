class Player {
  constructor({ x = 10, y = 10, score = 0, id = Date.now(), avatar = '' } = {}) {
    this.x = x;
    this.y = y;
    this.score = score;
    this.id = id;
    this.avatar = avatar;
  }

  movePlayer(dir, speed) {
    if (dir === 'up' || dir === 'north') this.y -= speed;
    if (dir === 'down' || dir === 'south') this.y += speed;
    if (dir === 'left' || dir === 'west') this.x -= speed;
    if (dir === 'right' || dir === 'east') this.x += speed;
  }

  collision(item) {
    if (!item) return false;
    return this.x === item.x && this.y === item.y;
  }

  calculateRank(arr) {
    if (!Array.isArray(arr) || arr.length === 0) {
      return `Rank: 1/1`;
    }
    const sorted = [...arr].sort((a, b) => (b.score || 0) - (a.score || 0));
    const index = sorted.findIndex((p) => p.id === this.id);
    const rank = index === -1 ? sorted.length : index + 1;
    return `Rank: ${rank}/${sorted.length}`;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Player;
}

export default Player;
