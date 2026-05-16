const c = document.getElementById("mycanvas");
c.width = 800;
c.height = 800;
const ctx = c.getContext("2d");

const RAIKU_IMAGES = [];
const imageSources = [
  'raiku1.png',
  'raiku2.png',
  'raiku3.png',
  'raiku4.png',
  'raiku5.png',
  'raiku6.png',
  'raiku7.png'
];

let imagesLoaded = 0;
imageSources.forEach((src, index) => {
  const img = new Image();
  img.src = src;
  img.onload = () => {
    imagesLoaded++;
    if (imagesLoaded === imageSources.length) {
      render();
    }
  };
  RAIKU_IMAGES[index] = img;
});

var grid = {
  columns: 8,
  rows: 8,
  tilewidth: 100,
  tileheight: 100,
  tiles: []
};

var choice1 = undefined;
var choice2 = undefined;
var horiz = [];
var vert = [];
var hints = [];
var score = 0;
var level = 1;
var goal = 100;
var goalcounter = 0;
var highscore = 0;
var timeLeft = 60;
var gameTimer = null;

document.getElementById("new").onclick = function() { newGame() };
window.onload = function() { newGame() };

function newGame() {
  score = 0;
  level = 1;
  goal = 100;
  goalcounter = 0;
  grid.tiles = [];

  // Initialize random jewels
  for (var i = 0; i < grid.columns; i++) {
    let layer = [];
    for (var j = 0; j < grid.rows; j++) {
      layer.push({ gem: Math.floor(Math.random() * imageSources.length), isMatch: false });
    }
    grid.tiles.push(layer);
  }

  // Replace matches
  findMatch();
  goThroughAll(addNonRepeatingTiles);

  // Update HTML
  updateUI();
  updateBar(0);

  // Timer setup
  if (gameTimer) clearInterval(gameTimer);
  timeLeft = 60;
  gameTimer = setInterval(updateTime, 1000);

  // Event listeners
  c.removeEventListener("mousedown", onMouseDown);
  c.addEventListener("mousedown", onMouseDown);
  
  document.getElementById("quit").onclick = function() { gameOver(); };
  document.getElementById("hint").onclick = function() {
    clearMarks();
    giveHint();
  };

  render();
}

function updateUI() {
  document.getElementById('goal').innerHTML = goal;
  document.getElementById('highscore').innerHTML = highscore;
  document.getElementById("score").innerHTML = score;
  document.getElementById("level").innerHTML = level;
  const timeEl = document.getElementById("timer-val");
  timeEl.innerHTML = timeLeft;
  
  if (timeLeft <= 10) {
    timeEl.classList.add("low-time");
  } else {
    timeEl.classList.remove("low-time");
  }
}

function updateTime() {
  timeLeft--;
  if (timeLeft <= 0) {
    timeLeft = 0;
    gameOver();
  }
  updateUI();
}

function render() {
  ctx.clearRect(0, 0, c.width, c.height);
  drawBackgroundGrid();
  goThroughAll(drawGems);
  if (choice1) {
    drawSelectionEffect(choice1.y * grid.tilewidth, choice1.x * grid.tileheight);
  }
}

function drawBackgroundGrid() {
  ctx.strokeStyle = "rgba(204, 255, 0, 0.1)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= grid.columns; i++) {
    ctx.beginPath();
    ctx.moveTo(i * grid.tilewidth, 0);
    ctx.lineTo(i * grid.tilewidth, c.height);
    ctx.stroke();
  }
  for (let j = 0; j <= grid.rows; j++) {
    ctx.beginPath();
    ctx.moveTo(0, j * grid.tileheight);
    ctx.lineTo(c.width, j * grid.tileheight);
    ctx.stroke();
  }
}

function drawGems(i, j) {
  const gemType = grid.tiles[i][j].gem;
  const x = j * grid.tilewidth;
  const y = i * grid.tileheight;
  const padding = 2; // Reduced padding to make icons larger
  const size = grid.tilewidth - padding * 2;

  const img = RAIKU_IMAGES[gemType % RAIKU_IMAGES.length];
  // Variations of neon green/yellow to keep gems distinguishable but on-theme
  const colors = ['#ccff00', '#e5ff00', '#b2ff00', '#ffff00', '#dfff00', '#88ff00', '#aaff00'];
  const color = colors[gemType % colors.length];

  ctx.save();
  
  // 1. Draw a subtle background glow/circle to make the icon pop
  ctx.beginPath();
  ctx.arc(x + grid.tilewidth / 2, y + grid.tileheight / 2, grid.tilewidth / 2 - 4, 0, Math.PI * 2);
  ctx.fillStyle = color + "15"; // Very faint color fill
  ctx.fill();
  
  // 2. Draw the Raiku image with a strong glow
  if (img && img.complete) {
    ctx.shadowBlur = 15;
    ctx.shadowColor = color;
    ctx.drawImage(img, x + padding, y + padding, size, size);
  } else {
    // Fallback if image not loaded
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + grid.tilewidth/2, y + grid.tileheight/2, size/2, 0, Math.PI*2);
    ctx.fill();
  }
  
  // 3. Add a small color indicator (dot) in the corner to help distinguish
  ctx.beginPath();
  ctx.arc(x + grid.tilewidth - 6, y + 6, 3, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  
  ctx.restore();
}

function drawSelectionEffect(x, y) {
  ctx.save();
  ctx.strokeStyle = "var(--primary-neon)";
  ctx.shadowBlur = 20;
  ctx.shadowColor = "var(--primary-neon)";
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.strokeRect(x + 2, y + 2, grid.tilewidth - 4, grid.tileheight - 4);
  
  // Add corner accents
  const len = 8;
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 2 + len); ctx.lineTo(x + 2, y + 2); ctx.lineTo(x + 2 + len, y + 2);
  ctx.moveTo(x + grid.tilewidth - 2 - len, y + 2); ctx.lineTo(x + grid.tilewidth - 2, y + 2); ctx.lineTo(x + grid.tilewidth - 2, y + 2 + len);
  ctx.moveTo(x + grid.tilewidth - 2, y + grid.tileheight - 2 - len); ctx.lineTo(x + grid.tilewidth - 2, y + grid.tileheight - 2); ctx.lineTo(x + grid.tilewidth - 2 - len, y + grid.tileheight - 2);
  ctx.moveTo(x + 2 + len, y + grid.tileheight - 2); ctx.lineTo(x + 2, y + grid.tileheight - 2); ctx.lineTo(x + 2, y + grid.tileheight - 2 - len);
  ctx.stroke();
  ctx.restore();
}

function goThroughAll(func) {
  for (let i = 0; i < grid.columns; i++) {
    for (let j = 0; j < grid.rows; j++) {
      func(i, j);
    }
  }
}

function addRandomTile(i, j) {
  let color1 = i < 7 ? grid.tiles[i + 1][j].gem : -1;
  let color2 = j < 7 ? grid.tiles[i][j + 1].gem : -1;
  let color3 = i > 0 ? grid.tiles[i - 1][j].gem : -1;
  let color4 = j > 0 ? grid.tiles[i][j - 1].gem : -1;

  let possiblecolors = [0, 1, 2, 3, 4, 5, 6].filter(num => num !== color1 && num !== color2 && num !== color3 && num !== color4);
  grid.tiles[i][j].gem = possiblecolors[Math.floor(Math.random() * possiblecolors.length)];
}

function addNonRepeatingTiles(i, j) {
  if (grid.tiles[i][j].isMatch === true) {
    addRandomTile(i, j);
    grid.tiles[i][j].isMatch = false;
  }
}

function clearMarks() {
  choice1 = undefined;
  choice2 = undefined;
  render();
}

function onMouseDown(e) {
  let pos = getClickPos(c, e);
  if (choice1 == undefined) {
    choice1 = { x: pos.x, y: pos.y };
    render();
  } else {
    choice2 = { x: pos.x, y: pos.y };
    if (adjacentTiles(choice1.x, choice1.y, choice2.x, choice2.y)) {
      swapTiles(choice1.x, choice1.y, choice2.x, choice2.y);
      findMatch();
      if (horiz.length > 0 || vert.length > 0) {
        adjustTiles();
      } else {
        swapTiles(choice1.x, choice1.y, choice2.x, choice2.y);
      }
    }
    choice1 = undefined;
    choice2 = undefined;
    
    findMatch();
    while (horiz.length > 0 || vert.length > 0) {
      adjustTiles();
      findMatch();
    }
    
    updateUI();
    render();
    
    doMovesExist();
    if (hints.length == 0) {
      gameOver();
    }
    
    if (goalcounter >= goal) {
      updateBar(1);
      levelUp();
    } else {
      updateBar(goalcounter / goal);
    }
  }
}

function getClickPos(c, e) {
  const rect = c.getBoundingClientRect();
  return {
    y: Math.floor((e.clientX - rect.left) / (rect.width / grid.columns)),
    x: Math.floor((e.clientY - rect.top) / (rect.height / grid.rows))
  };
}

function swapTiles(i, j, i2, j2) {
  let c1 = grid.tiles[i][j].gem;
  let c2 = grid.tiles[i2][j2].gem;
  grid.tiles[i][j].gem = c2;
  grid.tiles[i2][j2].gem = c1;
}

function findMatch() {
  vert = [];
  horiz = [];
  var length = 0;
  for (let i = 0; i < grid.rows; i++) {
    length = 1;
    for (let j = 0; j < grid.columns; j++) {
      let checkmatch = false;
      if (j == grid.columns - 1) {
        checkmatch = true;
      } else {
        if (grid.tiles[i][j].gem == grid.tiles[i][j + 1].gem && grid.tiles[i][j].isMatch == false && grid.tiles[i][j + 1].isMatch == false) {
          length++;
        } else {
          checkmatch = true;
        }
      }
      if (checkmatch) {
        if (length > 2) {
          horiz.push({ samedim: i, startdim: j - length + 1, enddim: j, length: length });
          for (let h = j - length + 1; h <= j; h++) {
            grid.tiles[i][h].isMatch = true;
          }
        }
        length = 1;
      }
    }
  }

  for (let j = 0; j < grid.columns; j++) {
    length = 1;
    for (let i = 0; i < grid.rows; i++) {
      let checkmatch = false;
      if (i == grid.rows - 1) {
        checkmatch = true;
      } else {
        if (grid.tiles[i][j].gem == grid.tiles[i + 1][j].gem && grid.tiles[i][j].isMatch !== true && grid.tiles[i + 1][j].isMatch !== true) {
          length++;
        } else {
          checkmatch = true;
        }
      }
      if (checkmatch) {
        if (length > 2) {
          vert.push({ samedim: j, startdim: i - length + 1, enddim: i, length: length });
          for (let h = i - length + 1; h <= i; h++) {
            grid.tiles[h][j].isMatch = true;
          }
        }
        length = 1;
      }
    }
  }
}

function adjustTiles() {
  if (vert.length > 0) {
    vert.forEach(function(cluster) {
      for (let i = cluster.enddim; i >= 0; i--) {
        if (i - cluster.length >= 0) {
          grid.tiles[i][cluster.samedim].gem = grid.tiles[i - cluster.length][cluster.samedim].gem;
        } else {
          addRandomTile(i, cluster.samedim);
        }
        grid.tiles[i][cluster.samedim].isMatch = false;
      }
      score += cluster.length * 10;
      goalcounter += cluster.length * 10;
      timeLeft += cluster.length; // Reward 1 second per gem matched
    });
    vert = [];
  }

  if (horiz.length > 0) {
    horiz.forEach(function(cluster) {
      for (let j = cluster.startdim; j <= cluster.enddim; j++) {
        for (let i = cluster.samedim; i >= 0; i--) {
          if (i != 0) {
            grid.tiles[i][j].gem = grid.tiles[i - 1][j].gem;
          } else {
            addRandomTile(i, j);
          }
          grid.tiles[i][j].isMatch = false;
        }
      }
      score += cluster.length * 10;
      goalcounter += cluster.length * 10;
      timeLeft += cluster.length; // Reward 1 second per gem matched
    });
    horiz = [];
  }
}

function adjacentTiles(x, y, x2, y2) {
  return (x == x2 && y == y2 + 1) || (x == x2 && y == y2 - 1) || (x == x2 + 1 && y == y2) || (x == x2 - 1 && y == y2);
}

function giveHint() {
  doMovesExist();
  if (hints.length > 0) {
    let randnum = Math.floor(Math.random() * hints.length);
    let h = hints[randnum];
    ctx.save();
    ctx.strokeStyle = "#ccff00";
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ccff00";
    ctx.lineWidth = 3;
    if (h.x == h.x2) {
      ctx.strokeRect(h.y * grid.tilewidth + 2, h.x * grid.tileheight + 2, grid.tilewidth * 2 - 4, grid.tileheight - 4);
    } else {
      ctx.strokeRect(h.y * grid.tilewidth + 2, h.x * grid.tileheight + 2, grid.tilewidth - 4, grid.tileheight * 2 - 4);
    }
    ctx.restore();
  }
}

function doMovesExist() {
  hints = [];
  for (let i = 0; i < grid.columns; i++) {
    for (let j = 0; j < grid.rows - 1; j++) {
      swapTiles(i, j, i, j + 1);
      if (doMatchesExist()) {
        hints.push({ x: i, y: j, x2: i, y2: j + 1 });
      }
      swapTiles(i, j, i, j + 1);
    }
  }
  for (let j = 0; j < grid.rows; j++) {
    for (let i = 0; i < grid.columns - 1; i++) {
      swapTiles(i, j, i + 1, j);
      if (doMatchesExist()) {
        hints.push({ x: i, y: j, x2: i + 1, y2: j });
      }
      swapTiles(i, j, i + 1, j);
    }
  }
}

function doMatchesExist() {
  for (let i = 0; i < grid.rows; i++) {
    let length = 1;
    for (let j = 0; j < grid.columns; j++) {
      let checkmatch = false;
      if (j == grid.columns - 1) {
        checkmatch = true;
      } else {
        if (grid.tiles[i][j].gem == grid.tiles[i][j + 1].gem) {
          length++;
        } else {
          checkmatch = true;
        }
      }
      if (checkmatch) {
        if (length > 2) return true;
        length = 1;
      }
    }
  }
  for (let j = 0; j < grid.columns; j++) {
    let length = 1;
    for (let i = 0; i < grid.rows; i++) {
      let checkmatch = false;
      if (i == grid.rows - 1) {
        checkmatch = true;
      } else {
        if (grid.tiles[i][j].gem == grid.tiles[i + 1][j].gem) {
          length++;
        } else {
          checkmatch = true;
        }
      }
      if (checkmatch) {
        if (length > 2) return true;
        length = 1;
      }
    }
  }
  return false;
}

function gameOver() {
  if (gameTimer) clearInterval(gameTimer);
  if (score > highscore) {
    highscore = score;
  }
  c.removeEventListener("mousedown", onMouseDown);
  render();

  ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.shadowBlur = 15;
  ctx.shadowColor = "#ccff00";
  ctx.fillStyle = "#ccff00";
  ctx.font = "bold 32px Orbitron";
  let txt = "GAME OVER";
  ctx.fillText(txt, (c.width - ctx.measureText(txt).width) / 2, c.height / 2 - 20);

  ctx.shadowBlur = 10;
  ctx.shadowColor = "white";
  ctx.fillStyle = "white";
  ctx.font = "20px Inter";
  txt = "Final Score: " + score;
  ctx.fillText(txt, (c.width - ctx.measureText(txt).width) / 2, c.height / 2 + 30);
  
  updateUI();
}

function levelUp() {
  c.removeEventListener("mousedown", onMouseDown);
  level++;
  updateUI();
  
  ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.shadowBlur = 15;
  ctx.shadowColor = "#ccff00";
  ctx.fillStyle = "#ccff00";
  ctx.font = "bold 32px Orbitron";
  let txt = "LEVEL UP!";
  ctx.fillText(txt, (c.width - ctx.measureText(txt).width) / 2, c.height / 2 - 20);

  ctx.shadowBlur = 10;
  ctx.shadowColor = "white";
  ctx.fillStyle = "white";
  ctx.font = "18px Inter";
  txt = "Press Enter to continue";
  ctx.fillText(txt, (c.width - ctx.measureText(txt).width) / 2, c.height / 2 + 30);

  document.addEventListener("keyup", onLevelUpKey);
}

function onLevelUpKey(e) {
  if (e.keyCode === 13) {
    document.removeEventListener("keyup", onLevelUpKey);
    nextLevel();
  }
}

function nextLevel() {
  goal *= 2;
  goalcounter = 0;
  timeLeft = 60; // Reset timer for the new level
  updateUI();
  updateBar(0);
  c.addEventListener("mousedown", onMouseDown);
  render();
}

function updateBar(percent) {
  const bar = document.getElementById("bar");
  bar.style.width = (percent * 100) + "%";
}

