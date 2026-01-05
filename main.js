//server
const firebaseConfig = {
    apiKey: "AIzaSyALeqVEk8nRUaaOjfZs8XPnMrLMH3rH-9I",
    authDomain: "cat-meooww-simplegames.firebaseapp.com",
    databaseURL: "https://cat-meooww-simplegames-default-rtdb.firebaseio.com",
    projectId: "cat-meooww-simplegames",
    storageBucket: "cat-meooww-simplegames.appspot.com",
    messagingSenderId: "326771151835",
    appId: "1:326771151835:web:f551cd3e7e98c6b5694dfe"
};

firebase.initializeApp(firebaseConfig);

//room
var roomId = "";
var playerId = "";

function decay(a, s) {
    document.getElementById("elevator").style.backgroundColor = "rgba(128,128,128," + a * 0.01 + ")";
    if (s == 1) {
        setTimeout(() => {
            if (a > 0) {
                a = a - 2;
                decay(a, s);
            }
        }, 50)
    } else {
        setTimeout(() => {
            if (a < 100) {
                a = a + 2;
                decay(a, s);
            }
        }, 50)
    }
}

function joinRoom() {
    roomId = document.getElementById("room").value;
    playerId = document.getElementById("player").value;
    if (roomId != "" && playerId != "") {
        firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
            online: true,
            x: 16 * 50,
            y: 0,
            currency: 0
        })
        document.getElementById("elevator").innerHTML = "<p style='color:green'>Loading</p>";
        decay(100, 1);
        setTimeout(() => {
            document.getElementById("elevator").style.color = "black";
            document.getElementById("elevator").innerHTML = "<p>" + roomId + "</p><div style='display:flex;margin-left:50px;'><button id='playBtn' onclick='start()'>🢃</button><div id='playerList'></div></div>";
            firebase.database().ref("/DeepMines/" + roomId + "/players/").on('value', function (snapshot) {
                document.getElementById("playerList").innerHTML = "";
                snapshot.forEach(function (childSnapshot) {
                    childKey = childSnapshot.key; childData = childSnapshot.val();
                    document.getElementById("playerList").innerHTML += "<p>" + childKey + "</p>";
                });
            });
            firebase.database().ref("/DeepMines/" + roomId + "/status").on('value', (data) => {
                started = data.val();
                if (started == "playing") {
                    localStorage.setItem("mines", roomId);
                    localStorage.setItem("player", playerId);
                    window.location = "game.html";
                } else if (started == "generating") {
                    document.getElementById("elevator").innerHTML = "<p style='color:green'>Decending</p>";
                    decay(0, -1);
                }
            })
        }, 2500)
    }
}

biomes = [
    ["block", "block", "block", "rock"],
    ["block", "block", "rock", "iron"],
    ["block", "block", "iron", "gold", "stone"]
];

async function generate(level) {
    if (level == 0) {
        generated = []
        for (y = 0; y < 15; y++) {
            generated.push([])
            for (x = 0; x < 31; x++) {
                if (y == 0 && x != 16) {
                    generated[y].push({
                        "type": 'grass',
                        "x": x,
                        "y": y
                    })
                } else if (!(x == 16 && y == 0)) {
                    choose = Math.floor(Math.random() * biomes[0].length)
                    generated[y].push({
                        "type": biomes[0][choose],
                        "x": x,
                        "y": y
                    })
                } else {
                    generated[y].push({
                        "type": 'empty',
                        "x": x,
                        "y": y
                    })
                }
            }
        }
        await firebase.database().ref("/DeepMines/" + roomId + "/mines/").update({
            layer0: generated
        })
    } else {
        generated = []
        for (y = 0; y < 15; y++) {
            generated.push([])
            biome = Math.floor(Math.random() * biomes.length)
            for (x = 0; x < 31; x++) {
                choose = Math.floor(Math.random() * biomes[biome].length)
                generated[y].push({
                    "type": biomes[biome][choose],
                    "x": x,
                    "y": y
                })
            }
        }
        await firebase.database().ref("/DeepMines/" + roomId + "/mines/").update({
            ['layer' + level]: generated
        })
    }
}

async function restart() {
    roomId = localStorage.getItem("mines");
    playerId = localStorage.getItem("player");
    if (roomId && playerId) {
        await firebase.database().ref("/DeepMines/" + roomId).update({
            mines: null,
            status: 'waiting',
            players: null
        })
    }
}

async function start() {
    await firebase.database().ref("/DeepMines/" + roomId).update({
        status: 'generating'
    })
    for (i = 0; i < Math.random() * 20 + 10; i++) {
        await generate(i);
    }
    firebase.database().ref("/DeepMines/" + roomId).update({
        status: 'playing'
    })
}

//game
isPlaying = false;
playerX = 0;
playerY = 0;
playerCurrency = 0;

function preload() {
    player = loadImage("assets/ExplorerPlayer.png");
    grass = loadImage("assets/grass.png");
    block = loadImage("assets/block.png");
    rock = loadImage("assets/rock.png");
    iron = loadImage("assets/iron.png");
    gold = loadImage("assets/gold.png");
    stone = loadImage("assets/stone.png")
}

function setup() {
    canvas = createCanvas(windowWidth, windowHeight);
    canvas.parent = "game"
}

async function rendermap(mappath, yfactor) {
    drew = false;
    firebase.database().ref(mappath).on('value', function (snapshot) {
        if (!drew) {
            drew = true;
            snapshot.forEach(function (childSnapshot) {
                childKey = childSnapshot.key; childData = childSnapshot.val();
                thisX = Number(childData['x']);
                thisY = Number(childData['y']) + yfactor;
                thisType = childData['type'];
                if (thisType == "grass") {
                    tint(0, 255, 0);
                    image(grass, thisX * 50, thisY * 50, 50, 50);
                } else if (thisType == "block") {
                    tint(87, 41, 4);
                    image(block, thisX * 50, thisY * 50, 50, 50);
                } else if (thisType == "rock") {
                    tint(255);
                    image(rock, thisX * 50, thisY * 50, 50, 50);
                } else if (thisType == "iron") {
                    tint(255);
                    image(iron, thisX * 50, thisY * 50, 50, 50);
                } else if (thisType == "gold") {
                    tint(255);
                    image(gold, thisX * 50, thisY * 50, 50, 50);
                } else if (thisType == "stone") {
                    tint(255);
                    image(stone, thisX * 50, thisY * 50, 50, 50);
                }
            });
        }
    });
}

async function drawMap(level) {
    yfactor = 15 * level;
    for (i = Math.floor(playerY / 50) - yfactor - 5; i < Math.floor(playerY / 50) - yfactor + 5; i++) {
        rendermap("/DeepMines/" + roomId + "/mines/layer" + level + "/" + i, yfactor)
        //console.log(i)
    }
}

isKeyDown = false;

function draw() {
    //bg
    frameRate(100);
    background("rgba(56, 23, 3, 1)");
    if (isPlaying) {
        //map
        level = Math.floor(playerY / 50 / 15);
        camera.x = playerX;
        camera.y = playerY;
        fill("white");
        document.getElementById("RoomId").innerHTML = roomId
        drawMap(level);
        tint(255);
        //player
        playerDrew = false;
        firebase.database().ref("/DeepMines/" + roomId + "/players/").on('value', function (snapshot) {
            if (!playerDrew) {
                playerDrew = true;
                document.getElementById("leaderboard").innerHTML = "";
                snapshot.forEach(function (childSnapshot) {
                    childKey = childSnapshot.key; childData = childSnapshot.val();
                    thisX = childData['x'];
                    thisY = childData['y'];
                    thisCurrency = childData['currency'];
                    if (childKey == playerId) {
                        playerX = thisX;
                        playerY = thisY;
                        playerCurrency = thisCurrency;
                    }
                    image(player, thisX, thisY, 50, 50);
                    text(childKey, thisX - 15, thisY - 10);
                    document.getElementById("leaderboard").innerHTML += "<h3>" + childKey + "|" + thisCurrency + "</h3>";
                });
            }
        });
        //movement
        playerblockX = Math.floor(playerX / 50);
        playerblockY = Math.floor(playerY / 50) - 15 * level;
        originalTarget = "/DeepMines/" + roomId + "/mines/layer" + level + "/" + playerblockY + "/" + playerblockX;
        firebase.database().ref(originalTarget + "/type").once("value", (data) => {
            if (data.val() == "stone") {
                firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                    x: 16 * 50,
                    y: 0,
                    currency: playerCurrency - 10
                })
            }
        })
        if ((keyDown("right") || keyDown("d")) && !isKeyDown) {
            isKeyDown = true;
            gotPos = false;
            target = "/DeepMines/" + roomId + "/mines/layer" + level + "/" + playerblockY + "/" + (playerblockX + 1);
            target2 = "/DeepMines/" + roomId + "/mines/layer" + level + "/" + playerblockY + "/" + (playerblockX + 2);
            firebase.database().ref(target + "/type").once("value", (data) => {
                gotPos = true;
                if (data.val() == "block" || data.val() == "grass") {
                    firebase.database().ref(target).update({
                        type: "empty"
                    })
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        x: playerX + 50
                    })
                } else if (data.val() == "empty") {
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        x: playerX + 50
                    })
                } else if (data.val() == "iron") {
                    firebase.database().ref(target).update({
                        type: "empty"
                    })
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        x: playerX + 50,
                        currency: playerCurrency + 1
                    })
                } else if (data.val() == "gold") {
                    firebase.database().ref(target).update({
                        type: "empty"
                    })
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        x: playerX + 50,
                        currency: playerCurrency + 2
                    })
                } else if (data.val() == "stone") {
                    firebase.database().ref(target2 + "/type").once("value", (data) => {
                        if (data.val() == "empty") {
                            firebase.database().ref(target).update({
                                type: "empty"
                            })
                            firebase.database().ref(target2).update({
                                type: "stone"
                            })
                            firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                                x: playerX + 50,
                            })
                        }
                    })
                }
            })
        } else if ((keyDown("left") || keyDown("a")) && !isKeyDown) {
            isKeyDown = true;
            gotPos = false;
            target = "/DeepMines/" + roomId + "/mines/layer" + level + "/" + playerblockY + "/" + (playerblockX - 1);
            target2 = "/DeepMines/" + roomId + "/mines/layer" + level + "/" + playerblockY + "/" + (playerblockX - 2);
            firebase.database().ref(target + "/type").once("value", (data) => {
                gotPos = true;
                if (data.val() == "block" || data.val() == "grass") {
                    firebase.database().ref(target).update({
                        type: "empty"
                    })
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        x: playerX - 50
                    })
                } else if (data.val() == "empty") {
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        x: playerX - 50
                    })
                } else if (data.val() == "iron") {
                    firebase.database().ref(target).update({
                        type: "empty"
                    })
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        x: playerX - 50,
                        currency: playerCurrency + 1
                    })
                } else if (data.val() == "gold") {
                    firebase.database().ref(target).update({
                        type: "empty"
                    })
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        x: playerX - 50,
                        currency: playerCurrency + 2
                    })
                } else if (data.val() == "stone") {
                    firebase.database().ref(target2 + "/type").once("value", (data) => {
                        if (data.val() == "empty") {
                            firebase.database().ref(target).update({
                                type: "empty"
                            })
                            firebase.database().ref(target2).update({
                                type: "stone"
                            })
                            firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                                x: playerX - 50,
                            })
                        }
                    })
                }
            })
        } else if ((keyDown("up") || keyDown("w")) && !isKeyDown) {
            isKeyDown = true;
            gotPos = false;
            target = "/DeepMines/" + roomId + "/mines/layer" + level + "/" + (playerblockY - 1) + "/" + playerblockX;
            target2 = "/DeepMines/" + roomId + "/mines/layer" + level + "/" + (playerblockY - 2) + "/" + playerblockX;
            firebase.database().ref(target + "/type").once("value", (data) => {
                gotPos = true;
                if (data.val() == "block" || data.val() == "grass") {
                    firebase.database().ref(target).update({
                        type: "empty"
                    })
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        y: playerY - 50
                    })
                } else if (data.val() == "empty") {
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        y: playerY - 50
                    })
                } else if (data.val() == "iron") {
                    firebase.database().ref(target).update({
                        type: "empty"
                    })
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        y: playerY - 50,
                        currency: playerCurrency + 1
                    })
                } else if (data.val() == "gold") {
                    firebase.database().ref(target).update({
                        type: "empty"
                    })
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        y: playerY - 50,
                        currency: playerCurrency + 2
                    })
                } else if (data.val() == "stone") {
                    firebase.database().ref(target2 + "/type").once("value", (data) => {
                        if (data.val() == "empty") {
                            firebase.database().ref(target).update({
                                type: "empty"
                            })
                            firebase.database().ref(target2).update({
                                type: "stone"
                            })
                            firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                                y: playerY - 50,
                            })
                        }
                    })
                } else if (playerblockY == 0) {
                    targett = "/DeepMines/" + roomId + "/mines/layer" + (level - 1) + "/" + 14 + "/" + playerblockX;
                    firebase.database().ref(targett + "/type").once("value", (data) => {
                        if (data.val() == "block" || data.val() == "empty") {
                            firebase.database().ref(targett).update({
                                type: "empty"
                            })
                            firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                                y: playerY - 50
                            })
                        }
                    })
                }
            })
        } else if ((keyDown("down") || keyDown("s")) && !isKeyDown) {
            isKeyDown = true;
            gotPos = false;
            target = "/DeepMines/" + roomId + "/mines/layer" + level + "/" + (playerblockY + 1) + "/" + playerblockX;
            target2 = "/DeepMines/" + roomId + "/mines/layer" + level + "/" + (playerblockY + 2) + "/" + playerblockX;
            firebase.database().ref(target + "/type").once("value", (data) => {
                gotPos = true;
                if (data.val() == "block" || data.val() == "grass") {
                    firebase.database().ref(target).update({
                        type: "empty"
                    })
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        y: playerY + 50
                    })
                } else if (data.val() == "empty") {
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        y: playerY + 50
                    })
                } else if (data.val() == "iron") {
                    firebase.database().ref(target).update({
                        type: "empty"
                    })
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        y: playerY + 50,
                        currency: playerCurrency + 1
                    })
                } else if (data.val() == "gold") {
                    firebase.database().ref(target).update({
                        type: "empty"
                    })
                    firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                        y: playerY + 50,
                        currency: playerCurrency + 2
                    })
                } else if (data.val() == "stone") {
                    firebase.database().ref(target2 + "/type").once("value", (data) => {
                        if (data.val() == "empty") {
                            firebase.database().ref(target).update({
                                type: "empty"
                            })
                            firebase.database().ref(target2).update({
                                type: "stone"
                            })
                            firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                                y: playerY + 50,
                            })
                        }
                    })
                } else if (playerblockY == 14) {
                    targett = "/DeepMines/" + roomId + "/mines/layer" + (level + 1) + "/" + 0 + "/" + playerblockX;
                    firebase.database().ref(targett + "/type").once("value", (data) => {
                        if (data.val() == "block" || data.val() == "empty") {
                            firebase.database().ref(targett).update({
                                type: "empty"
                            })
                            firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId).update({
                                y: playerY + 50
                            })
                        }
                    })
                }
            })
        }
    } else {
        text('loading', 10, 10);
    }
}

function keyReleased() {
    isKeyDown = false;
}

function readData() {
    roomId = localStorage.getItem("mines");
    playerId = localStorage.getItem("player");
    if (roomId && playerId) {
        firebase.database().ref("/DeepMines/" + roomId + "/players/" + playerId + "/online").on('value', (data) => {
            if (data.val() == true) {
                isPlaying = true;
            } else {
                window.location = "index.html";
            }
        })
    }
}