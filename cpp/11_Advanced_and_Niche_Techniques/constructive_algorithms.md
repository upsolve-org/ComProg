# Constructive Algorithms

A constructive problem asks you to output **any** valid object—an array, permutation, string, matrix, or graph—satisfying structural constraints, or report `-1` when none exists. Because no single canned algorithm covers every constructive problem, strong competitors rely on a systematic **5-step playbook** reinforced by local brute-force checkers.

## 1. The 5-Step Constructive Playbook

### Step 1: Prove Necessary Invariants First (Parity, Sum, and Bounds)

Before designing a construction, characterize when the answer is **impossible**. Almost every `-1` condition stems from one of four elementary invariants:

- **Sum / parity invariant:** Splitting $\{1, 2, \dots, n\}$ into two equal-sum sets requires $\frac{n(n + 1)}{2}$ to be even, which forces $n \equiv 0$ or $3 \pmod 4$.
- **Bitwise / XOR invariant:** Operations that flip pairs or rearrange elements preserve column parities or total XOR.
- **Degree / handshake invariant:** Any simple graph satisfies $\sum_{v} \deg(v) = 2m$ (even) and $\max_v \deg(v) \le n - 1$.
- **Extremal / pigeonhole bound:** A permutation of $1 \dots n$ has at most $n - 1$ distinct adjacent differences $\{1, \dots, n - 1\}$.

In contest design, the cleanest necessary conditions are frequently **sufficient** as well.

### Step 2: Extreme and Zigzag Interleaving

When a problem constrains adjacent differences, alternating signs, or pair sums, interleave values from the **minimum** and **maximum** ends of a sorted range:

$$1, \; n, \; 2, \; n - 1, \; 3, \; n - 2, \; \dots$$

- **Exact $k$ distinct adjacent differences in a permutation of $1 \dots n$:** Place the monotone prefix $1, 2, \dots, n - k - 1$ first (producing only difference $1$), then zigzag over $[n - k, n]$:
  $$n - k, \; n, \; n - k + 1, \; n - 1, \; \dots$$
  The transition $(n - k - 1) \to (n - k)$ adds difference $1$, and the zigzag generates every single difference $k, k - 1, \dots, 1$ exactly once! The complete set of adjacent differences is $\{1, 2, \dots, k\}$ for every valid $1 \le k < n$!

### Step 3: Binary and Greedy Decomposition

When operations involve powers of two, subset sums, or Hamming distances:
- **Greedy binary weights:** Any integer $S \in [0, 2^k - 1]$ is uniquely formed by greedy subtraction of powers of $2$.
- **Gray Code (1-bit cyclic transitions):** Ordering $[0, 2^b - 1]$ so every consecutive pair (and wrap-around) differs in **exact** 1 bit takes one expression:

$$g(i) = i \oplus (i \gg 1)$$

*Proof:* Incrementing $i \to i + 1$ flips some bit $p$ from $0 \to 1$ and all lower bits $0 \dots p - 1$ from $1 \to 0$. In $i \oplus (i \gg 1)$, every lower bit $j < p$ flips in **both** $i$ and $i \gg 1$, cancelling out! Only bit $p$ flips once, so $g(i) \oplus g(i + 1) = 2^p$.

### Step 4: Induction from Small Cases ($N = 1, 2, 3, 4$)

Solve $N = 1, 2, 3, 4$ manually, then discover a constant-size reduction step $N \to N - 2$ or $N \to N - 4$:

- **Equal-sum partition of $\{1, \dots, n\}$ for $n \equiv 0, 3 \pmod 4$:**
  - Every block of 4 consecutive integers $\{x, x + 1, x + 2, x + 3\}$ splits evenly via $(x) + (x + 3) = (x + 1) + (x + 2)$.
  - Peel blocks of 4 down to the base case: empty ($n \equiv 0$) or $\{1, 2\}$ vs $\{3\}$ ($n \equiv 3$).

### Step 5: Write a Brute-Force Checker to Discover Patterns

If a construction is not immediately obvious:
1. Write a 20-line backtracking / `next_permutation` solver for $N \le 8$.
2. Print valid solutions for $N = 1, 2, 3, 4, 5, 6, 7$ and inspect which parameters have no solution.
3. Once you write your $O(N)$ constructor, verify it across **all** small $(N, K)$ with an automated `assert` checker before submitting.

## 2. Worked Dry Run

### Dry Run A: Permutation with $N = 6, K = 3$ Distinct Adjacent Differences

Prefix $1 \dots (6 - 3 - 1) = [1, 2]$, followed by zigzag over $[3, 6]$ (`lo = 3, hi = 6`):

| Step | Source | Value Appended | Current Permutation | Adjacent Difference | Distinct Set |
| :--- | :--- | :--- | :--- | :--- | :--- |
| $1$ | Prefix | `1` | `[1]` | — | `{}` |
| $2$ | Prefix | `2` | `[1, 2]` | $|2 - 1| = 1$ | `{1}` |
| $3$ | Zigzag `lo = 3` | `3` | `[1, 2, 3]` | $|3 - 2| = 1$ | `{1}` |
| $4$ | Zigzag `hi = 6` | `6` | `[1, 2, 3, 6]` | $|6 - 3| = 3$ | `{1, 3}` |
| $5$ | Zigzag `lo = 4` | `4` | `[1, 2, 3, 6, 4]` | $|4 - 6| = 2$ | `{1, 2, 3}` |
| $6$ | Zigzag `hi = 5` | `5` | `[1, 2, 3, 6, 4, 5]` | $|5 - 4| = 1$ | `{1, 2, 3}` |

Every single boundary works cleanly, even for $K = 1$ (`[1, 2, 3, 4, 5, 6]`) and $K = 5$ (`[1, 6, 2, 5, 3, 4]`)!

### Dry Run B: 3-Bit Gray Code $g(i) = i \oplus (i \gg 1)$

| $i$ | Binary $i$ | $i \gg 1$ | $g(i)$ (Binary) | $g(i)$ (Dec) | $g(i) \oplus g(i - 1)$ |
| :--- | :--- | :--- | :--- | :--- | :--- |
| $0$ | `000` | `000` | `000` | $0$ | — |
| $1$ | `001` | `000` | `001` | $1$ | `001` (bit 0) |
| $2$ | `010` | `001` | `011` | $3$ | `010` (bit 1) |
| $3$ | `011` | `001` | `010` | $2$ | `001` (bit 0) |
| $4$ | `100` | `010` | `110` | $6$ | `100` (bit 2) |
| $5$ | `101` | `010` | `111` | $7$ | `001` (bit 0) |
| $6$ | `110` | `011` | `101` | $5$ | `010` (bit 1) |
| $7$ | `111` | `011` | `100` | $4$ | `001` (bit 0) |

Cyclic wrap-around: $g(7) \oplus g(0) = 4 \oplus 0 = 4 = 2^2$ (1 bit!).

## 3. Implementation (C++20)

```cpp
#include <bits/stdc++.h>
using namespace std;

// Permutation of 1..n with exact k distinct adjacent differences (1 <= k < n)
vector<int> perm_k_distinct_diffs(int n, int k) {
    vector<int> res;
    res.reserve(n);
    for (int x = 1; x < n - k; x++) res.push_back(x);
    int lo = n - k, hi = n;
    bool take_lo = true;
    while (lo <= hi) {
        if (take_lo) res.push_back(lo++);
        else res.push_back(hi--);
        take_lo = !take_lo;
    }
    return res;
}

// Partition 1..n into two equal-sum sets, or return false if impossible
bool equal_sum_partition(int n, vector<int>& a, vector<int>& b) {
    a.clear();
    b.clear();
    if (n % 4 != 0 && n % 4 != 3) return false;
    int start = 1;
    if (n % 4 == 3) {
        a.push_back(1);
        a.push_back(2);
        b.push_back(3);
        start = 4;
    }
    for (int x = start; x <= n; x += 4) {
        a.push_back(x);
        a.push_back(x + 3);
        b.push_back(x + 1);
        b.push_back(x + 2);
    }
    return true;
}

// Generate 2^bits Gray code sequence
vector<int> gray_code(int bits) {
    int total = 1 << bits;
    vector<int> res(total);
    for (int i = 0; i < total; i++) res[i] = i ^ (i >> 1);
    return res;
}

// Local validator checking all small cases
void verify_constructions() {
    for (int n = 2; n <= 25; n++) {
        for (int k = 1; k < n; k++) {
            vector<int> p = perm_k_distinct_diffs(n, k);
            assert((int)p.size() == n);
            vector<int> sorted_p = p;
            ranges::sort(sorted_p);
            for (int i = 0; i < n; i++) assert(sorted_p[i] == i + 1);
            set<int> diffs;
            for (int i = 0; i + 1 < n; i++) diffs.insert(abs(p[i + 1] - p[i]));
            assert((int)diffs.size() == k);
        }
    }
    for (int n = 1; n <= 30; n++) {
        vector<int> a, b;
        bool ok = equal_sum_partition(n, a, b);
        if (n % 4 == 0 || n % 4 == 3) {
            assert(ok);
            long long sa = accumulate(a.begin(), a.end(), 0LL);
            long long sb = accumulate(b.begin(), b.end(), 0LL);
            assert(sa == sb);
            assert((int)(a.size() + b.size()) == n);
        } else {
            assert(!ok);
        }
    }
}

int main() {
    int n, k;
    if (!(cin >> n >> k)) {
        verify_constructions();
        cout << "All local constructive checks passed.\n";
        return 0;
    }
    vector<int> p = perm_k_distinct_diffs(n, k);
    for (int i = 0; i < n; i++) {
        cout << p[i] << (i + 1 == n ? '\n' : ' ');
    }
}
```

Example input:

```text
6 3
```

Example output:

```text
1 2 3 6 4 5
```

## 4. Common Pitfalls

- **Missing small-$N$ exceptions ($N = 1, 2, 3$):** General patterns frequently break on tiny inputs where degrees, distinct differences, or parity blocks don't fit. Test every small $N$ with an `assert` checker.
- **Assuming necessary equals sufficient without checking:** Always run a tiny `next_permutation` or DFS brute-forcer up to $N = 8$ to confirm there isn't a hidden secondary impossibility condition.
- **Signed 32-bit overflow in sums or shifts:** When summing $1 \dots n$ (up to $n(n + 1)/2 \approx 5 \times 10^{11}$) or checking bit masks with $b \ge 31$, use `long long` (`1LL << b`, `0LL`).
- **Over-engineering the answer:** Any valid object passes! Impose extra structure (monotone prefixes, blocks of 4, all-equal rows) to make correctness trivial to prove.

## 5. Complexity Summary

| Technique | Typical Time | Typical Space | Core Proof Tool |
| :--- | :--- | :--- | :--- |
| Parity / sum / modular block induction | $O(N)$ | $O(N)$ | Small base cases + invariant-preserving block step |
| Zigzag / extreme interleaving | $O(N)$ or $O(N \log N)$ | $O(N)$ | Strictly shrinking difference sequence |
| Binary / Gray code decomposition | $O(2^B)$ or $O(N \log V)$ | $O(2^B)$ or $O(N)$ | Carry-bit XOR cancellation |
| Local brute-force pattern checker | $O(N!)$ for $N \le 9$ | $O(N)$ | Exhaustive verification on small cases |
