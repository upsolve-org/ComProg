# Geometry with vectors

Most contest geometry needs only two operations on vectors. Both use whole numbers, so the answers are exact.

## 1. Dot and Cross Product

For vectors $a = (x_1, y_1)$ and $b = (x_2, y_2)$:

- **Dot product** $x_1 x_2 + y_1 y_2$. It is zero when the vectors are perpendicular, positive when the angle between them is less than 90°.
- **Cross product** $x_1 y_2 - y_1 x_2$. It is positive when $b$ is counterclockwise from $a$, negative when it is clockwise, and zero when they are on one line.

For three points, $\text{cross}(q - p,\ r - p)$ tells you whether the path $p \to q \to r$ turns left, turns right or goes straight. Its absolute value is twice the area of the triangle.

## 2. Area of a Polygon

Add the cross products of neighbouring corners, going around once. The absolute value of the sum is twice the area. Keep it doubled, because doubled areas stay whole numbers when the corners are whole numbers.

## 3. Do Two Segments Cross?

Segment $ab$ separates $c$ and $d$ when $\text{cross}(b-a, c-a)$ and $\text{cross}(b-a, d-a)$ have different signs. The segments cross when each one separates the ends of the other. When a cross product is zero, also check whether that point lies between the two ends.

## 4. Convex Hull

The convex hull is the shape of a rubber band stretched around the points. Sort the points, then walk along them and keep a chain that only turns left. When a new point makes a right turn, remove the previous one. Doing this once forward and once backward gives the lower and the upper half.

The program reads $n$ points and prints the number of hull corners, then twice the area of the hull.

```python
import sys


def cross(p, q, r):
    return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])


def convex_hull(points):
    points = sorted(set(points))
    if len(points) < 3:
        return points
    hull = []
    for half in (points, points[::-1]):
        start = len(hull)
        for p in half:
            while len(hull) >= start + 2 and cross(hull[-2], hull[-1], p) <= 0:
                hull.pop()
            hull.append(p)
        hull.pop()                       # the next half starts with this point
    return hull


def main():
    data = list(map(int, sys.stdin.read().split()))
    points = list(zip(data[1::2], data[2::2]))
    hull = convex_hull(points)
    doubled = 0
    for i, (x1, y1) in enumerate(hull):
        x2, y2 = hull[(i + 1) % len(hull)]
        doubled += x1 * y2 - y1 * x2
    print(len(hull), doubled)


main()
```

Example input:

```text
6
0 0
4 0
4 4
0 4
2 2
2 0
```

Example output:

```text
4 32
```

Using `<= 0` removes points in the middle of an edge. Use `< 0` to keep them.

## 5. Practical Advice

- Stay with integers as long as you can. Compare squared distances instead of taking square roots.
- Coordinates up to $10^9$ give cross products up to about $4 \times 10^{18}$. That still fits in a 64-bit integer, but adding several of them may not.
- Draw the special cases: all points on one line, repeated points, and fewer than three points.
- Sorting takes $O(n \log n)$. The two walks take $O(n)$, because each point is added and removed at most once.
