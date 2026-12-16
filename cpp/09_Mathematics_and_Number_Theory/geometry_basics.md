# Computational Geometry Basics

The most important discipline in contest computational geometry is **staying in exact integer arithmetic** whenever coordinates are integers. Floating-point slopes, `atan2`, and `sqrt` introduce rounding bugs on collinear or nearly parallel points, whereas integer 2D vectors (`Point` with `long long` coordinates and `__int128` when coordinates reach $10^9$) give 100% exact answers for orientation, segment intersection, polygon area, Pick's theorem, convex hull, and point-in-polygon!

---

## 1. Exact Integer 2D Vectors: Dot and Cross Products

Represent points/vectors as `struct Point { long long x, y; };`. For $\vec{a} = (x_1, y_1)$ and $\vec{b} = (x_2, y_2)$:

- **Dot product:** $\vec{a} \cdot \vec{b} = x_1 x_2 + y_1 y_2 = \|\vec{a}\| \|\vec{b}\| \cos \theta$.
  - $> 0$: acute angle ($< 90^\circ$); $= 0$: perpendicular; $< 0$: obtuse ($> 90^\circ$).
  - Squared norm $\|\vec{a}\|^2 = x_1^2 + y_1^2$ compares distances with zero floating-point roots.
- **2D Cross product:** $\vec{a} \times \vec{b} = x_1 y_2 - y_1 x_2 = \|\vec{a}\| \|\vec{b}\| \sin \theta$.
  - $> 0$: $\vec{b}$ is **counterclockwise (CCW)** from $\vec{a}$;
  - $< 0$: $\vec{b}$ is **clockwise (CW)** from $\vec{a}$;
  - $= 0$: **collinear**.

For three points $A, B, C$, the **orientation test** is:
$$\operatorname{orient}(A, B, C) = (B - A) \times (C - A)$$
($> 0$: left/CCW turn, $< 0$: right/CW turn, $= 0$: collinear).

**Overflow warning in C++:** If coordinates lie in $[-10^9, 10^9]$, then $(B_x - A_x) \in [-2 \times 10^9, 2 \times 10^9]$, so the cross product can reach $8 \times 10^{18}$ — dangerously close to `LLONG_MAX` ($\approx 9.22 \times 10^{18}$)! Computing `cross` in `__int128` (or returning `int` sign `-1 / 0 / +1` from `__int128`) makes orientation completely overflow-proof!

---

## 2. Segment Intersection (Exact, Including Collinear Overlap)

Point $P$ lies on closed segment $AB$ iff:
$$\operatorname{orient}(A, B, P) = 0 \quad \land \quad (A - P) \cdot (B - P) \le 0$$
(The dot product $(A - P) \cdot (B - P) \le 0$ cleanly tests whether $P$ lies inside the bounding box of $AB$!)

Using sign values `sgn(orient(...))` $\in \{-1, 0, +1\}$ (never multiplying raw 64-bit cross products!):
- **Proper crossing:** `s1 * s2 < 0 && s3 * s4 < 0` where `s1 = sgn(orient(A, B, C))`, `s2 = sgn(orient(A, B, D))`, `s3 = sgn(orient(C, D, A))`, `s4 = sgn(orient(C, D, B))`.
- **Touch / overlap:** Any of `onSegment(A, B, C)`, `onSegment(A, B, D)`, `onSegment(C, D, A)`, `onSegment(C, D, B)`.

---

## 3. Shoelace Formula ($2 \times \text{Area}$) and Pick's Theorem

### Shoelace Formula
For a simple polygon $P_0, \dots, P_{n-1}$ (ordered CCW or CW, $P_n = P_0$):
$$2A = \left|\sum_{i=0}^{n-1} \bigl(P_i \times P_{i+1}\bigr)\right|$$
Keep $2A$ as an exact integer (`__int128` if $N$ is large and coordinates are $10^9$, or `long long` if $2A \le 9 \times 10^{18}$).

### Pick's Theorem
For a simple polygon with integer vertices, area $A$, interior lattice points $I$, and boundary lattice points $B$:
$$A = I + \frac{B}{2} - 1 \implies I = \frac{2A - B + 2}{2}$$
where $B = \sum_{i=0}^{n-1} \gcd\bigl(|x_{i+1} - x_i|,\ |y_{i+1} - y_i|\bigr)$.

---

## 4. Andrew's Monotone Chain Convex Hull ($O(N \log N)$)

1. Sort points lexicographically by `(x, y)` and erase duplicates with `unique`. If `pts.size() <= 2`, return `pts`.
2. **Lower hull:** Scan `pts` forward; while `hull.size() >= 2` and `orient(hull[sz-2], hull[sz-1], p) <= 0`, `hull.pop_back()`; push `p`.
3. **Upper hull:** Scan `pts` backward with the same pop condition (guarding `hull.size() >= lowerSize + 1`).
4. Pop the duplicate closing point; the result is the strictly convex CCW hull!
- Replace `<= 0` with `< 0` only if the problem asks to keep collinear points along hull edges (and handle the all-collinear input case carefully).

---

## 5. Exact Point-in-Polygon (Ray Casting)

For any simple polygon $P_0, \dots, P_{n-1}$ and query point $Q$:
1. Check every edge: if `onSegment(P[i], P[i+1], Q)`, return `BOUNDARY`.
2. Count crossings of the rightward horizontal ray from $Q$: orient each edge $(A, B)$ so $A_y \le B_y$. It crosses iff:
   $$A_y \le Q_y < B_y \quad \land \quad \operatorname{orient}(A, B, Q) > 0$$
3. Odd count -> `INSIDE`; even -> `OUTSIDE`. Half-open `[A.y, B.y)` avoids double-counting shared vertices and ignores horizontal edges cleanly!

---

## 6. Worked Dry Run

Points: `(0,0), (4,0), (4,4), (0,4), (2,2), (2,0)`:
- Sorted unique: `(0,0), (0,4), (2,0), (2,2), (4,0), (4,4)`.
- Lower hull pushes `(0,0), (0,4)`, pops `(0,4)` at `(2,0)`, pushes `(2,2)`, pops `(2,2)` and `(2,0)` at `(4,0)`, pushes `(4,4)` -> `[(0,0), (4,0), (4,4)]`.
- Upper hull adds `(0,4)`.
- Final CCW hull: `[(0,0), (4,0), (4,4), (0,4)]`, 4 vertices, $2A = 32$.
- Pick's theorem: $B = 4 + 4 + 4 + 4 = 16$, $I = (32 - 16 + 2) / 2 = \mathbf{9}$.

---

## 7. Clean C++20 Implementation

Complete overflow-safe integer geometry library (`Point`, `orient`, `segmentsIntersect`, `polygonArea2`, `picksTheorem`, `convexHull`, `pointInPolygon`).

```cpp
#include <bits/stdc++.h>
using namespace std;

struct Point {
    long long x, y;
    Point operator+(const Point& o) const { return {x + o.x, y + o.y}; }
    Point operator-(const Point& o) const { return {x - o.x, y - o.y}; }
    auto operator<=>(const Point& o) const = default;
};

__int128 dot(const Point& a, const Point& b) {
    return (__int128)a.x * b.x + (__int128)a.y * b.y;
}

__int128 cross(const Point& a, const Point& b) {
    return (__int128)a.x * b.y - (__int128)a.y * b.x;
}

// Returns -1 (CW), 0 (collinear), +1 (CCW) without overflow for coords up to 10^18
int orient(const Point& a, const Point& b, const Point& c) {
    __int128 v = cross(b - a, c - a);
    return (v > 0) - (v < 0);
}

bool onSegment(const Point& a, const Point& b, const Point& p) {
    return orient(a, b, p) == 0 && dot(a - p, b - p) <= 0;
}

bool segmentsIntersect(const Point& a, const Point& b, const Point& c, const Point& d) {
    int o1 = orient(a, b, c), o2 = orient(a, b, d);
    int o3 = orient(c, d, a), o4 = orient(c, d, b);
    if (o1 * o2 < 0 && o3 * o4 < 0) return true;
    return onSegment(a, b, c) || onSegment(a, b, d) ||
           onSegment(c, d, a) || onSegment(c, d, b);
}

long long polygonArea2(const vector<Point>& poly) {
    __int128 s = 0;
    int n = (int)poly.size();
    for (int i = 0; i < n; i++) s += cross(poly[i], poly[(i + 1) % n]);
    if (s < 0) s = -s;
    return (long long)s;
}

pair<long long, long long> picksTheorem(const vector<Point>& poly) {
    long long area2 = polygonArea2(poly);
    long long boundary = 0;
    int n = (int)poly.size();
    for (int i = 0; i < n; i++) {
        Point d = poly[(i + 1) % n] - poly[i];
        boundary += gcd(llabs(d.x), llabs(d.y));
    }
    long long interior = (area2 - boundary + 2) / 2;
    return {interior, boundary};
}

vector<Point> convexHull(vector<Point> pts) {
    sort(pts.begin(), pts.end());
    pts.erase(unique(pts.begin(), pts.end()), pts.end());
    if (pts.size() <= 2) return pts;

    vector<Point> hull;
    for (int pass = 0; pass < 2; pass++) {
        size_t start = hull.size();
        for (const Point& p : pts) {
            while (hull.size() >= start + 2 &&
                   orient(hull[hull.size() - 2], hull.back(), p) <= 0) {
                hull.pop_back();
            }
            hull.push_back(p);
        }
        hull.pop_back();
        reverse(pts.begin(), pts.end());
    }
    return hull;
}

// Returns 0 = OUTSIDE, 1 = INSIDE, 2 = BOUNDARY
int pointInPolygon(const vector<Point>& poly, const Point& q) {
    bool inside = false;
    int n = (int)poly.size();
    for (int i = 0; i < n; i++) {
        Point a = poly[i], b = poly[(i + 1) % n];
        if (onSegment(a, b, q)) return 2;
        if (a.y > b.y) swap(a, b);
        if (a.y <= q.y && q.y < b.y && orient(a, b, q) > 0) inside = !inside;
    }
    return inside ? 1 : 0;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<Point> pts(n);
    for (auto& p : pts) cin >> p.x >> p.y;
    vector<Point> hull = convexHull(pts);
    cout << hull.size() << ' ' << polygonArea2(hull) << '\n';
}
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

- **Overflow in 64-bit `cross` or `o1 * o2`:** When $|x|, |y| \le 10^9$, `(b.x - a.x) * (c.y - a.y)` can reach $4 \times 10^{18}$ and their difference can reach $8 \times 10^{18}$. Using `__int128` inside `cross` and returning `-1 / 0 / +1` from `orient` makes `o1 * o2` completely safe (`-1`, `0`, or `+1`).
- **Missing deduplication in Convex Hull:** Duplicate points can leave repeated vertices on the hull or break degenerate cases; always `sort` then `erase(unique(...))`.
- **All points collinear with `< 0` hull:** If a problem requires keeping collinear boundary points (`< 0` instead of `<= 0`), check `if (hull.size() == pts.size())` after the lower pass so the reverse pass does not duplicate interior collinear points!
- **Double-counting vertices in Point-in-Polygon:** Always check `onSegment` first and use strict half-open `a.y <= q.y && q.y < b.y` with `a.y < b.y`.
- **Floating-point area division:** Never print `area2 / 2.0` if the problem accepts exact `2 * Area` or requires exact `.0` / `.5` formatting (`cout << area2 / 2 << (area2 % 2 ? ".5" : ".0")`).

---

## 9. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| `dot`, `cross`, `orient`, `segmentsIntersect` | $O(1)$ | $O(1)$ |
| Shoelace Area (`polygonArea2`) | $O(N)$ | $O(1)$ |
| Pick's Theorem (`picksTheorem`) | $O(N \log(\max \text{coord}))$ | $O(1)$ |
| Andrew's Monotone Chain (`convexHull`) | $O(N \log N)$ | $O(N)$ |
| Exact Point-in-Polygon (`pointInPolygon`) | $O(N)$ per query | $O(1)$ |
