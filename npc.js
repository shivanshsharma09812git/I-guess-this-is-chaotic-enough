class NPC extends Body2d {
    constructor({ x, y, width, height, type }) {
        super({ x, y, width, height });
        this.type = type;
        if (this.type != 1 && this.type != 2)
            throw new Error("Unkown Npc Type");

        this.img = new Image(width, height);
        this.img.src = `assets/npc-${this.type}.svg`;

        this.movingToRight = randomPossiblity(2);

        this.rotationStates = [
            { angle: 0, duration: 10 },
            { angle: 30, duration: Math.max(Math.random() * 20, 15) },
            { angle: 0, duration: 10 },
            { angle: -30, duration: Math.max(Math.random() * 20, 15) },
        ];

        this.currentState = 0;
        this.frameCounter = 0;
        this.angle = 0;
        this.rotationSpeed = 0.1; // radians per frame
        this.speed = Math.random() * 60;

        this.deadImg = new Image();
        this.deadImg.src = "assets/player-on-the-floor.svg"; // i gotta use the same
    }

    /** @param {CanvasRenderingContext2D} ctx  */
    draw(ctx, px, py) {
        if(this.timeBeforeDeath > 20) {
            return true;
        }
        if (this.isCullable(px, py)) {
            return;
        }
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.beginPath();
        if (this.isDead) {
            ctx.rotate(90);
        }
        ctx.drawImage(
            this.isDead ? this.deadImg : this.img,
            -this.width / 2,
            -this.height / 2,
            this.width,
            this.height,
        );
        ctx.closePath();
        ctx.restore();
        this.update();
    }
    update() {
        if (this.isDead) {
            if (this.isGoingUp) {
                this.y -= 10;
                console.log("yea");
                if (this.y < -400) {
                    this.isGoingUp = false;
                }
            } else if (this.isGoingSide) {
                this.y += 10;
                if (this.y > 0) {
                    this.isGoingSide = false;
                    this.timeBeforeDeath=0;
                }
            }
            if (this.isGoingSide) {
                const newX = this.side == "RIGHT" ? 5 : -5;
                this.x += newX;
                this.startX += newX;
            } else {
                this.timeBeforeDeath++;
            }
        } else {
            this.x +=
                (this.movingToRight ? this.speed : -this.speed) * window.dt;

            let state = this.rotationStates[this.currentState];
            this.targetAngle = (state.angle * Math.PI) / 180;

            let diff = this.targetAngle - this.angle;
            this.angle += diff * 0.1;
            this.frameCounter++;

            if (this.frameCounter >= state.duration) {
                this.frameCounter = 0;
                this.currentState =
                    (this.currentState + 1) % this.rotationStates.length;
            }
        }
    }

    isCullable(px, py) {
        const offset = 100;

        !collisionCheck(
            {
                x: px - window.innerWidth / 2 - offset,
                y: py - window.innerHeight / 2 - offset,
                width: window.innerWidth + offset * 2,
                height: window.innerHeight + offset * 2,
            },
            this,
        );
    }

    die(side) {
        /** @type ("RIGHT" | "LEFT") */
        this.side = side;
        this.isDead = true;
        this.isGoingUp = true;
        this.isGoingSide = true;
    }
}
