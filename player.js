class Rocket extends Body2d {
    speed = 1000;
    static speed = 1000;
    alive = true;
    blastRadius = 300;
    static blastRadius = 300;
    force = 3600;
    livedFor = 0;
    lifeTime = 1;
    static lifeTime = 1;
    constructor({ x, y, width, height }, angle) {
        super({ x, y, width, height });

        this.dx = Math.cos(angle);
        this.dy = Math.sin(angle);
    }
    /** @param {CanvasRenderingContext2D} ctx  */
    draw(ctx, playerX, playerY, walls, npcs, explosionSound) {
        this.update(playerX, playerY, walls, npcs, explosionSound);
        ctx.beginPath();
        ctx.fillStyle = "green";
        ctx.fillRect(
            this.normalise(),
            this.normalise(1),
            this.width,
            this.height,
        );
        ctx.closePath();
    }

    update(playerX, playerY, walls, npcs, explosionSound) {
        this.livedFor += window.dt;
        this.x += this.dx * this.speed * window.dt;
        this.y += this.dy * this.speed * window.dt;

        const distX = this.x - playerX;
        const distY = this.y - playerY;

        if (this.livedFor > this.lifeTime) {
            this.alive = false;
        }
        for (let i = 0; i < walls.length; i++) {
            const wall = walls[i];
            if (wall.isCulled(playerX, playerY) || wall.isDying) continue;
            if (
                collisionCheck(
                    {
                        x: this.x,
                        y: this.y,
                        width: 0,
                        height: 0,
                    },
                    wall,
                )
            ) {
                explosionSound.play();
                this.alive = false;
                if (!wall.isFloor) wall.die();
                break;
            }
        }
        if (!this.alive && !this._isExploded) {
            this._isExploded = true;
            explosionSound.play();
            for (let j = 0; j < npcs.length; j++) {
                const npc = npcs[j];
                if (npc.isCullable(playerX, playerY) || npc.isDead) continue;

                if (
                    circleRectCollision(this.x, this.y, this.blastRadius, npc)
                ) {
                    npc.die(this.x > npc.x ? "RIGHT" : "LEFT");
                }
            }
            for (let j = 0; j < walls.length; j++) {
                const wall = walls[j];
                if (wall.isDying && wall.isCulled(playerX, playerY)) continue;

                if (
                    circleRectCollision(
                        this.x,
                        this.y,
                        this.blastRadius,
                        wall,
                    ) &&
                    !wall.isFloor
                ) {
                    wall.die();
                }
            }
        }
    }
}

class Player extends Body2d {
    velocity = { x: 0, y: 0 };
    maxFallingSpeed = 3000;
    airFriction = 300;
    floorFriction = 500;
    rocket = {
        /** @type Rocket | undefined */
        lastRocket: undefined,
        frames: 0,
        timeBetweenFrames: 300,
        shouldBeReloaded: true,
    };
    indicator = {
        balls: [],
        ballsRadius: 20,
        spacingAmongEachBall: 10,
    };
    nomralImg = new Image(this.width, this.height);
    blinking = new Image(this.width, this.height);
    lookingSideImg = new Image(this.width, this.height);
    onTheFloorImg = new Image(this.width, this.height);
    gettingUpImg = new Image(this.width, this.height);
    /** @type (
     * "NORMAL"
     * | "BLINK"
     * | "LOOKING_SIDE"
     * | "ON_THE_FLOOR"
     * | "GETTING_UP"
     * ) */
    imgMode = "NORMAL";
    isLookingRight = false;
    timeBeforeLastFrame = 0;
    waitUntilTheNextFrame = 0;
    isOnFloor = false;
    shouldRotate = false;
    rotation = 0;
    points = 0;
    constructor({ x, y, width, height }) {
        super({ x, y, width, height });
        this.nomralImg.src = "assets/player-normal.svg";
        this.blinking.src = "assets/player-eye-closed.svg";
        this.lookingSideImg.src = "assets/player-looking-side-right.svg";
        this.onTheFloorImg.src = "assets/player-on-the-floor.svg";
        this.gettingUpImg.src = "assets/player-getting-up.svg";
    }
    /** @param {CanvasRenderingContext2D} ctx  */
    draw(ctx, walls, npcs, explosionSound, shootSound) {
        if (window.shouldRun) {
            const end = this.getRocketEndWithCollision(walls);
            ctx.shadowBlur = 10;
            ctx.lineWidth = 3;
            ctx.shadowColor = "red";
            ctx.beginPath();
            ctx.strokeStyle = "red";
            ctx.arc(end.x, end.y, Rocket.blastRadius, Math.PI * 2, 0);
            ctx.stroke();
            ctx.closePath();

            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            const outterEnd = subtractRadius(
                end.x,
                end.y,
                this.x,
                this.y,
                Rocket.blastRadius,
            );
            ctx.lineTo(outterEnd.x, outterEnd.y);
            ctx.stroke();
            ctx.closePath();

            ctx.lineWidth = 0;
            ctx.shadowBlur = 0;
            ctx.beginPath();
        }
        ctx.save();

        ctx.translate(this.x, this.y);
        if (!this.isLookingRight) {
            ctx.scale(-1, 1);
        }

        const img =
            this.imgMode == "NORMAL"
                ? this.nomralImg
                : this.imgMode == "BLINK"
                  ? this.blinking
                  : this.imgMode == "LOOKING_SIDE"
                    ? this.lookingSideImg
                    : this.imgMode == "GETTING_UP"
                      ? this.gettingUpImg
                      : this.imgMode == "ON_THE_FLOOR"
                        ? this.onTheFloorImg
                        : undefined; // look at this marco

        if (this.imgMode == "ON_THE_FLOOR" || this.imgMode == "GETTING_UP") {
            ctx.rotate(89.9);
            ctx.translate(1, -40);
        }

        if (this.shouldRotate) {
            ctx.rotate(this.rotation);
        }
        ctx.drawImage(
            img,
            -this.width / 2,
            -this.height / 2,
            this.width,
            this.height,
        );
        ctx.restore();
        ctx.closePath();

        this.update(walls, ctx, npcs, explosionSound, shootSound);
    }
    /**
     * @param {CanvasRenderingContext2D} ctx
     * @param {Wall[]} walls
     */
    update(walls, ctx, npcs, explosionSound, shootSound) {
        this.velocity.y += window.GRAVITY * window.dt;
        const airFriction = this.airFriction * window.dt;
        const floorFriction = this.floorFriction * window.dt;

        if (this.velocity.x > 0) {
            this.velocity.x -= floorFriction;
        } else {
            this.velocity.x += floorFriction;
        }
        this.timeBeforeLastFrame += window.time;

        if (
            isTimeDivisible(this.timeBeforeLastFrame, 70) &&
            this.imgMode == "NORMAL"
        ) {
            this.imgMode = "BLINK";
            this.timeBeforeLastFrame = 0;
            this.waitUntilTheNextFrame = 20;
        } else if (
            isTimeDivisible(
                this.timeBeforeLastFrame,
                this.waitUntilTheNextFrame,
            ) &&
            this.isOnFloor &&
            (this.imgMode == "BLINK" ||
                this.imgMode == "GETTING_UP" ||
                this.imgMode == "LOOKING_SIDE")
        ) {
            this.imgMode = "NORMAL";
            this.timeBeforeLastFrame = 0;
        } else if (
            this.imgMode == "ON_THE_FLOOR" &&
            isTimeDivisible(
                this.timeBeforeLastFrame,
                this.waitUntilTheNextFrame,
            )
        ) {
            this.imgMode = "GETTING_UP";
            this.timeBeforeLastFrame = 0;
            this.waitUntilTheNextFrame = 30;
        }

        if (!this.isOnFloor) {
            this.shouldRotate = true;
            this.rotation += (this.velocity.x * window.dt) / 100;
        } else if (this.shouldRotate) {
            this.shouldRotate = false;
            this.rotation = 0;
            this.imgMode = "ON_THE_FLOOR";
            this.timeBeforeLastFrame = 0;
            this.waitUntilTheNextFrame = 30;
        }

        this.x += this.velocity.x * window.dt;

        for (let i = 0; i < walls.length; i++) {
            const wall = walls[i];
            if (wall.isCulled(this.x, this.y) || wall.isDying) continue;
            if (
                collisionCheck(
                    {
                        x: this.normalise(),
                        y: this.normalise(1),
                        width: this.width,
                        height: this.height,
                    },
                    wall,
                )
            ) {
                if (this.velocity.x > 0) {
                    this.x = wall.x - this.width / 2; // normalise to center
                } else if (this.velocity.x < 0) {
                    this.x = wall.x + wall.width + this.width / 2; // also normalise to center
                }
                if (this.isOnFloor) {
                    this.velocity.x = 0;
                } else {
                    if (this.velocity.x > 0) {
                        this.velocity.x -= floorFriction;
                    } else {
                        this.velocity.x += floorFriction;
                    }
                }
            }
        }

        this.isOnFloor = false;
        this.y += this.velocity.y * window.dt;

        for (let i = 0; i < walls.length; i++) {
            const wall = walls[i];
            if (wall.isCulled(this.x, this.y) || wall.isDying) continue;
            if (
                collisionCheck(
                    {
                        x: this.normalise(),
                        y: this.normalise(1),
                        width: this.width,
                        height: this.height,
                    },
                    wall,
                )
            ) {
                if (this.velocity.y > 0) {
                    this.y = wall.y - this.height / 2;
                } else if (this.velocity.y < 0) {
                    this.y = wall.y + wall.height + this.height / 2;
                }
                this.isOnFloor = true;
                this.velocity.y = 0;
            }
        }

        if (this.velocity.y < this.maxFallingSpeed)
            this.velocity.y += window.GRAVITY;

        if (
            window.MOUSE.down &&
            this.rocket.shouldBeReloaded &&
            window.shouldRun
        ) {
            const rad = Math.atan2(
                window.MOUSE.y - this.y,
                window.MOUSE.x - this.x,
            );
            this.rocket.lastRocket = new Rocket(
                { x: this.x, y: this.y, width: 10, height: 10 },
                rad,
            );
            this.imgMode = "LOOKING_SIDE";
            if (Math.cos(rad) > 0) {
                this.isLookingRight = true;
            } else {
                this.isLookingRight = false;
            }
            this.timeBeforeLastFrame = 0;
            this.waitUntilTheNextFrame = 50;
            this.rocket.shouldBeReloaded = false;
            shootSound.play();
        }

        if (this.rocket.lastRocket && this.rocket.lastRocket.alive) {
            this.rocket.lastRocket.draw(
                ctx,
                this.x,
                this.y,
                walls,
                npcs,
                explosionSound,
            );
        } else if (!this.rocket.shouldBeReloaded) {
            this.rocket.frames += window.dt;
            const dx = this.x - this.rocket.lastRocket.x;
            const dy = this.y - this.rocket.lastRocket.y;

            const distance = Math.sqrt(dx * dx + dy * dy);

            const radius = this.rocket.lastRocket.blastRadius;
            if (distance < radius) {
                const nx = dx / distance;
                const ny = dy / distance;
                const force =
                    this.rocket.lastRocket.force * (1 - distance / radius);

                this.isLookingRight = nx > 0;

                this.velocity.x += (nx * force) / airFriction;
                this.velocity.y += ny * force;
            }

            if (this.rocket.timeBetweenFrames % this.rocket.frames > 1) {
                this.rocket.shouldBeReloaded = true;
                this.rocket.frames = 0;
            } else {
                ctx.beginPath(); // yes i am gonna draw in logic cause i am to lazy to create a new variable
                ctx.fillStyle = "orange";
                ctx.arc(
                    this.rocket.lastRocket.x,
                    this.rocket.lastRocket.y,
                    this.rocket.lastRocket.blastRadius,
                    Math.PI * 2,
                    0,
                );
                ctx.fill();
                ctx.closePath();
            }
        }
    }
    getRocketEndWithCollision(walls) {
        const dx = window.MOUSE.x - this.x;
        const dy = window.MOUSE.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        const dirX = (dx / dist) * Rocket.speed;
        const dirY = (dy / dist) * Rocket.speed;

        const endX = this.x + dirX * Rocket.lifeTime;
        const endY = this.y + dirY * Rocket.lifeTime;

        let closestHit = null;

        for (let i = 0; i < walls.length; i++) {
            const wall = walls[i];
            if (wall.isCulled(this.x, this.y) || wall.isDying) continue;
            const hit = getLineRectIntersection(
                this.x,
                this.y,
                endX,
                endY,
                wall,
            );

            if (hit) {
                if (!closestHit || hit.t < closestHit.t) {
                    closestHit = hit;
                }
            }
        }

        if (closestHit) {
            return { x: closestHit.x, y: closestHit.y };
        }

        return { x: endX, y: endY };
    }
}
