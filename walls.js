class Wall extends Body2d {
    constructor({ x, y, width, height, color, isFloor = false }) {
        super({ x, y, width, height });
        this.color = color;
        this.isDead = false;
        this.isDying = false;
        this.dyingFrames = 0;
        this.isGonnaDyeFromRight = randomPossiblity(2);
        this.deathRotation = 0.001;

        this.winds = [];

        this.windWidth = 110;
        this.windHeight = 160;
        this.windSpacingX = 30;
        this.windSpacingY = 20;
        this.windImg = new Image(this.windWidth, this.windHeight);
        this.windImg.src = "assets/building-window.svg";
        this.fitsX = Math.floor(
            this.width / (this.windWidth + this.windSpacingX),
        );
        this.fitsY = Math.floor(
            this.height / (this.windHeight + this.windSpacingY),
        );
        let totalWidth =
            this.fitsX * this.windWidth + (this.fitsX - 1) * this.windSpacingX;

        let totalHeight =
            this.fitsY * this.windHeight + (this.fitsY - 1) * this.windSpacingY;

        this.offsetX = (this.width - totalWidth) / 2;
        this.offsetY = (this.height - totalHeight) / 2;
        this.isFloor = isFloor;

        this.balconyImg = new Image(this.windWidth, this.windHeight);
        this.balconyImg.src = "assets/building-balcony.svg";

        this.flowerPotImg = new Image(this.windWidth, this.windHeight);
        this.flowerPotImg.src = "assets/building-flower-pot.svg";

        if (this.isFloor) return;
        for (let i = 0; i < this.fitsX; i++) {
            for (let j = 0; j < this.fitsY; j++) {
                const flowerPotType = Math.floor(Math.random() * 3);
                const shouldHaveFlowerPot = randomPossiblity(7);
                const isCrackable = randomPossiblity(4); // 25 percent chance
                let x =
                    this.x +
                    this.offsetX +
                    i * (this.windWidth + this.windSpacingX);
                let y =
                    this.y +
                    this.offsetX +
                    j * (this.windHeight + this.windSpacingY);

                this.winds.push({
                    x,
                    y,
                    shouldHaveFlowerPot,
                    flowerPotType,
                    isCrackable,
                    crackOffsets: [], // persisted so cracks dont jitter
                });
            }
        }
    }

    /** @param {CanvasRenderingContext2D} ctx  */
    draw(ctx, px, py) {
        if (this.isCulled(px, py)) {
            return;
        }

        const height = this.height / 4;
        const leftHeight = this.height - height;
        const splitY = this.y;

        if (this.isDying) {
            ctx.beginPath();
            ctx.fillStyle = this.color;
            ctx.fillRect(this.x, -height, this.width, height);
            ctx.closePath();
            
            
            const pivotX = this.x + this.width;
            const pivotY = this.y + leftHeight;
            
            this.offsets=drawCrack(ctx, this.x, -height, this.x + this.width, -height, {
                offsets: this.offsets || []
            });

            ctx.save();
            if (this.isGonnaDyeFromRight) {
                ctx.translate(pivotX, pivotY);
                ctx.rotate(this.deathRotation);
            } else {
                ctx.translate(this.x, pivotY);
                ctx.rotate(-this.deathRotation);
            }

            ctx.beginPath();
            ctx.fillStyle = this.color;
            ctx.fillRect(
                this.isGonnaDyeFromRight ? -this.width : 0,
                -leftHeight,
                this.width,
                leftHeight,
            );
            ctx.closePath();
            ctx.restore();

            if (!this.isFloor) {
                for (let i = 0; i < this.winds.length; i++) {
                    const wind = this.winds[i];
                    if (wind.y + this.windHeight > pivotY) {
                        this._drawWindow(ctx, wind, wind.x, wind.y);
                        continue;
                    }
                    ctx.save();
                    if (this.isGonnaDyeFromRight) {
                        ctx.translate(pivotX, pivotY);
                        ctx.rotate(this.deathRotation);
                    } else {
                        ctx.translate(this.x, pivotY);
                        ctx.rotate(-this.deathRotation);
                    }
                    const relX = (this.isGonnaDyeFromRight ? wind.x - pivotX: -wind.x  + pivotX - this.windWidth);
                    const relY = wind.y - pivotY;
                    this._drawWindow(ctx, wind, relX, relY);
                    ctx.restore();
                }
            }

            if (!this.isDead) {
                this.deathRotation += this.deathRotation / 15;
                if (this.deathRotation > 1.909862) {this.isDead = true; this.timeBeforeDeath=0};
            }
        } else {
            ctx.beginPath();
            ctx.fillStyle = this.color;
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.closePath();

            if (this.isFloor) return this.isDead;
            for (let i = 0; i < this.winds.length; i++) {
                const wind = this.winds[i];
                this._drawWindow(ctx, wind, wind.x, wind.y);
            }
        }
        return this.isDead;
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    _drawWindow(ctx, wind, x, y) {
        ctx.drawImage(this.windImg, x, y, this.windWidth, this.windHeight);

        if (wind.isCrackable && this.isDying) {
            const cx = x + this.windWidth / 2;
            const cy = y + this.windHeight / 2;

            ctx.save();
            ctx.globalCompositeOperation = "destination-out";
            wind.crackOffsets = drawCrack(
                ctx,
                cx - this.windWidth / 4,
                cy - this.windHeight / 4,
                cx + this.windWidth / 4,
                cy + this.windHeight / 4,
                { randomness: 0.6, offsets: wind.crackOffsets },
            );
            ctx.restore();
        }

        // balcony
        ctx.drawImage(
            this.balconyImg,
            x - 10,
            y + this.windHeight / 2 - 20,
            this.windWidth + 20,
            this.windHeight,
        );

        // flower pot
        if (wind.shouldHaveFlowerPot) {
            const fpW = this.windWidth / 4;
            const fpH = this.windHeight / 4;
            switch (wind.flowerPotType) {
                case 0:
                    ctx.drawImage(
                        this.flowerPotImg,
                        x,
                        y + this.windHeight / 2 + 30,
                        fpW,
                        fpH,
                    );
                    break;
                case 1:
                    ctx.drawImage(
                        this.flowerPotImg,
                        x + this.windWidth / 2 + 30,
                        y + this.windHeight / 2 + 30,
                        fpW,
                        fpH,
                    );
                    break;
                case 2:
                    ctx.drawImage(
                        this.flowerPotImg,
                        x,
                        y + this.windHeight / 2 + 30,
                        fpW,
                        fpH,
                    );
                    ctx.drawImage(
                        this.flowerPotImg,
                        x + this.windWidth / 2 + 30,
                        y + this.windHeight / 2 + 30,
                        fpW,
                        fpH,
                    );
                    break;
            }
        }
    }

    die() {
        this.isDying = true;
    }

    isCulled(px, py) {
        const offset = 100;
        return !collisionCheck(
            {
                x: px - window.innerWidth / 2 - offset,
                y: py - window.innerHeight / 2 - offset,
                width: window.innerWidth + offset * 2,
                height: window.innerHeight + offset * 2,
            },
            this,
        );
    }
}
