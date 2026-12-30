// The same algorithm as algorithms/dda.py. The tests check that both agree.
const nearest = value => Math.floor(value + 0.5);

export function dda(p0, p1) {
    const difX = p1.x - p0.x;
    const difY = p1.y - p0.y;
    const steps = Math.max(Math.abs(difX), Math.abs(difY));
    if (steps === 0) return [{ x: p0.x, y: p0.y }];

    const xInc = difX / steps;
    const yInc = difY / steps;

    const points = [];
    let { x, y } = p0;
    for (let i = 0; i <= steps; i++) {
        points.push({ x: nearest(x), y: nearest(y) });
        x += xInc;
        y += yInc;
    }
    return points;
}
