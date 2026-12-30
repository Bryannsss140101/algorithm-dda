# Algorithm DDA

[![Build](https://github.com/Bryannsss140101/algorithm-dda/actions/workflows/ci.yml/badge.svg)](https://github.com/Bryannsss140101/algorithm-dda/actions/workflows/ci.yml)

Line rasterization with the Digital Differential Analyzer (DDA) algorithm, written in Python.

**[Live demo](https://bryannsss140101.github.io/algorithm-dda/)** · **[Report (Spanish)](https://bryannsss140101.github.io/technical-documentation/#dda)**

<p align="center">
  <a href="https://bryannsss140101.github.io/algorithm-dda/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="img/line-dark.svg">
      <img src="img/line-light.svg" alt="A line and the pixels chosen by the DDA algorithm" width="560">
    </picture>
  </a>
</p>

## Algorithm

A line is continuous, but a screen only has whole pixels. DDA walks along the line in equal steps and turns on the nearest pixel at each one.

1. The number of steps is the larger of `|Δx|` and `|Δy|`.
2. Each step adds `Δx / steps` to `x` and `Δy / steps` to `y`.
3. Both values are rounded to get the pixel.

Time and memory are O(n), where n is the number of steps.

## Usage

```python
from algorithms.dda import DDA
from models.pixel import Position

points = DDA(Position(0, 0), Position(5, 3))
# (0, 0) (1, 1) (2, 1) (3, 2) (4, 2) (5, 3)
```

## Run locally

Requires Python 3.10 or later.

```bash
git clone https://github.com/Bryannsss140101/algorithm-dda.git
cd algorithm-dda
pip install -r requirements.txt
python app.py
```

Open http://localhost:5000. Here the Flask server computes the pixels. The online demo runs a JavaScript version of the same algorithm, and the tests check that both give the same result.

```bash
pip install pytest
pytest
```

## License

[MIT](LICENSE)
