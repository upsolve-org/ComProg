# Faster DP transitions

You found a correct recurrence, but it takes $O(n^2)$ and $n$ is $2 \times 10^5$. The states may be fine. Often only the search for the best transition is slow, and the shape of the cost lets you skip most of it.

## 1. Lines: The Convex Hull Trick

Suppose the recurrence looks like this:

$$dp[i] = \min_{j < i} \left( dp[j] + b_j \cdot a_i \right)$$

For a fixed $j$, this is a line in $a_i$ with slope $b_j$ and height $dp[j]$. You need the lowest line at the point $a_i$. Lines that are never the lowest can be thrown away, and the rest form a convex chain.

If the slopes only go down and the points only go up, keep the chain in a queue:

- Before asking, drop lines from the front while the next one is at least as good. They will never win again.
- Before adding a line, drop lines from the back while the new line makes them useless.

The program cuts a row of $n$ items with sizes $s_i$ into groups. A group costs the square of its total size plus a fixed cost $C$. It prints the smallest total cost.

```python
import sys
from collections import deque


def useless(a, b, c):
    """True when b is never below both a and c. Slopes go down from a to c."""
    return (c[1] - a[1]) * (a[0] - b[0]) <= (b[1] - a[1]) * (a[0] - c[0])


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, fixed_cost = data[0], data[1]
    chain = deque([(0, 0)])              # lines as (slope, height)
    p = dp = 0
    for s in data[2:2 + n]:
        p += s
        while len(chain) >= 2 and chain[1][0] * p + chain[1][1] <= chain[0][0] * p + chain[0][1]:
            chain.popleft()
        dp = chain[0][0] * p + chain[0][1] + p * p + fixed_cost

        line = (-2 * p, dp + p * p)
        if chain[-1][0] == line[0]:
            if chain[-1][1] <= line[1]:
                continue
            chain.pop()
        while len(chain) >= 2 and useless(chain[-2], chain[-1], line):
            chain.pop()
        chain.append(line)
    print(dp)


main()
```

Example input:

```text
4 5
1 2 3 4
```

Example output:

```text
49
```

With prefix sums $p$, the cost of the group $j+1 \dots i$ is $(p_i - p_j)^2 + C$. Expanding the square gives a line with slope $-2 p_j$ and height $dp[j] + p_j^2$, evaluated at $p_i$.

## 2. When the Order Is Not So Kind

- The points are not sorted: binary search on the chain.
- The slopes are not sorted either: use a Li Chao tree, which is a segment tree that keeps one line per node.

## 3. Divide and Conquer

For $dp[g][i] = \min_j \left( dp[g-1][j] + \text{cost}(j, i) \right)$ with $g$ groups, let $\text{best}(i)$ be the $j$ that wins. In many problems $\text{best}(i) \le \text{best}(i+1)$. Then solve the middle $i$ first with a full search. Everything to its left only needs smaller $j$, everything to its right only larger ones.

Each layer takes $O(n \log n)$ instead of $O(n^2)$.

## 4. Knuth's Optimization

In interval DP, the best split point of $[l, r]$ often lies between those of $[l, r-1]$ and $[l+1, r]$. Searching only there lowers $O(n^3)$ to $O(n^2)$.

## 5. How to Tell

Sections 3 and 4 need a cost where crossing intervals are never worse than nested ones. Proving it takes time during a contest. Instead, run the slow DP on random inputs, print the winning positions, and look at whether they ever go backwards.

## 6. Practical Advice

- Write the slow version first. You need it to test the fast one.
- Comparing where two lines meet multiplies large numbers. Check the limits, and use `__int128` in C++ if the products pass $9 \times 10^{18}$.
- With sizes that may be zero, two lines can have the same slope. Keep the lower one.
