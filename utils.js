const windowSize = (n) =>
    n === undefined
        ? [window.innerWidth, window.innerHeight]
        : n === 0
          ? window.innerWidth
          : window.innerHeight;

/** @param {CanvasRenderingContext2D} ctx */
const throwError = (err, ctx) => {
    cancelAnimationFrame(window.loopId);

    ctx.reset();
    ctx.font = "20px Arial";
    ctx.fillStyle = "red";
    ctx.fillText(`Error in the mainLoop: ${err}`, 0, window.innerHeight / 2);
};

const collisionCheck = (a, b) => {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
};

function lineIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
    const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (denom === 0) return null;

    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
    const u = ((x1 - x3) * (y1 - y2) - (y1 - y3) * (x1 - x2)) / denom;

    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
        return {
            x: x1 + t * (x2 - x1),
            y: y1 + t * (y2 - y1),
            t: t,
        };
    }

    return null;
}

/* raw dogged from stack overflow */
function getLineRectIntersection(px, py, ex, ey, rect) {
    const edges = [
        // top
        [rect.x, rect.y, rect.x + rect.width, rect.y],
        // bottom
        [
            rect.x,
            rect.y + rect.height,
            rect.x + rect.width,
            rect.y + rect.height,
        ],
        // left
        [rect.x, rect.y, rect.x, rect.y + rect.height],
        // right
        [
            rect.x + rect.width,
            rect.y,
            rect.x + rect.width,
            rect.y + rect.height,
        ],
    ];

    let closest = null;

    for (const [x1, y1, x2, y2] of edges) {
        const hit = lineIntersect(px, py, ex, ey, x1, y1, x2, y2);

        if (hit) {
            if (!closest || hit.t < closest.t) {
                closest = hit; // nearest collision
            }
        }
    }

    return closest;
}

/* this is also raw dogged from stack overflow */
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function circleRectCollision(cx, cy, radius, rect) {
    circleDistanceX = Math.abs(cx - rect.x);
    circleDistanceY = Math.abs(cy - rect.y);

    if (circleDistanceX > rect.width / 2 + radius) {
        return false;
    }
    if (circleDistanceY > rect.height / 2 + radius) {
        return false;
    }

    if (circleDistanceX <= rect.width / 2) {
        return true;
    }
    if (circleDistanceY <= rect.height / 2) {
        return true;
    }

    cornerDistance_sq =
        (circleDistanceX - rect.width / 2) ^
        (2 + (circleDistanceY - rect.height / 2)) ^
        2;

    return cornerDistance_sq <= (radius ^ 2);
}


/* all of these are from stack overflow, why?, cause i am bad at maths */
function subtractRadius(x, y, centerX, centerY, radius) {
    let dx = x - centerX;
    let dy = y - centerY;

    let length = Math.sqrt(dx * dx + dy * dy);

    // normalize direction
    let nx = dx / length;
    let ny = dy / length;

    // move inward by radius
    return {
        x: x - nx * radius,
        y: y - ny * radius,
    };
}

function isTimeDivisible(time, div) {
    return (Math.floor(time) % div) * 1000 == 0;
}

function getColor(ign) {
    const r = Math.random() * 255;
    const g = Math.random() * 255;
    const b = Math.random() * 255;

    if (
        ign.r > r - ign.round &&
        ign.r < r + ign.round &&
        ign.g > g - ign.round &&
        ign.g < g + ign.round &&
        ign.b > b - ign.round &&
        ign.b < b + ign.round
    ) {
        return getColor(ign);
    }

    return `rgb(${r}, ${g}, ${b})`;
}

function randomPossiblity(ch) {
    return Math.floor(Math.random() * ch) == 0;
}

function drawCrack(ctx, startX, startY, endX, endY, options = {}) {
    const {
        segments = 20,
        amplitude = 10,
        thickness = 30,
        randomness = 0.7,
        offsets = [],
    } = options;

    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    const dx = endX - startX;
    const dy = endY - startY;
    const length = Math.hypot(dx, dy);

    const ux = dx / length;
    const uy = dy / length;

    // Perpendicular
    const px = -uy;
    const py = ux;
    const leftPoints = [];
    const rightPoints = [];

    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        let x = startX + dx * t;
        let y = startY + dy * t;
        let offset;

        if (offsets[i] !== undefined) {
            offset = offsets[i];
        } else {
            offset = (Math.random() * 2 - 1) * amplitude * randomness;
            offsets[i] = offset;
        }
        x += px * offset;
        y += py * offset;
        const half = thickness / 2;
        leftPoints.push({
            x: x + px * half,
            y: y + py * half,
        });
        rightPoints.push({
            x: x - px * half,
            y: y - py * half,
        });
    }

    ctx.beginPath();

    // reft  edge
    ctx.moveTo(leftPoints[0].x, leftPoints[0].y);
    for (let i = 1; i < leftPoints.length; i++) {
        ctx.lineTo(leftPoints[i].x, leftPoints[i].y);
    }

    // right edge
    for (let i = rightPoints.length - 1; i >= 0; i--) {
        ctx.lineTo(rightPoints[i].x, rightPoints[i].y);
    }

    ctx.closePath();
    ctx.fill();

    ctx.restore();

    return offsets;
}
