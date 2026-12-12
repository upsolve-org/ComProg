# Floating point and randomness

Two tools that look unreliable and are safe once you know their limits: numbers with rounding errors, and algorithms that flip coins.

## 1. Avoid Floating Point When You Can

A `double` keeps about 15 significant digits. Most decimals, such as 0.1, are already rounded when you store them, so `0.1 + 0.2 == 0.3` is false.

- Compare fractions by multiplying: $\frac{a}{b} < \frac{c}{d}$ is the same as $ad < cb$ when $b$ and $d$ are positive.
- Work in cents, not in pesos. Work with squared distances, not with distances.
- For an integer square root, compute the root and then fix it by moving up or down one.

## 2. When You Need It

- Compare with a margin: treat $x$ and $y$ as equal when $|x - y| < 10^{-9}$. Choose the margin from the precision the problem asks for.
- Subtracting two nearly equal numbers destroys precision. $\sqrt{x + 1} - \sqrt{x}$ is better written as $\frac{1}{\sqrt{x + 1} + \sqrt{x}}$.
- In a binary search on real numbers, run a fixed 100 steps. Do not loop until `high - low < eps`, because that may never happen.

## 3. Random Checks

Some answers are slow to compute but quick to test. To check whether $A \times B = C$ for $n \times n$ matrices, multiplying takes $O(n^3)$. Instead, pick a random vector $r$ of zeros and ones and compare $A(Br)$ with $Cr$, which takes $O(n^2)$.

If the product is wrong, one round misses it with probability at most $\frac{1}{2}$. After 30 independent rounds, the chance of a wrong "YES" is below one in a billion.

```python
import random
import sys


def multiply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def main():
    data = list(map(int, sys.stdin.read().split()))
    n = data[0]
    rows = [data[1 + i * n:1 + (i + 1) * n] for i in range(3 * n)]
    a, b, c = rows[:n], rows[n:2 * n], rows[2 * n:]
    same = True
    for _ in range(30):
        r = [random.randint(0, 1) for _ in range(n)]
        if multiply(a, multiply(b, r)) != multiply(c, r):
            same = False
            break
    print("YES" if same else "NO")


main()
```

Example input:

```text
2
1 2
3 4
5 6
7 8
19 22
43 50
```

Example output:

```text
YES
```

The order of the brackets matters. $(AB)r$ is slow, $A(Br)$ is fast.

## 4. Random Samples

Suppose more than half of an array has some property. A random element has it with probability over $\frac{1}{2}$, so 30 random picks almost surely include one that does. Check each candidate in $O(n)$ and you have a short solution to a problem that otherwise needs a clever idea.

## 5. Practical Advice

- Use a good generator and seed it with the time on Codeforces, where other people can attack a fixed seed. While debugging, use a fixed seed so you can repeat a failure.
- Count the chance of failure over all tests and all queries, not just over one.
- Shuffling the input is often enough to protect a solution from a worst-case order.
