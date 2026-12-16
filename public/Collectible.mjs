class Collectible {
  constructor({ x = 10, y = 10, value = 1, id = Date.now() } = {}) {
    this.x = x;
    this.y = y;
    this.value = value;
    this.id = id;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Collectible;
}

export default Collectible;
