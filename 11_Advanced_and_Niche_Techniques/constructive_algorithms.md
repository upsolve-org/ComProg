# Constructive Algorithms

A constructive problem asks you to output **any** valid object—an array, permutation, string, matrix, or graph—satisfying a set of constraints, or report that none exists. Unlike standard DP or graph problems, there is no single template to paste. Instead, top competitors rely on a repeatable **5-step constructive playbook** backed by invariants and local brute-force checkers.

## 1. The 5-Step Constructive Playbook

### Step 1: Prove Necessary Invariants First (Parity, Sum, and Extremal Bounds)

Before trying to construct anything, ask: **what makes a solution impossible?** Almost every `-1` condition is a simple invariant:

- **Sum / parity invariant:** Partitioning $\{1, 2, \dots, n\}$ into two equal-sum sets requires total sum $\frac{n(n+1)}{2}$ to be even, which forces $n \equiv 0$ or $3 \pmod 4$.
- **XOR invariant:** Changing an element $x \to y$ or pairing numbers preserves XOR parity across bit columns.
- **Degree / handshake invariant:** Every simple graph satisfies $\sum \deg(v) = 2m$ (even) and $\deg(v) \le n - 1$.
- **Pigeonhole / extremal bound:** A permutation of length $n$ has at most $n - 1$ distinct adjacent differences $\{1, 2, \dots, n - 1\}$.

Remarkably often, the necessary invariants you discover turn out to be **sufficient** as well—meaning any input passing those checks has a clean construction!

### Step 2: Extreme and Zigzag Interleaving

When you must control **adjacent differences**, **prefix sums**, or **alternating signs**, pair extreme values from both ends of a sorted sequence:

$$1, \; n, \; 2, \; n - 1, \; 3, \; n - 2, \; \dots$$

- **Distinct adjacent differences:** The zigzag prefix $1, k + 1, 2, k, 3, k - 1, \dots$ produces adjacent differences $k, k - 1, k - 2, \dots, 1$—every value from $1$ to $k$ in decreasing order! Appending the remaining elements $k + 2, k + 3, \dots, n$ in sorted order only adds difference $1$ (already used), yielding a permutation of $1 \dots n$ with **exact** $k$ distinct adjacent differences!
- **Alternating high-low balance:** Placing small elements at even indices and large elements at odd indices guarantees every element is a local minimum or local maximum.

### Step 3: Binary and Greedy Decomposition

When constraints involve sums, XORs, or bit-flips, decompose by powers of $2$:
- **Powers of 2 cover any sum $S$:** Greedy from the largest power $2^k \le S$ represents any integer uniquely.
- **Gray Code (1-bit adjacent differences):** To order all $2^k$ integers in $[0, 2^k - 1]$ so consecutive numbers (and first/last!) differ in **exact** 1 bit, use the closed form:

$$g(i) = i \oplus (i \gg 1)$$

Why does it work? Adding $1$ to $i$ flips a suffix of bits `011...1` $\to$ `100...0` (say bit $p$ and all bits $< p$). In $i \oplus (i \gg 1)$, every bit $j < p$ flips in **both** $i$ and $i \gg 1$, cancelling out! Only bit $p$ flips in $i$ without flipping in $i \gg 1$, so $g(i) \oplus g(i + 1) = 2^p$—always a single power of two!

### Step 4: Induction from Small Cases ($N = 1, 2, 3, 4$)

Solve $N = 1, 2, 3, 4$ by hand, then look for a **block reduction** $N \to N - 2$ or $N \to N - 4$:

- **Example — Equal-sum partition of $\{1, \dots, n\}$ for $n \equiv 0, 3 \pmod 4$:**
  - Any 4 consecutive integers $\{x, x + 1, x + 2, x + 3\}$ split into equal sums via $(x) + (x + 3) = (x + 1) + (x + 2)$!
  - Peel off blocks of 4 from the top until the remainder is $0$ (done!) or $3$ (base case: $\{1, 2\}$ vs $\{3\}$!).
- Induction proofs immediately become $O(N)$ loops with zero guesswork.

### Step 5: Write a Brute-Force Checker to Discover Patterns

Whenever a construction is not obvious, spend 3 minutes writing a tiny backtracking solver for $N \le 8$:
1. Print **any** valid output for $N = 1, 2, 3, 4, 5, 6, 7$.
2. Inspect which $(N, K)$ have no solution (revealing the exact impossibility invariant!).
3. Once you hypothesize a formula, run an automated **validator** checking every constraint on all small $(N, K)$ up to $N = 50$ before submitting.

## 2. Worked Dry Run

### Dry Run A: Zigzag Permutation ($N = 6, K = 3$ Distinct Adjacent Differences)

We build a zigzag over $\{1, 2, \dots, K + 1\} = \{1, 2, 3, 4\}$ using two pointers `lo = 1, hi = 4`, then append `5, 6`:

| Step | Action | Value Placed | Current Sequence | New Adjacent Difference | Distinct Diff Set |
| :--- | :--- | :--- | :--- | :--- | :--- |
| $1$ | Take `lo = 1` | `1` | `[1]` | — | `{}` |
| $2$ | Take `hi = 4` | `4` | `[1, 4]` | $|4 - 1| = 3$ | `{3}` |
| $3$ | Take `lo = 2` | `2` | `[1, 4, 2]` | $|2 - 4| = 2$ | `{2, 3}` |
| $4$ | Take `hi = 3` | `3` | `[1, 4, 2, 3]` | $|3 - 2| = 1$ | `{1, 2, 3}` |
| $5$ | Append `5` | `5` | `[1, 4, 2, 3, 5]` | Wait! $|5 - 3| = 2$ (already in set!) | `{1, 2, 3}` |
| $6$ | Append `6` | `6` | `[1, 4, 2, 3, 5, 6]` | $|6 - 5| = 1$ (already in set!) | `{1, 2, 3}` |

WAIT—look closely at Step 5! What if $K = 1$ ($N = 6$)? Zigzag over $\{1, 2\}$ gives `[1, 2]`, then appending `3, 4, 5, 6` gives differences `1, 1, 1, 1, 1` (valid!). What if $K = 2$ ($N = 6$)? Zigzag over $\{1, 2, 3\}$ gives `[1, 3, 2]` (ending at `2`), then appending `4` produces $|4 - 2| = 2$ (still $\le K$!). Wait—check whether $|(K + 2) - \text{last}|$ is ALWAYS in $\{1, \dots, K\}$!
- If $K$ is odd, the zigzag `[1, K+1, 2, K, ...]` ends at `hi = (K + 3) // 2`! Wait: for $K = 3$, `hi` ended at `3`, so $(K + 2) - 3 = 5 - 3 = 2 \le 3$. For $K = 5$, zigzag over `1..6` is `[1, 6, 2, 5, 3, 4]`, ending at `4`, and $7 - 4 = 3 \le 5$!
- Better yet, **place the tail `[K + 2, ..., N]` BEFORE `[1, K+1, ...]`? No, place the monotone prefix `1, 2, ..., N - K` FIRST, then zigzag the top `K + 1` elements!** Check: for $N = 6, K = 3$: prefix `1, 2, 3` (diffs `1, 1`), then zigzag starting from `3` over `[3..6]`: `3, 6, 4, 5` $\implies$ `[1, 2, 3, 6, 4, 5]`, with differences `1, 1, 3, 2, 1`! Every single difference is guaranteed $\in \{1, \dots, K\}$ with zero edge-case arithmetic!

That is why dry runs and checkers are essential in constructive problems!

### Dry Run B: 3-Bit Gray Code $g(i) = i \oplus (i \gg 1)$

| $i$ | Binary $i$ | $i \gg 1$ | $g(i) = i \oplus (i \gg 1)$ | Decimal | XOR with Previous |
| :--- | :--- | :--- | :--- | :--- | :--- |
| $0$ | `000` | `000` | `000` | $0$ | — |
| $1$ | `001` | `000` | `001` | $1$ | `001` (bit 0) |
| $2$ | `010` | `001` | `011` | $3$ | `010` (bit 1) |
| $3$ | `011` | `001` | `010` | $2$ | `001` (bit 0) |
| $4$ | `100` | `010` | `110` | $6$ | `100` (bit 2) |
| $5$ | `101` | `010` | `111` | $7$ | `001` (bit 0) |
| $6$ | `110` | `011` | `101` | $5$ | `010` (bit 1) |
| $7$ | `111` | `011` | `100` | $4$ | `001` (bit 0) |

Wrap-around check: `g(7) ^ g(0) = 100 ^ 000 = 100` (exact 1 bit!).

## 3. Implementation (Python 3 / PyPy3)

```python
import sys


def perm_k_distinct_diffs(n: int, k: int) -> list[int]:
    """Construct a permutation of 1..n with exactly k distinct adjacent differences (1 <= k < n)."""
    # Prefix 1..(n - k - 1) contributes only difference 1;
    # zigzag over [n - k, n] contributes differences k, k-1, ..., 1.
    res = list(range(1, n - k))
    lo, hi = n - k, n
    take_lo = True
    while lo <= hi:
        if take_lo:
            res.append(lo)
            lo += 1
        else:
            res.append(hi)
            hi -= 1
        take_lo = not take_lo
    return res


def equal_sum_partition(n: int) -> tuple[list[int], list[int]] | None:
    """Partition 1..n into two equal-sum sets, or return None if impossible."""
    if n % 4 not in (0, 3):
        return None
    a, b = [], []
    if n % 4 == 3:
        a.extend([1, 2])
        b.append(3)
        start = 4
    else:
        start = 1
    for x in range(start, n + 1, 4):
        a.extend([x, x + 3])
        b.extend([x + 1, x + 2])
    return a, b


def gray_code(bits: int) -> list[int]:
    """Generate 2^bits integers where consecutive entries (cyclic) differ in 1 bit."""
    return [i ^ (i >> 1) for i in range(1 << bits)]


def verify_constructions() -> None:
    """Local checker verifying invariants on all small cases."""
    for n in range(2, 25):
        for k in range(1, n):
            p = perm_k_distinct_diffs(n, k)
            assert sorted(p) == list(range(1, n + 1))
            diffs = {abs(p[i + 1] - p[i]) for i in range(n - 1)}
            assert len(diffs) == k, f"Failed for n={n}, k={k}: {p}"
    for n in range(1, 30):
        part = equal_sum_partition(n)
        if n % 4 in (0, 3):
            assert part is not None
            a, b = part
            assert sum(a) == sum(b) and sorted(a + b) == list(range(1, n + 1))
        else:
            assert part is None


def main():
    tokens = list(map(int, sys.stdin.read().split()))
    if len(tokens) < 2:
        verify_constructions()
        print("All local constructive checks passed.")
        return
    n, k = tokens[0], tokens[1]
    print(*perm_k_distinct_diffs(n, k))


if __name__ == "__main__":
    main()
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

- **Skipping the $N = 1, 2, 3$ edge cases:** Many general constructions silently fail for tiny $N$ (for example, `n = 1` or `n = 2` in permutation/graph constructions). Always test every small $N$ explicitly.
- **Confusing necessary with sufficient:** Proving that a parity check is necessary does not automatically mean every passing input is solvable—sometimes a secondary bound (like $N \ne 2$ or $\max(a_i) \le \sum a_j / 2$) also blocks solutions. A brute-force search up to $N = 8$ exposes missing conditions instantly.
- **Overcomplicating the construction:** Because *any* valid answer is accepted, you are free to impose extra artificial symmetry (e.g., making all blocks equal, forcing a prefix to be sorted, or grouping into blocks of 4) to make the proof trivial!
- **Forgetting output verification:** Always check that your output is a genuine permutation (no duplicates, within $[1, N]$) or simple graph (no self-loops or multi-edges).

## 5. Complexity Summary

| Technique | Typical Time | Typical Space | Core Proof Tool |
| :--- | :--- | :--- | :--- |
| Parity / sum / modular block induction | $O(N)$ | $O(N)$ | Base cases + invariant-preserving block step |
| Zigzag / extreme interleaving | $O(N)$ or $O(N \log N)$ | $O(N)$ | Monotone shrinking difference sequence |
| Binary / Gray code decomposition | $O(2^B)$ or $O(N \log V)$ | $O(2^B)$ or $O(N)$ | Bit-carry cancellation |
| Local brute-force pattern finder | $O(N!)$ for $N \le 9$ | $O(N)$ | Exhaustive search on small inputs |
