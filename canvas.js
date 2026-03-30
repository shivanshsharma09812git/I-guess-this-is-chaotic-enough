class Canvas {
    constructor(id) {
        this.cvs = document.getElementById("cvs");
        if (!cvs || !(cvs instanceof HTMLCanvasElement))
            throw new Error(
                `HTMLCanvasElement With Id \`${id}\` Doesnt exists`,
            );

        const resizeCvs = () => {
            [this.cvs.width, this.cvs.height] = windowSize();
        };

        resizeCvs();
        window.addEventListener("resize", resizeCvs);

        /** @type CanvasRenderingContext2D */
        this.ctx = this.cvs.getContext("2d");
    }
}