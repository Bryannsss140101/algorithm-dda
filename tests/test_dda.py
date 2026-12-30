import json
import random
import shutil
import subprocess
from pathlib import Path

import pytest

from algorithms.dda import DDA
from app import app
from models.pixel import RGB, Position

ROOT = Path(__file__).parent.parent

random.seed(7)
SEGMENTS = [[random.randint(-200, 200) for _ in range(4)] for _ in range(2000)]


def trace(x0, y0, x1, y1):
    return [(p.x, p.y) for p in DDA(Position(x0, y0), Position(x1, y1))]


def test_example_of_the_report():
    assert trace(0, 0, 5, 3) == [(0, 0), (1, 1), (2, 1), (3, 2), (4, 2), (5, 3)]


def test_single_point():
    assert trace(4, 4, 4, 4) == [(4, 4)]


def test_half_slope_has_even_steps():
    assert [y for _, y in trace(0, 0, 8, 4)] == [0, 1, 1, 2, 2, 3, 3, 4, 4]


def test_lines_are_continuous_and_close_to_the_ideal():
    for x0, y0, x1, y1 in SEGMENTS:
        points = trace(x0, y0, x1, y1)
        steps = max(abs(x1 - x0), abs(y1 - y0))
        assert points[0] == (x0, y0) and points[-1] == (x1, y1)
        assert len(points) == steps + 1
        for (ax, ay), (bx, by) in zip(points, points[1:]):
            assert max(abs(ax - bx), abs(ay - by)) == 1
        for i, (x, y) in enumerate(points):
            assert abs(x - (x0 + i * (x1 - x0) / max(steps, 1))) < 0.5 + 1e-9
            assert abs(y - (y0 + i * (y1 - y0) / max(steps, 1))) < 0.5 + 1e-9


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node.js")
def test_javascript_gives_the_same_pixels():
    script = (
        "import { dda } from './web/dda.js';"
        "import { readFileSync } from 'node:fs';"
        "const s = JSON.parse(readFileSync(0));"
        "console.log(JSON.stringify(s.map(([a, b, c, d]) =>"
        " dda({ x: a, y: b }, { x: c, y: d }).map(p => [p.x, p.y]))));"
    )
    result = subprocess.run(
        ["node", "--input-type=module", "-e", script],
        input=json.dumps(SEGMENTS), capture_output=True, text=True, check=True, cwd=ROOT,
    )
    assert json.loads(result.stdout) == [[list(p) for p in trace(*s)] for s in SEGMENTS]


def test_color():
    assert RGB(300, -5, 16).to_hex() == "#ff0010"


def test_server():
    client = app.test_client()
    line = {"x0": 0, "y0": 0, "x1": 5, "y1": 3, "r": 255, "g": 0, "b": 0, "size": 5}

    pixels = client.post("/draw", json=line).get_json()
    assert len(pixels) == 6
    assert pixels[1] == {"x": 1, "y": 1, "size": 5, "color": "#ff0000"}

    assert client.post("/draw", json={"x0": 1}).status_code == 400
    assert client.post("/draw", json=[1]).status_code == 400
    assert client.post("/draw", json=line | {"x1": 10**9}).status_code == 400

    assert b'data-api="/draw"' in client.get("/").data
    for file in ("app.js", "dda.js", "style.css"):
        assert client.get(f"/{file}").status_code == 200
