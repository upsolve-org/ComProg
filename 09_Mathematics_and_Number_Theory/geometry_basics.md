# Computational Geometry Basics

Computational geometry becomes painless once you follow one golden rule: **stay in exact integer arithmetic for as long as possible**. Slopes (`dy / dx`), trigonometry (`atan2`), and square roots introduce catastrophic rounding errors on collinear or nearly parallel points. Almost every classic contest geometry primitive — orientation, segment intersection, polygon area, lattice points, convex hull, and point-in-polygon — reduces cleanly to two exact integer vector operations: the **dot product** and the **2D cross product**.

---

## 1. Exact Integer 2D Vectors: Dot and Cross Products

Represent a 2D point/vector as $(x, y) \in \mathbb{Z}^2$. For vectors $\vec{a} = (x_1, y_1)$ and $\vec{b} = (x_2, y_2)$:

- **Dot product:** $\vec{a} \cdot \vec{b} = x_1 x_2 + y_1 y_2 = \|\vec{a}\| \|\vec{b}\| \cos \theta$.
  - Positive iff the angle $\theta < 90^\circ$; zero iff perpendicular; negative iff $\theta > 90^\circ$.
  - Squared length $\|\vec{a}\|^2 = \vec{a} \cdot \vec{a} = x_1^2 + y_1^2$ lets you compare distances with zero square roots.
- **2D Cross product (determinant):** $\vec{a} \times \vec{b} = x_1 y_2 - y_1 x_2 = \|\vec{a}\| \|\vec{b}\| \sin \theta$.
  - Positive iff $\vec{b}$ is **counterclockwise (CCW / left turn)** from $\vec{a}$.
  - Negative iff $\vec{b}$ is **clockwise (CW / right turn)** from $\vec{a}$.
  - Zero iff $\vec{a}$ and $\vec{b}$ are **collinear**.
  - $|\vec{a} \times \vec{b}|$ is the area of the parallelogram spanned by $\vec{a}$ and $\vec{b}$, so $\frac{1}{2}|\vec{a} \times \vec{b}|$ is the triangle area.

For three points $A, B, C$, define the **orientation predicate**:
$$\operatorname{orient}(A, B, C) = (B - A) \times (C - A) = (B_x - A_x)(C_y - A_y) - (B_y - A_y)(C_x - A_x)$$
- $> 0$: $A \to B \to C$ turns **left (CCW)**,
- $< 0$: $A \to B \to C$ turns **right (CW)**,
- $= 0$: $A, B, C$ are **collinear**.

---

## 2. Segment Intersection (Exact, Including Collinear Cases)

Do closed segments $AB$ and $CD$ share at least one point?

First check whether point $P$ lies on closed segment $AB$:
$$P \in \overline{AB} \iff \operatorname{orient}(A, B, P) = 0 \ \land\ \min(A_x, B_x) \le P_x \le \max(A_x, B_x) \ \land\ \min(A_y, B_y) \le P_y \le \max(A_y, B_y)$$
(Equivalently, $\operatorname{orient}(A, B, P) = 0$ and $(A - P) \cdot (B - P) \le 0$!)

Let $o_1 = \operatorname{sgn}(\operatorname{orient}(A, B, C))$, $o_2 = \operatorname{sgn}(\operatorname{orient}(A, B, D))$, $o_3 = \operatorname{sgn}(\operatorname{orient}(C, D, A))$, $o_4 = \operatorname{sgn}(\operatorname{orient}(C, D, B))$:
1. **Proper (strict) crossing:** $o_1 \cdot o_2 < 0$ AND $o_3 \cdot o_4 < 0$ (each segment strictly straddles the line of the other).
2. **Endpoint / collinear touch:** At least one endpoint lies on the opposite segment (`on_segment(A, B, C)` or `on_segment(A, B, D)` or `on_segment(C, D, A)` or `on_segment(C, D, B)`).

This covers ALL cases: strict crossings, T-junctions, shared endpoints, and collinear overlaps, with zero divisions and zero floats!

---

## 3. Polygon Area (Shoelace) and Pick's Theorem

### Shoelace Formula ($2 \times \text{Area}$)
For a simple polygon with vertices $P_0, P_1, \dots, P_{n-1}$ in order (CCW or CW, with $P_n = P_0$):

$$2A = \left|\sum_{i=0}^{n-1} \bigl(x_i y_{i+1} - y_i x_{i+1}\bigr)\right|$$

Always keep the **doubled area $2A$** as an exact integer (for integer vertices, $2A$ is ALWAYS an integer; area itself is either an integer or half-integer). The signed sum is positive when vertices are in CCW order and negative in CW order.

### Pick's Theorem (Lattice Points Inside a Simple Lattice Polygon)
If all vertices of a simple polygon have integer coordinates, let:
- $A$ = area of the polygon,
- $I$ = number of integer lattice points **strictly inside** the polygon,
- $B$ = number of integer lattice points **on the boundary** (including vertices).

**Pick's Theorem:**
$$A = I + \frac{B}{2} - 1 \iff 2I = 2A - B + 2$$

How do you compute $B$ in $O(N \log(\max \text{coord}))$? On edge $P_i P_{i+1}$, the number of lattice points excluding one endpoint is $\gcd(|x_{i+1} - x_i|, |y_{i+1} - y_i|)$. Summing around all $n$ edges gives exact $B$, and then $I = (2A - B + 2) // 2$!

---

## 4. Andrew's Monotone Chain Convex Hull ($O(N \log N)$)

The **convex hull** is the smallest convex polygon enclosing a set of $N$ points. Andrew's Monotone Chain is simpler and safer than Graham Scan because it sorts **lexicographically by `(x, y)`** — no polar angle sorting or `atan2` needed!

1. Sort points lexicographically `(x, y)` and remove duplicates. If $N \le 2$, return them directly.
2. **Lower hull:** Scan sorted points left-to-right. While the last two hull points and current point $P$ do NOT make a strict left turn (`orient(hull[-2], hull[-1], P) <= 0`), pop `hull[-1]`. Append $P$.
3. **Upper hull:** Scan sorted points right-to-left with the exact same `orient <= 0` pop condition (guarding against popping below the start of the upper hull).
4. Drop the duplicated endpoints between lower and upper halves. The result is the CCW hull!

- Use `<= 0` to keep only **strict corners** (discarding collinear points on hull edges).
- Use `< 0` to **retain** collinear boundary points (watch the all-collinear special case if doing so!).

---

## 5. Point-in-Polygon (Ray Casting + Boundary Test)

Given a simple polygon $P_0, \dots, P_{n-1}$ (not necessarily convex!) and a query point $Q$:

1. First check every edge $P_i P_{i+1}$: if `on_segment(P_i, P_{i+1}, Q)` is true, $Q$ is on the **BOUNDARY**.
2. Otherwise cast a horizontal ray from $Q$ to $(+\infty, Q_y)$ and count crossings using half-open $y$-intervals (so ray hits at shared vertices are counted once, never twice!):
   - An edge $(A, B)$ with $A_y \le B_y$ (swap if needed) crosses the ray iff:
     $$A_y \le Q_y < B_y \quad \text{and} \quad \operatorname{orient}(A, B, Q) > 0$$
   - Why `orient(A, B, Q) > 0`? Since $A$ is strictly below $B$ ($A_y < B_y$), $Q$ lies strictly to the **left** of the upward directed segment $A \to B$ if and only if the rightward horizontal ray from $Q$ crosses $A \to B$!
3. Odd crossing count -> **INSIDE**; even -> **OUTSIDE**. Entirely exact integer arithmetic, $O(N)$ per query!

---

## 6. Worked Dry Run: Convex Hull and Pick's Theorem

Points: `(0, 0), (4, 0), (4, 4), (0, 4), (2, 2), (2, 0)`.
Sorted unique: `(0,0), (0,4), (2,0), (2,2), (4,0), (4,4)`.

- **Lower hull** (left to right):
  - Push `(0,0)`, `(0,4)`.
  - `(2,0)`: `orient((0,0),(0,4),(2,0)) = -8 <= 0` -> pop `(0,4)`! Push `(2,0)`. Hull: `[(0,0), (2,0)]`.
  - `(2,2)`: `orient((0,0),(2,0),(2,2)) = +4 > 0` -> push `(2,2)`.
  - `(4,0)`: `orient((2,0),(2,2),(4,0)) = -4 <= 0` -> pop `(2,2)`. `orient((0,0),(2,0),(4,0)) = 0 <= 0` -> pop `(2,0)`! Push `(4,0)`.
  - `(4,4)`: `orient((0,0),(4,0),(4,4)) = +16 > 0` -> push `(4,4)`. Lower hull: `[(0,0), (4,0), (4,4)]`.
- **Upper hull** (right to left, popping last `(4,4)` boundary): yields `[(4,4), (0,4), (0,0)]`.
- **Final CCW hull:** `[(0,0), (4,0), (4,4), (0,4)]` (4 corners).
- **Shoelace:** $2A = (0\cdot 0 - 0\cdot 4) + (4\cdot 4 - 0\cdot 4) + (4\cdot 4 - 4\cdot 0) + (0\cdot 0 - 4\cdot 0) = 32 \implies A = 16$.
- **Pick's Theorem:** Boundary lattice points $B = 4 + 4 + 4 + 4 = 16$. Interior lattice points $I = (32 - 16 + 2) / 2 = \mathbf{9}$ (the $3 \times 3$ grid $\{1, 2, 3\}^2$). Exact!

---

## 7. Clean Python Implementation

Complete integer-only geometry toolkit: orientation, segment intersection, shoelace $2A$, Pick's theorem $(I, B)$, Andrew's Monotone Chain convex hull, and exact Point-in-Polygon.

```python
import math
import sys


def cross(a, b):
    return a[0] * b[1] - a[1] * b[0]


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1]


def orient(a, b, c):
    """Positive if a->b->c is CCW, negative if CW, 0 if collinear."""
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])


def on_segment(a, b, p):
    """True iff point p lies on closed segment ab."""
    if orient(a, b, p) != 0:
        return False
    return (
        min(a[0], b[0]) <= p[0] <= max(a[0], b[0])
        and min(a[1], b[1]) <= p[1] <= max(a[1], b[1])
    )


def segments_intersect(a, b, c, d):
    o1 = orient(a, b, c)
    o2 = orient(a, b, d)
    o3 = orient(c, d, a)
    o4 = orient(c, d, b)
    if (o1 > 0 and o2 < 0 or o1 < 0 and o2 > 0) and (
        o3 > 0 and o4 < 0 or o3 < 0 and o4 > 0
    ):
        return True
    return (
        on_segment(a, b, c)
        or on_segment(a, b, d)
        or on_segment(c, d, a)
        or on_segment(c, d, b)
    )


def polygon_area2(poly):
    """Exact 2 * Area of a simple polygon."""
    n = len(poly)
    s = 0
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        s += x1 * y2 - y1 * x2
    return abs(s)


def picks_theorem(poly):
    """Return (interior_points, boundary_points) for a simple lattice polygon."""
    n = len(poly)
    area2 = polygon_area2(poly)
    boundary = 0
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        boundary += math.gcd(abs(x2 - x1), abs(y2 - y1))
    interior = (area2 - boundary + 2) // 2
    return interior, boundary


def convex_hull(points):
    """Andrew's Monotone Chain: strictly convex CCW hull in O(N log N)."""
    pts = sorted(set(points))
    if len(pts) <= 2:
        return pts
    lower = []
    for p in pts:
        while len(lower) >= 2 and orient(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    upper = []
    for p in reversed(pts):
        while len(upper) >= 2 and orient(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


def point_in_polygon(poly, q):
    """Return 'BOUNDARY', 'INSIDE', or 'OUTSIDE' using exact integer ray casting."""
    n = len(poly)
    inside = False
    qx, qy = q
    for i in range(n):
        a = poly[i]
        b = poly[(i + 1) % n]
        if on_segment(a, b, q):
            return "BOUNDARY"
        # Ensure a is the lower endpoint
        if a[1] > b[1]:
            a, b = b, a
        if a[1] <= qy < b[1] and orient(a, b, q) > 0:
            inside = not inside
    return "INSIDE" if inside else "OUTSIDE"


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n = data[0]
    pts = [(data[1 + 2 * i], data[2 + 2 * i]) for i in range(n)]
    hull = convex_hull(pts)
    sys.stdout.write(f"{len(hull)} {polygon_area2(hull)}\n")


if __name__ == "__main__":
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

---

## 8. Common Pitfalls and Edge Cases

- **Using floating-point slopes or `atan2`:** Two nearly parallel edges with coordinates $\sim 10^9$ can have slopes differing by $10^{-18}$, smaller than IEEE-754 double precision ($10^{-16}$). Never divide when cross product works!
- **Duplicate points and collinear points in Convex Hull:** Always deduplicate (`sorted(set(points))`) before Monotone Chain. If all points are collinear, `<= 0` leaves the two extreme endpoints, while `< 0` would duplicate middle points between `lower` and `upper` unless you handle collinear inputs separately!
- **Multiplying raw `orient` values for sign test:** Checking `o1 * o2 < 0` works in Python, but in C++ multiplying two cross products up to $4 \times 10^{18}$ immediately overflows 64-bit integers. Comparing signs explicitly (`(o1 > 0) != (o2 > 0)` when both non-zero) is cleaner everywhere.
- **Double-counting vertices in Ray Casting:** Using `a[1] <= qy <= b[1]` double-counts whenever the horizontal ray passes through a polygon vertex. The half-open rule `a[1] <= qy < b[1]` guarantees exact parity across every vertex and horizontal edge.
- **Degenerate segments ($A = B$):** `on_segment` and `segments_intersect` above handle zero-length segments automatically without division by zero.

---

## 9. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Dot / Cross / Orientation / Segment Intersection | $O(1)$ | $O(1)$ |
| Shoelace Area ($2A$) | $O(N)$ | $O(1)$ |
| Pick's Theorem (Interior & Boundary Lattice Points) | $O(N \log(\max \text{coord}))$ | $O(1)$ |
| Andrew's Monotone Chain Convex Hull | $O(N \log N)$ | $O(N)$ |
| Exact Point-in-Polygon (Simple Polygon) | $O(N)$ per query | $O(1)$ |
