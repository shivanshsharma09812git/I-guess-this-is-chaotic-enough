
class Camera {
    static transformX=0;
    static transformY=0;
    static x=0;
    static y=0;
    
    /** @param {CanvasRenderingContext2D} ctx  */
    static applyTransform(ctx) {
        ctx.save();
        ctx.translate(this.transformX + this.x, this.transformY + this.y);
    }

    static setTransform(w, h) {
        this.transformX=w/2;
        this.transformY=h/2;
    }

    /** @param {CanvasRenderingContext2D} ctx  */
    static resetTransform(ctx) {
        ctx.restore();
    }

    static move(x, y) {
        this.x=x;
        this.y=y;
    }
}