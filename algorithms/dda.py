from math import floor

from models.pixel import Position


def nearest(value: float) -> int:
    # round() sends .5 to the even number, which makes uneven steps.
    return floor(value + 0.5)


def DDA(p0: Position, p1: Position) -> list[Position]:
    dif_x = p1.x - p0.x
    dif_y = p1.y - p0.y

    steps = max(abs(dif_x), abs(dif_y))

    if steps == 0:
        return [Position(p0.x, p0.y)]

    x_inc = dif_x / steps
    y_inc = dif_y / steps

    points = []
    x = p0.x
    y = p0.y

    for _ in range(steps + 1):
        points.append(Position(nearest(x), nearest(y)))

        x += x_inc
        y += y_inc

    return points
