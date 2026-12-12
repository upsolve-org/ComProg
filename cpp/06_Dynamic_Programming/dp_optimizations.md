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

```cpp
#include <bits/stdc++.h>
using namespace std;

struct Line {
    long long slope, height;
    long long at(long long x) const { return slope * x + height; }
};

// True when b is never below both a and c. Slopes go down from a to c.
bool useless(Line a, Line b, Line c) {
    return (__int128)(c.height - a.height) * (a.slope - b.slope)
        <= (__int128)(b.height - a.height) * (a.slope - c.slope);
}

int main() {
    int n;
    long long fixedCost;
    cin >> n >> fixedCost;
    deque<Line> chain = {{0, 0}};
    long long p = 0, dp = 0;
    for (int i = 0; i < n; i++) {
        long long s;
        cin >> s;
        p += s;
        while (chain.size() >= 2 && chain[1].at(p) <= chain[0].at(p)) chain.pop_front();
        dp = chain[0].at(p) + p * p + fixedCost;

        Line line = {-2 * p, dp + p * p};
        if (chain.back().slope == line.slope) {
            if (chain.back().height <= line.height) continue;
            chain.pop_back();
        }
        while (chain.size() >= 2 && useless(chain[chain.size() - 2], chain.back(), line)) {
            chain.pop_back();
        }
        chain.push_back(line);
    }
    cout << dp << '\n';
}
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
