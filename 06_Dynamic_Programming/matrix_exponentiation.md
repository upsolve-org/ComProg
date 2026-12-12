# Matrix exponentiation

A DP with few states and $10^{18}$ steps cannot be simulated. When every step applies the same linear rule, you can jump ahead by doubling.

## 1. One Step Is a Matrix

Take $f(n) = f(n-1) + f(n-2)$. Keep the last two values in a vector. One step multiplies it by a fixed matrix:

$$\begin{pmatrix} f(n+1) \\ f(n) \end{pmatrix} = \begin{pmatrix} 1 & 1 \\ 1 & 0 \end{pmatrix} \begin{pmatrix} f(n) \\ f(n-1) \end{pmatrix}$$

So $n$ steps multiply it by the matrix to the power $n$. Fast exponentiation finds that power with about $2 \log_2 n$ multiplications: square the matrix again and again, and multiply in the powers that match the bits of $n$.

## 2. Any Linear Recurrence

The program solves $f(n) = c_1 f(n-1) + c_2 f(n-2) + \dots + c_k f(n-k)$ modulo $10^9 + 7$. It reads $k$ and $n$, then $c_1 \dots c_k$, then $f(0) \dots f(k-1)$.

```python
import sys

MOD = 1_000_000_007


def multiply(a, b):
    columns = list(zip(*b))
    return [[sum(x * y for x, y in zip(row, col)) % MOD for col in columns] for row in a]


def main():
    data = list(map(int, sys.stdin.read().split()))
    k, n = data[0], data[1]
    c, f = data[2:2 + k], data[2 + k:2 + 2 * k]
    if n < k:
        print(f[n] % MOD)
        return

    step = [c] + [[int(j == i) for j in range(k)] for i in range(k - 1)]
    power = [[int(i == j) for j in range(k)] for i in range(k)]
    e = n - k + 1
    while e:
        if e & 1:
            power = multiply(power, step)
        step = multiply(step, step)
        e >>= 1

    # The vector starts as f(k-1), ..., f(0).
    print(sum(x * y for x, y in zip(power[0], reversed(f))) % MOD)


main()
```

Example input:

```text
2 10
1 1
0 1
```

Example output:

```text
55
```

The first row holds the coefficients. The ones below the diagonal shift the older values down by one place.

## 3. Walks in a Graph

Let $A$ be the adjacency matrix of a graph. The entry $(i, j)$ of $A^n$ is the number of walks with exactly $n$ edges from $i$ to $j$. If a DP moves between a few states with fixed rules, draw the states as a graph and use this.

## 4. Extra Terms

- For a constant such as $f(n) = f(n-1) + 5$, add one more entry to the vector that is always 1.
- For the sum of the first $n$ values, add an entry that collects $f$ at each step.
- When the rules repeat with a period, multiply one full period into a single matrix first.

## 5. Minimum Instead of Sum

Replace addition with minimum and multiplication with addition. The product still combines paths, and the power now gives the cheapest walk with exactly $n$ edges.

## 6. Complexity

One product takes $O(k^3)$, so the total is $O(k^3 \log n)$. That suits $k$ up to about 100 in C++ and about 15 in Python. If many queries share a matrix, store its powers $A^1, A^2, A^4, \dots$ and multiply them into a vector, which costs only $O(k^2 \log n)$ per query.
