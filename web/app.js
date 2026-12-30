import { dda } from "./dda.js";

const $ = id => document.getElementById(id);
const canvas = $("canvas");
const ctx = canvas.getContext("2d");
const api = document.body.dataset.api;
const still = matchMedia("(prefers-reduced-motion: reduce)");

// A line keeps its two ends in screen units, so it can be traced again
// when the pixel size changes.
let lines = [];
let start = null;   // first end of the line being drawn
let cursor = null;  // where the second end would go

const size = () => Number($("size").value);
const cell = p => ({ x: Math.floor(p.x / size()), y: Math.floor(p.y / size()) });
const center = c => ({ x: (c.x + 0.5) * size(), y: (c.y + 0.5) * size() });

// With Flask, the pixels come from the Python version.
async function pixelsOf(line) {
    const p0 = cell(line.p0);
    const p1 = cell(line.p1);
    if (!api) return dda(p0, p1);
    const [r, g, b] = line.color;
    const response = await fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ x0: p0.x, y0: p0.y, x1: p1.x, y1: p1.y, r, g, b, size: size() })
    });
    if (!response.ok) throw new Error(`Server error ${response.status}`);
    return response.json();
}

async function trace(line, animate) {
    const version = line.version = (line.version ?? 0) + 1;
    try {
        const pixels = await pixelsOf(line);
        if (version !== line.version) return;
        line.pixels = pixels;
        line.size = size();
        line.began = animate && !still.matches ? performance.now() : -Infinity;
        requestAnimationFrame(draw);
    } catch (error) {
        console.error(error);
        lines = lines.filter(other => other !== line);
        update();
        $("status").textContent = "The line could not be drawn. Try again.";
    }
}

function guide(from, to) {
    const a = center(cell(from));
    const b = center(cell(to));
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
}

function draw(now = performance.now()) {
    const { clientWidth: width, clientHeight: height } = canvas;
    const s = size();
    ctx.clearRect(0, 0, width, height);

    if (s >= 6) {
        ctx.strokeStyle = "#262626";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = s; x < width; x += s) { ctx.moveTo(x - 0.5, 0); ctx.lineTo(x - 0.5, height); }
        for (let y = s; y < height; y += s) { ctx.moveTo(0, y - 0.5); ctx.lineTo(width, y - 0.5); }
        ctx.stroke();
    }

    let moving = false;
    const gap = s >= 6 ? 1 : 0;
    for (const line of lines) {
        if (!line.pixels || line.size !== s) continue;
        const { length } = line.pixels;
        const perPixel = Math.min(45, 900 / length);
        const count = Math.min(length, Math.floor((now - line.began) / perPixel) + 1);
        ctx.fillStyle = `rgb(${line.color})`;
        for (const p of line.pixels.slice(0, count)) ctx.fillRect(p.x * s, p.y * s, s - gap, s - gap);
        if (count < length) moving = true;
    }
    if (s >= 10) {
        for (const line of lines) if (line.pixels && line.size === s) guide(line.p0, line.p1);
    }

    if (start) {
        const c = cell(start);
        ctx.fillStyle = `rgb(${color()})`;
        ctx.fillRect(c.x * s, c.y * s, s - gap, s - gap);
        if (cursor) guide(start, cursor);
    }
    if (moving) requestAnimationFrame(draw);
}

const color = () => ["r", "g", "b"].map(id => Number($(id).value));

function describe(line) {
    const a = cell(line.p0);
    const b = cell(line.p1);
    const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    if (!steps) return "One pixel: both points are the same.";
    const inc = d => (d < 0 ? "−" : "+") + Number(Math.abs(d / steps).toFixed(2));
    return `${steps} steps. Each step: x ${inc(b.x - a.x)}, y ${inc(b.y - a.y)}, then round.`;
}

function update() {
    $("undo").disabled = $("clear").disabled = !lines.length && !start;
    $("status").textContent =
        start ? "Now choose the second point."
        : lines.length > 0 && !lines.at(-1).example ? describe(lines.at(-1))
        : "Choose two points to draw a line.";
    draw();
}

function add(p0, p1, options = {}) {
    const line = { p0, p1, color: color(), ...options };
    lines.push(line);
    update();
    trace(line, true);
}

// Two clicks, or press, drag and release.
const at = event => ({ x: event.offsetX, y: event.offsetY });
const same = (a, b) => { const p = cell(a), q = cell(b); return p.x === q.x && p.y === q.y; };
let pressed = null;

function finish(point) {
    const from = start;
    start = cursor = null;
    if (lines[0]?.example) lines = [];
    add(from, point);
}

canvas.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary) return;
    canvas.setPointerCapture(event.pointerId);
    pressed = start ? "second" : "first";
    if (!start) start = at(event);
    cursor = at(event);
    update();
});
canvas.addEventListener("pointermove", event => {
    if (!start || !event.isPrimary) return;
    cursor = at(event);
    draw();
});
canvas.addEventListener("pointerup", event => {
    if (!start || !pressed || !event.isPrimary) return;
    const point = at(event);
    if (pressed === "second" || !same(start, point)) finish(point);
    pressed = null;
});
canvas.addEventListener("pointercancel", () => {
    start = cursor = pressed = null;
    update();
});

function undo() {
    if (start) start = cursor = null;
    else lines.pop();
    update();
}
function clear() {
    lines = [];
    start = cursor = null;
    update();
}
$("undo").addEventListener("click", undo);
$("clear").addEventListener("click", clear);
document.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "c") clear();
    if (event.key === "Escape" && start) undo();
});

function showValues() {
    for (const id of ["r", "g", "b", "size"]) $(`${id}-val`).textContent = $(id).value;
    $("color-preview").style.background = `rgb(${color()})`;
}
for (const id of ["r", "g", "b"]) $(id).addEventListener("input", () => { showValues(); draw(); });
$("size").addEventListener("input", () => {
    showValues();
    update();
    for (const line of lines) trace(line, false);
});

new ResizeObserver(() => {
    const ratio = devicePixelRatio;
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
}).observe(canvas);

showValues();
const { clientWidth: w, clientHeight: h } = canvas;
add({ x: w * 0.2, y: h * 0.65 }, { x: w * 0.8, y: h * 0.35 }, { example: true });
