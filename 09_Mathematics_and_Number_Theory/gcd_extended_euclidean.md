# GCD and the Extended Euclidean Algorithm

The **greatest common divisor** $\gcd(a, b)$ is the largest positive integer dividing both $a$ and $b$ (with $\gcd(a, 0) = |a|$). Beyond reducing fractions and finding $\operatorname{lcm}(a, b) = (a / \gcd(a, b)) \cdot b$, the **Extended Euclidean Algorithm** finds integer coefficients $(x, y)$ satisfying **Bezout's identity** $ax + by = \gcd(a, b)$, unlocking linear Diophantine equations, general modular inverses, and the Chinese Remainder Theorem.

---

## 1. Euclidean Algorithm and Lame's $O(\log \min(a, b))$ Bound

The algorithm rests on a single invariance identity: for any integers $a, b$ with $b \ne 0$,

$$\gcd(a, b) = \gcd(b,\ a \bmod b)$$

Why? Any common divisor $d$ of $a$ and $b$ also divides $a - \lfloor a / b \rfloor b = a \bmod b$, and conversely any common divisor of $b$ and $a \bmod b$ divides $a = \lfloor a / b \rfloor b + (a \bmod b)$. Thus the set of common divisors is unchanged at every step.

### Lame's Theorem (Worst-Case Step Count)
How many division steps can the Euclidean algorithm take? Suppose $a > b > 0$ requires $k$ steps to reach remainder $0$, producing remainders $r_0 = a > r_1 = b > r_2 > \dots > r_k > r_{k+1} = 0$.

Working backward from $r_k \ge 1 = F_2$ and $r_{k-1} \ge 2 = F_3$: at every step $r_i = q_i r_{i+1} + r_{i+2}$ with quotient $q_i \ge 1$, so:

$$r_i \ge r_{i+1} + r_{i+2}$$

By induction, $r_1 = b \ge F_{k+1}$ and $r_0 = a \ge F_{k+2}$, where $F_m$ is the $m$-th Fibonacci number ($F_1 = F_2 = 1$). Since $F_{k+1} \approx \frac{\phi^{k+1}}{\sqrt{5}}$ with $\phi = \frac{1 + \sqrt{5}}{2} \approx 1.618$:

$$k \le \log_\phi(\sqrt{5}\, b) \approx 2.08 \log_2(b) = O(\log \min(a, b))$$

Even for $a, b \le 10^{18}$ (worst case: consecutive Fibonacci numbers $F_{88}, F_{87}$), Euclid terminates in at most **87 iterations**. Another quick proof: in two steps, $a \bmod b < a / 2$ always holds (if $b \le a / 2$, then $a \bmod b < b \le a / 2$; if $b > a / 2$, then $a \bmod b = a - b < a / 2$), giving an immediate $2 \log_2(\min(a, b))$ upper bound.

---

## 2. Bezout's Identity and Extended Euclid

**Bezout's Identity:** For any integers $a, b$, there exist integers $x, y$ such that:

$$ax + by = g = \gcd(a, b)$$

Moreover, every integer linear combination $au + bv$ is a multiple of $g$, so $g$ is the **smallest positive** integer expressible as $ax + by$.

To compute $(g, x, y)$ alongside $\gcd(a, b)$:
- **Base case ($b = 0$):** $a \cdot 1 + 0 \cdot 0 = a$, so return $(a, 1, 0)$ (if $a < 0$, negate to return $(-a, -1, 0)$).
- **Inductive step:** Recursively solve for $(b, a \bmod b)$ to obtain $(g, x_1, y_1)$ satisfying:
  $$b x_1 + (a \bmod b) y_1 = g$$
  Substitute $a \bmod b = a - \lfloor a / b \rfloor b$:
  $$b x_1 + \left(a - \left\lfloor \frac{a}{b} \right\rfloor b\right) y_1 = g \implies a \cdot \underbrace{y_1}_{x} + b \cdot \underbrace{\left(x_1 - \left\lfloor \frac{a}{b} \right\rfloor y_1\right)}_{y} = g$$

Thus $x = y_1$ and $y = x_1 - (a // b) y_1$!

---

## 3. Linear Diophantine Equations $ax + by = c$

Given integers $a, b, c$ (not both $a, b$ zero), find all integer pairs $(x, y)$ satisfying:

$$ax + by = c$$

1. **Existence criterion:** Let $g = \gcd(|a|, |b|)$. A solution exists **if and only if $g \mid c$**.
2. **One particular solution:** Run Extended Euclid on $(|a|, |b|)$ to get $|a| x_g + |b| y_g = g$. Scale by $c // g$ and fix signs for negative $a$ or $b$:
   $$x_0 = x_g \cdot \frac{c}{g} \cdot \operatorname{sgn}(a), \qquad y_0 = y_g \cdot \frac{c}{g} \cdot \operatorname{sgn}(b)$$
3. **Complete infinite solution family:** For every integer $t \in \mathbb{Z}$:
   $$x(t) = x_0 + t \cdot \frac{b}{g}, \qquad y(t) = y_0 - t \cdot \frac{a}{g}$$
   Check: $a\bigl(x_0 + t\frac{b}{g}\bigr) + b\bigl(y_0 - t\frac{a}{g}\bigr) = ax_0 + by_0 + t\frac{ab - ab}{g} = c$.
4. **Counting solutions in a box $[x_{\min}, x_{\max}] \times [y_{\min}, y_{\max}]$:** Each bound on $x(t)$ and $y(t)$ converts into an inequality on $t$; take the intersection $[t_{\text{lo}}, t_{\text{hi}}]$ using exact integer floor/ceil division. If $t_{\text{lo}} \le t_{\text{hi}}$, there are $t_{\text{hi}} - t_{\text{lo}} + 1$ solutions.

---

## 4. General Modular Inverse (Composite Modulus $m$)

A modular inverse $a^{-1} \bmod m$ satisfies $ax \equiv 1 \pmod m$, which is equivalent to the linear Diophantine equation:

$$ax + my = 1$$

- An inverse exists **if and only if $\gcd(a, m) = 1$** (even when $m$ is NOT prime!).
- Running Extended Euclid on $(a, m)$ yields $ax + my = 1$, so $x \bmod m$ is the unique inverse in $[0, m - 1]$.
- Unlike Fermat's Little Theorem ($a^{m-2} \bmod m$), which **fails** for composite $m$, Extended Euclid works for **every** modulus $m \ge 2$ coprime to $a$.
- In Python 3.8+, built-in `pow(a, -1, m)` implements Extended Euclid in C (raising `ValueError` if $\gcd(a, m) \ne 1$).

---

## 5. Worked Dry Run: Solve $30x + 18y = 12$ and Find $7^{-1} \bmod 26$

### Part A: $30x + 18y = 12$
Run Extended Euclid on $(30, 18)$:

| Call $(a, b)$ | $q = a // b$ | $a \bmod b$ | Returned $(g, x_1, y_1)$ | Computed $(x, y) = (y_1, x_1 - q y_1)$ |
|---|---|---|---|---|
| $(30, 18)$ | 1 | 12 | $(6, 1, -1)$ | $(-1,\ 1 - 1(-1)) = (-1, 2)$ |
| $(18, 12)$ | 1 | 6 | $(6, 0, 1)$ | $(1,\ 0 - 1(1)) = (1, -1)$ |
| $(12, 6)$ | 2 | 0 | $(6, 1, 0)$ | $(0,\ 1 - 2(0)) = (0, 1)$ |
| $(6, 0)$ | — | — | base case | $(1, 0)$ |

Verify: $30(-1) + 18(2) = -30 + 36 = 6 = \gcd(30, 18)$.
Now $g = 6 \mid 12$, so scale by $12 / 6 = 2$: particular solution $(x_0, y_0) = (-2, 4)$.
General solution family ($b/g = 3$, $a/g = 5$):
$$x(t) = -2 + 3t, \qquad y(t) = 4 - 5t \qquad (t \in \mathbb{Z})$$
Check $t = 1$: $x = 1, y = -1 \implies 30(1) + 18(-1) = 12$.

### Part B: $7^{-1} \bmod 26$
Extended Euclid on $(7, 26)$:
- $26 = 3 \cdot 7 + 5$, $7 = 1 \cdot 5 + 2$, $5 = 2 \cdot 2 + 1$.
- Back-substitution gives $7(-11) + 26(3) = -77 + 78 = 1$.
- Normalize modulo 26: $(-11) \bmod 26 = 15$. Check: $7 \times 15 = 105 = 4 \times 26 + 1 \equiv 1 \pmod{26}$.

---

## 6. Clean Python Implementation

Iterative Extended Euclid (zero recursion overhead), linear Diophantine solver (including minimum non-negative $x$ and range counting), and general modular inverse.

```python
import sys


def extgcd(a, b):
    """
    Iterative Extended Euclidean Algorithm.
    Returns (g, x, y) with g >= 0 and a*x + b*y = g = gcd(|a|, |b|).
    """
    old_r, r = a, b
    old_s, s = 1, 0
    old_t, t = 0, 1
    while r != 0:
        q = old_r // r
        old_r, r = r, old_r - q * r
        old_s, s = s, old_s - q * s
        old_t, t = t, old_t - q * t
    if old_r < 0:
        old_r, old_s, old_t = -old_r, -old_s, -old_t
    return old_r, old_s, old_t


def mod_inverse(a, m):
    """Return a^(-1) mod m in [0, m - 1], or None if gcd(a, m) != 1."""
    g, x, _ = extgcd(a % m, m)
    if g != 1:
        return None
    return x % m


def solve_diophantine(a, b, c):
    """
    Solve a*x + b*y = c over integers (assuming (a, b) != (0, 0)).
    Returns None if no solution exists, otherwise (x0, y0, step_x, step_y)
    such that all solutions are (x0 + t*step_x, y0 - t*step_y) for t in Z.
    """
    g, x, y = extgcd(a, b)
    if c % g != 0:
        return None
    scale = c // g
    return x * scale, y * scale, b // g, a // g


def min_nonneg_x_solution(a, b, c):
    """
    Assuming a > 0, b > 0, return (x, y) solving a*x + b*y = c
    with the smallest integer x >= 0 (or None if unsolvable).
    """
    sol = solve_diophantine(a, b, c)
    if sol is None:
        return None
    x0, y0, step_x, step_y = sol
    # Shift x0 into [0, step_x - 1]
    t = -(x0 // step_x)
    x = x0 + t * step_x
    y = y0 - t * step_y
    return x, y


def main():
    data = iter(map(int, sys.stdin.buffer.read().split()))
    t = next(data, None)
    if t is None:
        return
    out = []
    for _ in range(t):
        a, b, c = next(data), next(data), next(data)
        if a == 0 and b == 0:
            out.append("INFINITE" if c == 0 else "NONE")
            continue
        sol = solve_diophantine(a, b, c)
        if sol is None:
            out.append("NONE")
        else:
            x0, y0, sx, sy = sol
            out.append(f"{x0} {y0} {sx} {sy}")
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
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

- **Degenerate case $a = b = 0$:** Always handle $a = 0, b = 0$ separately ($c = 0$ has infinitely many solutions; $c \ne 0$ has none) before dividing by $g = 0$.
- **Negative $a$ or $b$ in Python `//`:** In Python, `//` floors toward $-\infty$, while `old_r // r` still keeps `abs(r)` strictly decreasing because `old_r - q * r` has the sign of `r` and magnitude `< abs(r)`. Normalizing `if old_r < 0:` at the end guarantees $g \ge 0$.
- **Using Fermat's Little Theorem on composite moduli:** `pow(a, m - 2, m)` is WRONG when $m$ is composite (e.g., $m = 10^9$ or $m = 26$). Always use `mod_inverse(a, m)` or Python's `pow(a, -1, m)`.
- **Overflow in `lcm(a, b)`:** Even though Python has arbitrary-precision integers, prefer `(a // math.gcd(a, b)) * b` as good algorithmic habit (and in Python 3.9+, `math.lcm(a, b)` is built-in).
- **Forgetting to check `c % g == 0`:** Scaling `x * (c // g)` without checking divisibility silently returns a bogus solution for $ax + by = g \lfloor c/g \rfloor$.

---

## 8. Complexity Summary

| Operation | Time Complexity | Space Complexity |
|---|---|---|
| Euclidean GCD (`math.gcd(a, b)`) | $O(\log \min(a, b))$ | $O(1)$ |
| Iterative Extended Euclid (`extgcd`) | $O(\log \min(a, b))$ | $O(1)$ |
| General Modular Inverse (`mod_inverse`) | $O(\log m)$ | $O(1)$ |
| Linear Diophantine Solver ($ax + by = c$) | $O(\log \min(\lvert a \rvert, \lvert b \rvert))$ | $O(1)$ |
| Worst-Case Steps for $a, b \le 10^{18}$ | $\le 87$ divisions (Fibonacci inputs) | $O(1)$ |
