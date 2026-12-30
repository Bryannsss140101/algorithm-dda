from flask import Flask, abort, jsonify, request

from algorithms.dda import DDA
from models.pixel import RGB, Pixel, Position

MAX_COORDINATE = 10_000

app = Flask(__name__, static_folder="web", static_url_path="")


@app.route("/")
def index():
    # The page asks this server for the pixels instead of using web/dda.js.
    with app.open_resource("web/index.html", "r", encoding="utf-8") as page:
        return page.read().replace("<body>", '<body data-api="/draw">')


@app.route("/draw", methods=["POST"])
def draw():
    data = request.get_json()
    try:
        x0, y0, x1, y1 = (int(data[key]) for key in ("x0", "y0", "x1", "y1"))
        color = RGB(int(data["r"]), int(data["g"]), int(data["b"]))
        size = int(data["size"])
    except (KeyError, TypeError, ValueError, OverflowError):
        abort(400)
    if max(map(abs, (x0, y0, x1, y1))) > MAX_COORDINATE:
        abort(400)

    pixels = [Pixel(point, color, size) for point in DDA(Position(x0, y0), Position(x1, y1))]

    return jsonify(
        [
            {
                "x": pixel.position.x,
                "y": pixel.position.y,
                "size": pixel.size,
                "color": pixel.color.to_hex(),
            }
            for pixel in pixels
        ]
    )


if __name__ == "__main__":
    app.run()
