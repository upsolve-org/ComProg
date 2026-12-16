# GCD and the Extended Euclidean Algorithm

The **greatest common divisor** $\gcd(a, b)$ is the largest positive integer dividing both $a$ and $b$. While C++17+ supplies `std::gcd(a, b)` and `std::lcm(a, b)` in `<numeric>`, the **Extended Euclidean Algorithm** goes further: it finds integer coefficients $(x, y)$ satisfying **Bezout's identity** $ax + by = \gcd(a, b)$, which directly solves linear Diophantine equations $ax + by = c$, general modular inverses modulo composite $m$, and non-coprime Chinese Remainder systems.

---

## 1. Euclidean Algorithm and Lame's $O(\log \min(a, b))$ Bound

For any integers $a, b$ ($b \ne 0$), every common divisor of $(a, b)$ is also a common divisor of $(b, a \bmod b)$ and vice versa, giving:

$$\gcd(a, b) = \gcd(b,\ a \bmod b)$$

### Lame's Theorem
Suppose positive integers $a > b > 0$ require $k$ division steps before reaching remainder $0$, yielding remainders $r_0 = a > r_1 = b > r_2 > \dots > r_k \ge 1 > r_{k+1} = 0$.
Since $r_i = q_i r_{i+1} + r_{i+2}$ with $q_i \ge 1$, we have $r_i \ge r_{i+1} + r_{i+2}$. Starting from $r_k \ge 1 = F_2$ and $r_{k-1} \ge 2 = F_3$, induction gives $b = r_1 \ge F_{k+1}$ and $a = r_0 \ge F_{k+2}$ (Fibonacci numbers). Because $F_{k+1} \approx \phi^{k+1} / \sqrt{5}$ ($\phi = \frac{1+\sqrt{5}}{2}$):

$$k \le \log_\phi(\sqrt{5}\, b) \approx 2.08 \log_2 b = O(\log \min(a, b))$$

Even for 64-bit worst-case Fibonacci inputs $a, b \le 10^{18}$, Euclid takes at most **87 steps**.

---

## 2. Bezout's Identity and Extended Euclid

**Bezout's Identity:** For any integers $a, b$, there exist integers $x, y$ such that:

$$ax + by = g = \gcd(|a|, |b|)$$

Given $(g, x_1, y_1)$ solving $b x_1 + (a \bmod b) y_1 = g$, substitute $a \bmod b = a - (a / b) b$:

$$b x_1 + \bigl(a - (a / b) b\bigr) y_1 = g \implies a \cdot \underbrace{y_1}_{x} + b \cdot \underbrace{\bigl(x_1 - (a / b) y_1\bigr)}_{y} = g$$

This update works cleanly in C++ even with truncating integer division `/`, and an iterative loop avoids recursion completely while guaranteeing $|x| \le |b|/g$ and $|y| \le |a|/g$ so intermediate products never overflow `long long` for $|a|, |b| \le 10^{18}$!

---

## 3. Linear Diophantine Equations $ax + by = c$

Given integers $a, b, c$ (not both $a, b$ zero):

1. **Solvability:** Let $g = \gcd(|a|, |b|)$. Integer solutions exist **if and only if $g \mid c$**.
2. **Particular solution:** From $a x_g + b y_g = g$, scale by $c / g$ (using `__int128` if $|x_g \cdot (c/g)|$ might exceed $9 \times 10^{18}$):
   $$x_0 = x_g \cdot \frac{c}{g}, \qquad y_0 = y_g \cdot \frac{c}{g}$$
3. **General solution family ($t \in \mathbb{Z}$):**
   $$x(t) = x_0 + t \cdot \frac{b}{g}, \qquad y(t) = y_0 - t \cdot \frac{a}{g}$$
4. **Minimizing non-negative $x \ge 0$ (for $a, b > 0$):** Let $s_x = b / g$. Shift $x_0$ into $[0, s_x - 1]$ via `x = ((x0 % sx) + sx) % sx` (using `__int128` if needed), and recover $y = (c - ax) / b$.

---

## 4. General Modular Inverse ($\gcd(a, m) = 1$)

To find $a^{-1} \bmod m$ for **any** modulus $m \ge 2$ (prime OR composite):
Solve $ax + my = \gcd(a, m)$ via `extgcd(a, m, x, y)`.
- If $g \ne 1$: **no inverse exists**.
- If $g = 1$: `((x % m) + m) % m` is the unique inverse in $[0, m - 1]$.

Always normalize `((x % m) + m) % m` in C++ because `%` preserves the negative sign of `x`!

---

## 5. Worked Dry Run: $30x + 18y = 12$ and $7^{-1} \bmod 26$

### Solving $30x + 18y = 12$
Trace iterative `extgcd(30, 18)`:

| Step | `old_r, r` | `q = old_r / r` | `old_s, s` | `old_t, t` | Invariant `30*old_s + 18*old_t = old_r` |
|---|---|---|---|---|---|
| Init | `30, 18` | — | `1, 0` | `0, 1` | $30(1) + 18(0) = 30$ |
| 1 | `18, 12` | 1 | `0, 1` | `1, -1` | $30(0) + 18(1) = 18$ |
| 2 | `12, 6` | 1 | `1, -1` | `-1, 2` | $30(1) + 18(-1) = 12$ |
| 3 | `6, 0` | 2 | `-1, 3` | `2, -5` | $30(-1) + 18(2) = 6$ |

Output: $g = 6$, $x_g = -1$, $y_g = 2$.
Since $6 \mid 12$, scale by $12 / 6 = 2$: $(x_0, y_0) = (-2, 4)$, step $(b/g, a/g) = (3, 5)$:
$$x(t) = -2 + 3t, \qquad y(t) = 4 - 5t$$
Smallest $x \ge 0$: $t = 1 \implies (x, y) = (1, -1)$ ($30(1) + 18(-1) = 12$).

### Finding $7^{-1} \bmod 26$
`extgcd(7, 26)` gives $g = 1, x = -11, y = 3$ ($7(-11) + 26(3) = 1$).
Normalize: `((-11 % 26) + 26) % 26 = 15`. Check: $7 \times 15 = 105 \equiv 1 \pmod{26}$.

---

## 6. Clean C++20 Implementation

Iterative Extended Euclid, general modular inverse, and linear Diophantine solver using `__int128` during scaling so even $a, b, c \le 10^{18}$ never overflow.

```cpp
#include <bits/stdc++.h>
using namespace std;

// Returns g >= 0 such that a * x + b * y = g = gcd(|a|, |b|).
long long extgcd(long long a, long long b, long long& x, long long& y) {
    long long oldR = a, r = b;
    long long oldS = 1, s = 0;
    long long oldT = 0, t = 1;
    while (r != 0) {
        long long q = oldR / r;
        tie(oldR, r) = pair{r, oldR - q * r};
        tie(oldS, s) = pair{s, oldS - q * s};
        tie(oldT, t) = pair{t, oldT - q * t};
    }
    if (oldR < 0) {
        oldR = -oldR;
        oldS = -oldS;
        oldT = -oldT;
    }
    x = oldS;
    y = oldT;
    return oldR;
}

// Returns a^(-1) mod m in [0, m - 1], or -1 if gcd(a, m) != 1.
long long modInverse(long long a, long long m) {
    long long x, y;
    long long g = extgcd(a % m, m, x, y);
    if (g != 1) return -1;
    return (x % m + m) % m;
}

struct DiophantineSolution {
    bool solvable;
    long long x0, y0;
    long long stepX, stepY;  // x(t) = x0 + t * stepX, y(t) = y0 - t * stepY
};

DiophantineSolution solveDiophantine(long long a, long long b, long long c) {
    long long xg, yg;
    long long g = extgcd(a, b, xg, yg);
    if (c % g != 0) return {false, 0, 0, 0, 0};
    __int128 scale = c / g;
    long long sx = b / g;
    long long sy = a / g;
    // Keep x0 reduced modulo |sx| when sx != 0 to prevent 64-bit overflow on huge c
    __int128 xBig = (__int128)xg * scale;
    __int128 yBig = (__int128)yg * scale;
    if (sx != 0) {
        __int128 absSx = sx > 0 ? sx : -sx;
        __int128 shift = xBig / absSx;
        if (sx < 0) shift = -shift;
        xBig -= shift * sx;
        yBig += shift * sy;
    }
    return {true, (long long)xBig, (long long)yBig, sx, sy};
}

int main() {
    int t;
    if (!(cin >> t)) return 0;
    while (t--) {
        long long a, b, c;
        cin >> a >> b >> c;
        if (a == 0 && b == 0) {
            cout << (c == 0 ? "INFINITE\n" : "NONE\n");
            continue;
        }
        auto sol = solveDiophantine(a, b, c);
        if (!sol.solvable) {
            cout << "NONE\n";
        } else {
            cout << sol.x0 << ' ' << sol.y0 << ' ' << sol.stepX << ' ' << sol.stepY << '\n';
        }
    }
}
```

Example input:

```text
2
30 18 12
14 21 10
```

Example output:

```text
-2 4 3 5
NONE
```

---

## 7. Common Pitfalls and Edge Cases

- **Negative remainder from `%` in C++:** `-11 % 26` evaluates to `-11`, NOT `15`! Always write `(x % m + m) % m` when returning a modular inverse.
- **Overflow in `x0 = xg * (c / g)`:** Even when $a, b, c \le 10^{12}$, `xg` can be as large as $b/g \sim 10^{12}$ and `c/g ~ 10^{12}`, so their product reaches $10^{24} > 2^{63}$. Use `__int128` and immediately shift `x0` by a multiple of `b / g`!
- **Overflow in `lcm(a, b)`:** Never write `a * b / gcd(a, b)`! Write `a / gcd(a, b) * b` (and cast to `__int128` if checking whether `lcm` exceeds a threshold).
- **Degenerate $a = b = 0$:** Guard `a == 0 && b == 0` before calling `c % g` to avoid division by zero (`SIGFPE`).
- **Using Fermat's inverse for composite $m$:** `power(a, m - 2, m)` is ONLY valid when $m$ is prime; use `modInverse(a, m)` whenever $m$ can be composite.

---

## 8. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| `std::gcd(a, b)` / Euclidean GCD | $O(\log \min(a, b))$ | $O(1)$ |
| Iterative Extended Euclid (`extgcd`) | $O(\log \min(\lvert a \rvert, \lvert b \rvert))$ | $O(1)$ |
| General Modular Inverse (`modInverse`) | $O(\log m)$ | $O(1)$ |
| Linear Diophantine Solver ($ax + by = c$) | $O(\log \min(\lvert a \rvert, \lvert b \rvert))$ | $O(1)$ |
| Worst-Case Divisions for $a, b \le 10^{18}$ | $\le 87$ (consecutive Fibonacci numbers) | $O(1)$ |
