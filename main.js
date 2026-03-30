window.KEYS = {
    down: new Set(),
    /** requires to delete when used */
    held: new Set(),
};

window.MOUSE = {
    x: 0,
    y: 0,
    down: false,
};
window.GRAVITY = 120;

window.onload = () => {
    window.shouldRun = false;
    start.onclick = () => {
        window.shouldRun = true;
        menu.style.display = "none";
    };
    startGame();
};
const startGame = () => {
    const cvs = new Canvas("cvs");
    const ctx = cvs.ctx;

    document.addEventListener("keydown", (ev) => {
        if (!window.KEYS.down.has(ev.key)) {
            window.KEYS.held.add(ev.key.toLowerCase());
        }
        window.KEYS.down.add(ev.key.toLowerCase());
    });
    document.addEventListener("keyup", (ev) => {
        window.KEYS.down.delete(ev.key.toLowerCase());
        window.KEYS.held.delete(ev.key.toLowerCase());
    });

    document.addEventListener("mousemove", (ev) => {
        window.MOUSE.x = ev.x - Camera.transformX - Camera.x;
        window.MOUSE.y = ev.y - Camera.transformY - Camera.y;
    });
    document.addEventListener("mousedown", (_ev) => {
        window.MOUSE.down = true;
    });
    document.addEventListener("mouseup", (_ev) => {
        window.MOUSE.down = false;
    });

    Camera.setTransform(...windowSize());

    const player = new Player({
        x: 0,
        y: -60,
        width: 60,
        height: 80,
    });

    const floor = new Wall({
        x: -3e7,
        y: 0,
        width: 3e7 * 2,
        height: 3e7,
        color: "grey",
        isFloor: true,
    });
    /** @type Wall[] */
    const walls = [];
    walls.push(floor);

    const SPACING = 500;
    const MAX_NUMBER_OF_WALLS = 200;
    const MAX_RANDOM_SPACING = 500;
    const FURTHEST_WALL = MAX_RANDOM_SPACING + MAX_NUMBER_OF_WALLS * SPACING;
    const HIGHTEST_WALL = 1200;
    for (let i = 0; i < MAX_NUMBER_OF_WALLS; i++) {
        const x =
            Math.floor(Math.random() * 2) === 0
                ? -(Math.random() * MAX_NUMBER_OF_WALLS) - i * SPACING
                : Math.random() * MAX_NUMBER_OF_WALLS + i * SPACING;
        const y = -Math.max(Math.random() * HIGHTEST_WALL, 700);

        walls.push(
            new Wall({
                x,
                y,
                width:
                    Math.max((Math.random() * MAX_RANDOM_SPACING) / 100, 3) *
                    100,
                height: -y,
                color: getColor({
                    r: 0,
                    g: 28,
                    b: 32,
                    round: 10,
                }),
            }),
        );
    }

    const FURTHEST_NPC = 20000;
    const npcs = Array(100)
        .fill(0)
        .map(
            () =>
                new NPC({
                    x: randomPossiblity(2)
                        ? -(Math.random() * FURTHEST_NPC + player.x)
                        : Math.random() * FURTHEST_NPC + player.x,
                    y: -40,
                    width: 60,
                    height: 80,
                    type: Math.ceil(Math.random() * 2),
                }),
        );

    let lastTime = 0;
    let fps = 60;

    const shootSound = new Audio("assets/shoot.mp3");
    const explosionSound = new Audio("assets/explosion.mp3");
    const collectPointsSound = new Audio("assets/collect-points.mp3");

    mainLoop(0);
    function mainLoop(time) {
        try {
            window.time = time;
            window.dt = (time - lastTime) / 1000;
            lastTime = time;
            if (window.dt === 0)
                return (window.loopId = requestAnimationFrame(mainLoop));
            const frameTime = window.dt * 1000;
            const currentFPS = 1 / window.dt;

            fps = fps * 0.9 + currentFPS * 0.1;

            ctx.clearRect(0, 0, ...windowSize());

            window.loopId = requestAnimationFrame(mainLoop);

            Camera.applyTransform(ctx);

            for (let i = 0; i < MAX_NUMBER_OF_WALLS; i++) {
                const wall = walls[i];
                const isDone = wall.draw(ctx, player.x, player.y);
                if (wall == floor) continue;
                if (
                    !collisionCheck(wall, {
                        x: -FURTHEST_WALL + player.x,
                        y: -HIGHTEST_WALL,
                        width: FURTHEST_WALL * 2,
                        height: HIGHTEST_WALL,
                    })
                ) {
                    const x = randomPossiblity(2)
                        ? -(Math.random() * MAX_NUMBER_OF_WALLS) -
                          i * SPACING +
                          player.x
                        : Math.random() * MAX_NUMBER_OF_WALLS +
                          i * SPACING +
                          player.x;
                    const y = -Math.max(Math.random() * HIGHTEST_WALL, 700);

                    walls[i] = new Wall({
                        x,
                        y,
                        width: Math.max(Math.random() * 400, 300),
                        height: -y,
                        color: getColor({
                            r: 0,
                            g: 28,
                            b: 32,
                            round: 10,
                        }),
                    });
                }
                if (isDone && wall.timeBeforeDeath < 50) {
                    if (wall.timeBeforeDeath == 0) player.points += 3;
                    collectPointsSound.play();
                    wall.timeBeforeDeath++;
                    ctx.font = "60px Arial";
                    ctx.fillStyle = "red";
                    ctx.fillText(
                        "+ 3",
                        wall.x + wall.width / 2,
                        wall.y + wall.height / 2,
                        wall.width,
                        wall.height,
                    );
                }
            }

            for (let i = 0; i < npcs.length; i++) {
                const npc = npcs[i];
                const isDone = npc.draw(ctx, player.x, player.y);
                const mx = FURTHEST_NPC - window.innerWidth / 2;
                if (
                    !collisionCheck(npc, {
                        x: -FURTHEST_NPC + player.x,
                        y: -window.innerHeight / 2,
                        width: FURTHEST_NPC * 2,
                        height: window.innerHeight,
                    })
                ) {
                    npcs[i] = new NPC({
                        x:
                            player.x > 0
                                ? Math.max(Math.random() * FURTHEST_NPC, mx) +
                                  player.x
                                : player.x -
                                  Math.max(Math.random() * FURTHEST_NPC, mx),
                        y: -40,
                        width: 60,
                        height: 80,
                        type: Math.ceil(Math.random() * 2),
                    });
                }

                if (isDone) {
                    collectPointsSound.play();
                    npc.timeBeforeDeath++;
                    if (npc.timeBeforeDeath > 70) {
                        player.points++;
                        npcs[i] = new NPC({
                            x:
                                player.x > 0
                                    ? Math.max(
                                          Math.random() * FURTHEST_NPC,
                                          mx,
                                      ) + player.x
                                    : player.x -
                                      Math.max(
                                          Math.random() * FURTHEST_NPC,
                                          mx,
                                      ),
                            y: -40,
                            width: 60,
                            height: 80,
                            type: Math.ceil(Math.random() * 2),
                        });
                    } else {
                        ctx.font = "30px Arial";
                        ctx.fillStyle = "red";
                        ctx.fillText(
                            "+ 1",
                            npc.x,
                            npc.y - npc.height,
                            npc.width,
                            npc.height,
                        );
                    }
                }
            }
            player.draw(ctx, walls, npcs, explosionSound, shootSound);
            ctx.fillStyle = "white";
            ctx.fillRect(window.MOUSE.x, window.MOUSE.y, 5, 5);
            Camera.resetTransform(ctx);
            Camera.move(-player.x, -player.y);
            ctx.font = "30px Arial";
            ctx.fillText(`fps: ${Math.floor(fps)}`, 20, 30);
            ctx.fillText(`Points: ${player.points}`, 20, 70);

            if (window.KEYS.held.has("escape")) {
                window.shouldRun = false;
                cancelAnimationFrame(window.id);
                menu.style.display = "block";
                text.textContent = "Game Paused";
                start.onclick = () => {
                    window.shouldRun = true;
                    menu.style.display = "none";
                    mainLoop(window.time);
                };
            }
        } catch (err) {
            throwError(err, ctx);
        }
    }
};
