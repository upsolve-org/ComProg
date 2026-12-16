# Sprague-Grundy Theorem

Bouton's Theorem solves Nim, where every move reduces a single pile. What if players play **multiple different impartial games simultaneously**—or a single move splits one heap into two heaps, or moves chess pieces across a DAG? The **Sprague-Grundy Theorem** proves that **every** finite impartial game under Normal Play is mathematically equivalent to a single Nim pile of size $G(s)$, reducing all composite impartial games to XOR.

## 1. The $\operatorname{mex}$ Operator and Grundy Numbers

For any finite set $S \subseteq \mathbb{Z}_{\ge 0}$ of non-negative integers, the **Minimum Excluded Value** ($\operatorname{mex}$) is the smallest non-negative integer **not** in $S$:

$$\operatorname{mex}(S) = \min\bigl(\mathbb{Z}_{\ge 0} \setminus S\bigr)$$

Examples: $\operatorname{mex}(\emptyset) = 0$, $\operatorname{mex}(\{0, 1, 3\}) = 2$, $\operatorname{mex}(\{1, 2, 5\}) = 0$.

For any state $u$ in a finite acyclic impartial game, define its **Grundy value** (or **Nimber**) recursively:

$$G(u) = \operatorname{mex}\bigl\{\, G(v) \mid u \to v \text{ is a legal move} \,\bigr\}$$

Notice two immediate properties:
1. Every terminal state (no outgoing moves) has $G(u) = \operatorname{mex}(\emptyset) = 0$.
2. For a single game, $u$ is a **P-position** iff $G(u) = 0$, and an **N-position** iff $G(u) > 0$. (Proof: $G(u) = 0 \iff 0 \notin \{G(v)\}$, meaning no move leads to a $0$-state; $G(u) > 0 \iff 0 \in \{G(v)\}$, meaning some move leads to a $0$-state!)
3. For a standard Nim pile of size $k$, $G(k) = \operatorname{mex}\{G(0), \dots, G(k-1)\} = k$ by induction.

## 2. The Sprague-Grundy Theorem (Full Proof)

Given two independent impartial games $A$ and $B$, their **disjunctive sum** $A + B$ is the composite game where on each turn a player chooses **either** $A$ or $B$ and makes one legal move in that component; a player loses when **both** components have no legal moves.

**Theorem (Sprague 1935, Grundy 1939):** For any two finite acyclic impartial games $A$ and $B$:

$$G(A + B) = G(A) \oplus G(B)$$

Consequently, any impartial game state $u$ behaves identically to a single Nim pile of size $G(u)$ inside any sum of games, and the first player wins $A_1 + A_2 + \dots + A_k$ if and only if $G(A_1) \oplus G(A_2) \oplus \dots \oplus G(A_k) \ne 0$.

### Proof by Induction on Game Depth

Assume by induction that $G(A' + B) = G(A') \oplus G(B)$ for every move $A \to A'$ and $G(A + B') = G(A) \oplus G(B')$ for every move $B \to B'$. Let $x = G(A) \oplus G(B)$. To prove $G(A + B) = x$, we must verify the two defining properties of $\operatorname{mex}$:

1. **No legal move from $A + B$ has Grundy value $x$:**
   - Suppose we move in $A \to A'$. By definition of $G(A) = \operatorname{mex}\{G(A')\}$, we cannot have $G(A') = G(A)$. Therefore:
     $$G(A' + B) = G(A') \oplus G(B) \ne G(A) \oplus G(B) = x$$
   - Symmetrically, any move $B \to B'$ satisfies $G(A + B') = G(A) \oplus G(B') \ne x$.
2. **Every integer $y$ with $0 \le y < x$ is the Grundy value of some legal move from $A + B$:**
   - Let $d = x \oplus y > 0$, and let $b$ be the highest set bit of $d$.
   - Since $y < x$ and $x, y$ agree on all bits above $b$, bit $b$ must be $1$ in $x$ and $0$ in $y$.
   - Because $x = G(A) \oplus G(B)$ has bit $b$ set, **exact one** of $G(A)$ or $G(B)$ has bit $b$ set. Without loss of generality, suppose $G(A)$ has bit $b$ set.
   - Then $t = G(A) \oplus d$ flips bit $b$ of $G(A)$ from $1 \to 0$ without changing any higher bits, so $0 \le t < G(A)$.
   - By definition of $G(A) = \operatorname{mex}\{G(A')\}$, since $t < G(A)$, there **must** exist a legal move $A \to A'$ with $G(A') = t$!
   - Playing that move in $A + B$ leads to $A' + B$ with Grundy value:
     $$G(A' + B) = G(A') \oplus G(B) = (G(A) \oplus d) \oplus G(B) = x \oplus d = y$$

Since every value $< x$ is reachable and $x$ itself is unreachable, $G(A + B) = \operatorname{mex}(\text{reachable}) = x = G(A) \oplus G(B)$. $\blacksquare$

## 3. Splitting Moves into Independent Subgames

Suppose a single move in a game transforms one heap of size $n$ into **two** independent heaps of sizes $(a, b)$ (for example, **Grundy's Game**: split a pile of size $n$ into two strictly unequal positive piles $a + b = n, 1 \le a < b$).

Because the resulting state is simply the disjunctive sum of independent games $a$ and $b$, its Grundy value is $G(a) \oplus G(b)$! Thus the recurrence is simply:

$$G(n) = \operatorname{mex}\bigl\{\, G(a) \oplus G(b) \mid 1 \le a < b, \; a + b = n \,\bigr\}$$

This extends directly to splitting into $k$ subheaps: XOR all $k$ subheap Grundy values inside the $\operatorname{mex}$.

## 4. Finding Grundy Periods Experimentally

In contest problems with $N \le 10^9$ or $10^{18}$, computing $G(n)$ up to $N$ directly is impossible. Always follow this workflow:
1. Write a 10-line DP computing $G(0 \dots 200)$ and print the array.
2. Check for classic closed forms and periodic patterns:
   - **Pure period $P$ (or pre-period $t_0$ + period $P$):** For any finite subtraction set $S$ with maximum move $M = \max(S)$, $G(n)$ depends only on the last $M$ values $(G(n - M), \dots, G(n - 1))$, each in $[0, |S|]$. By pigeonhole, the sequence is **guaranteed** to become ultimately periodic! Once $M$ consecutive values match an earlier window of length $M$, the period is proven forever.
   - **Modular / binary patterns:** Taking $1 \dots k$ gives $G(n) = n \bmod (k + 1)$; taking any power of 2 or dividing by 2 often yields $\operatorname{ctz}(n)$ or $n \bmod 3$.
3. Verify your closed form against the brute-force DP up to $n = 2000$ before coding the $O(1)$ formula.

## 5. Worked Dry Run

### Dry Run A: Subtraction Game with Moves $S = \{1, 3, 4\}$

| $n$ | Reachable States $n - s$ | Reachable $G$ Set | $G(n) = \operatorname{mex}$ |
| :--- | :--- | :--- | :--- |
| $0$ | $\emptyset$ | $\emptyset$ | $0$ |
| $1$ | $\{0\}$ | $\{0\}$ | $1$ |
| $2$ | $\{1\}$ | $\{1\}$ | $0$ |
| $3$ | $\{2, 0\}$ | $\{0\}$ | $1$ |
| $4$ | $\{3, 1, 0\}$ | $\{0, 1\}$ | $2$ |
| $5$ | $\{4, 2, 1\}$ | $\{0, 1, 2\}$ | $3$ |
| $6$ | $\{5, 3, 2\}$ | $\{0, 1, 3\}$ | $2$ |
| $7$ | $\{6, 4, 3\}$ | $\{1, 2\}$ | $0$ |
| $8$ | $\{7, 5, 4\}$ | $\{0, 2, 3\}$ | $1$ |
| $9$ | $\{8, 6, 5\}$ | $\{1, 2, 3\}$ | $0$ |
| $10$ | $\{9, 7, 6\}$ | $\{0, 2\}$ | $1$ |

Because $\max(S) = 4$ and $(G[7], G[8], G[9], G[10]) = (0, 1, 0, 1) = (G[0], G[1], G[2], G[3])$, $G(n)$ repeats with **exact period $7$** (`0, 1, 0, 1, 2, 3, 2`) for all $n \ge 0$! So for heaps `[5, 6]`, $G(5) \oplus G(6) = 3 \oplus 2 = 1 \ne 0 \implies$ First wins.

### Dry Run B: Grundy's Splitting Game ($a + b = n, 1 \le a < b$)

| $n$ | Valid Splits $(a, b)$ | $G(a) \oplus G(b)$ Values | $G(n) = \operatorname{mex}$ |
| :--- | :--- | :--- | :--- |
| $1$ | none | $\emptyset$ | $0$ |
| $2$ | none | $\emptyset$ | $0$ |
| $3$ | $(1, 2)$ | $\{0 \oplus 0 = 0\}$ | $1$ |
| $4$ | $(1, 3)$ | $\{0 \oplus 1 = 1\}$ | $0$ |
| $5$ | $(1, 4), (2, 3)$ | $\{0 \oplus 0 = 0, \; 0 \oplus 1 = 1\}$ | $2$ |
| $6$ | $(1, 5), (2, 4)$ | $\{0 \oplus 2 = 2, \; 0 \oplus 0 = 0\}$ | $1$ |
| $7$ | $(1, 6), (2, 5), (3, 4)$ | $\{0 \oplus 1 = 1, \; 0 \oplus 2 = 2, \; 1 \oplus 0 = 1\}$ | $0$ |
| $8$ | $(1, 7), (2, 6), (3, 5)$ | $\{0 \oplus 0 = 0, \; 0 \oplus 1 = 1, \; 1 \oplus 2 = 3\}$ | $2$ |

## 6. Implementation (Python 3 / PyPy3)

```python
import sys


def compute_subtraction_grundy(max_h: int, moves: list[int]) -> list[int]:
    """Compute Grundy numbers G[0..max_h] for a fixed take-away move list."""
    g = [0] * (max_h + 1)
    m = len(moves)
    # G[h] <= m always, so a timestamp array avoids allocating sets
    seen = [-1] * (m + 2)
    for h in range(1, max_h + 1):
        for s in moves:
            if s <= h:
                v = g[h - s]
                if v <= m:
                    seen[v] = h
        mex = 0
        while seen[mex] == h:
            mex += 1
        g[h] = mex
    return g


def detect_period(g: list[int], window: int) -> tuple[int, int] | None:
    """Return (pre_period, period) once a window of length `window` repeats."""
    seen = {}
    for i in range(0, len(g) - window + 1):
        state = tuple(g[i:i + window])
        if state in seen:
            return seen[state], i - seen[state]
        seen[state] = i
    return None


def grundys_splitting_game(max_n: int) -> list[int]:
    """Compute Grundy numbers for splitting n into unequal positive (a, b)."""
    g = [0] * (max_n + 1)
    for n in range(3, max_n + 1):
        vals = set()
        for a in range(1, (n + 1) // 2):
            vals.add(g[a] ^ g[n - a])
        mex = 0
        while mex in vals:
            mex += 1
        g[n] = mex
    return g


def main():
    data = list(map(int, sys.stdin.read().split()))
    if not data:
        return
    m, k = data[0], data[1]
    moves = data[2:2 + m]
    heaps = data[2 + m:2 + m + k]
    max_move = max(moves) if moves else 0
    max_h = max(heaps) if heaps else 0

    # For huge heaps, try detecting a period on a small prefix first
    limit = min(max_h, max(200, max_move * 50))
    g = compute_subtraction_grundy(limit, moves)
    per = detect_period(g, max_move) if max_move > 0 else None

    total = 0
    for h in heaps:
        if h <= limit:
            total ^= g[h]
        elif per is not None:
            t0, p = per
            total ^= g[t0 + (h - t0) % p]
        else:
            g_full = compute_subtraction_grundy(max_h, moves)
            total ^= g_full[h]
    print("First" if total != 0 else "Second")


if __name__ == "__main__":
    main()
```

Example input:

```text
3 2
1 3 4
5 6
```

Example output:

```text
First
```

## 7. Common Pitfalls

- **Applying Sprague-Grundy to Misère Play:** The XOR rule $G(A + B) = G(A) \oplus G(B)$ **fails** under Misère play! Only Normal Play (last player to move wins) obeys Sprague-Grundy.
- **Applying Sprague-Grundy to Partisan or Score Games:** If Player 1 and Player 2 have different allowed moves (e.g., chess, Hackenbush with red/blue edges) or players maximize a numeric score, Sprague-Grundy does not apply—use minimax / DP on score difference instead.
- **Forgetting that $G(u) \le \text{outdeg}(u)$:** You never need a huge boolean array to compute `mex`; if a state has $d$ outgoing moves, its Grundy value is strictly in $[0, d]$, so an array of size $d + 1$ suffices!
- **Declaring a period too early:** Seeing `0, 1, 2, 0, 1, 2` once does not guarantee periodicity if $\max(\text{moves}) = 10$ or if there is a long pre-period (e.g., Grundy's splitting game has anomalies past $n = 100$!). Always verify across a window of at least $\max(\text{moves})$ consecutive values and test large cases.

## 8. Complexity Summary

| Computation | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| General DAG Grundy values ($V$ states, $E$ edges) | $O(V + E)$ (with timestamp `seen`) | $O(V)$ |
| Fixed subtraction game ($H$ max heap, $M$ moves) | $O(H \cdot M)$ | $O(H + M)$ |
| Splitting game up to $N$ | $O(N^2)$ | $O(N)$ |
| Querying $K$ heaps via discovered period / closed form | $O(K)$ | $O(t_0 + P)$ |
