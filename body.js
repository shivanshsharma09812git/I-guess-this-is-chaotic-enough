
class Body2d {
    constructor({x, y, width, height}) {
        this.x=x;
        this.y=y;
        this.width=width;
        this.height=height;
    }
    normalise(n=0) {
        return n === 0 ? this.x - this.width/2 : this.y - this.height/2
    }
}