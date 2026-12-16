# Sprague-Grundy Theorem

Bouton's Theorem handles Nim piles, where each move shrinks one pile. When players play **several independent impartial games in parallel**, or when a move **splits** one heap into multiple subheaps, the **Sprague-Grundy Theorem** proves that **every** finite impartial Normal-Play game is equivalent to a single Nim pile of size $G(s)$, reducing every composite game to bitwise XOR.

## 1. The $\operatorname{mex}$ Operator and Grundy Numbers

For any finite set $S \subseteq \mathbb{Z}_{\ge 0}$, define the **Minimum Excluded Value** ($\operatorname{mex}$):

$$\operatorname{mex}(S) = \min\bigl(\mathbb{Z}_{\ge 0} \setminus S\bigr)$$

Examples: $\operatorname{mex}(\emptyset) = 0$, $\operatorname{mex}(\{0, 1, 3\}) = 2$, $\operatorname{mex}(\{1, 2, 5\}) = 0$.

For any state $u$ in a finite acyclic impartial game, its **Grundy value** (Nimber) is:

$$G(u) = \operatorname{mex}\bigl\{\, G(v) \mid u \to v \text{ is a legal move} \,\bigr\}$$

Immediate consequences:
1. Every terminal state has $G(u) = \operatorname{mex}(\emptyset) = 0$.
2. For a single game, $u$ is a **P-position** iff $G(u) = 0$ and an **N-position** iff $G(u) > 0$.
3. A single Nim pile of size $k$ satisfies $G(k) = \operatorname{mex}\{0, 1, \dots, k - 1\} = k$.

## 2. The Sprague-Grundy Theorem (Full Proof)

Given independent impartial games $A$ and $B$, their **disjunctive sum** $A + B$ lets the current player choose **either** $A$ or $B$ and make one legal move in that component; a player with no legal move in either component loses.

**Theorem (Sprague 1935, Grundy 1939):** For all finite acyclic impartial games $A$ and $B$:

$$G(A + B) = G(A) \oplus G(B)$$

Therefore every state $u$ behaves identically to a Nim pile of size $G(u)$ in any composite game, and First wins $A_1 + \dots + A_k$ iff $G(A_1) \oplus \dots \oplus G(A_k) \ne 0$.

### Proof by Induction on Game Depth

Assume $G(A' + B) = G(A') \oplus G(B)$ for every move $A \to A'$ and $G(A + B') = G(A) \oplus G(B')$ for every move $B \to B'$. Let $x = G(A) \oplus G(B)$. We verify both properties defining $\operatorname{mex}$:

1. **No move from $A + B$ reaches Grundy value $x$:**
   - Moving $A \to A'$ gives $G(A') \oplus G(B)$. By definition of $\operatorname{mex}$, $G(A') \ne G(A)$, so $G(A') \oplus G(B) \ne G(A) \oplus G(B) = x$.
   - Symmetrically, any move $B \to B'$ gives $G(A) \oplus G(B') \ne x$.
2. **Every $y$ with $0 \le y < x$ is reachable from $A + B$:**
   - Let $d = x \oplus y > 0$ and let $b$ be the highest set bit of $d$.
   - Because $y < x$, bit $b$ must be $1$ in $x$ and $0$ in $y$.
   - Since $x = G(A) \oplus G(B)$ has bit $b$ equal to $1$, **exact one** of $G(A)$ or $G(B)$ has bit $b$ set; WLOG suppose $G(A)$ does.
   - Then $t = G(A) \oplus d$ flips bit $b$ of $G(A)$ from $1 \to 0$ while keeping all higher bits identical, so $0 \le t < G(A)$.
   - By definition of $G(A) = \operatorname{mex}\{G(A')\}$, there exists a legal move $A \to A'$ with $G(A') = t$.
   - Making that move in $A + B$ yields:
     $$G(A' + B) = G(A') \oplus G(B) = (G(A) \oplus d) \oplus G(B) = x \oplus d = y$$

Hence $G(A + B) = \operatorname{mex}(\text{reachable}) = x = G(A) \oplus G(B)$. $\blacksquare$

## 3. Splitting Moves into Independent Subgames

When a move breaks a single heap $n$ into two independent heaps $(a, b)$—such as **Grundy's Game** (split $n$ into unequal positive $a + b = n, 1 \le a < b$)—the successor position is the disjunctive sum $a + b$, whose Grundy value is $G(a) \oplus G(b)$:

$$G(n) = \operatorname{mex}\bigl\{\, G(a) \oplus G(b) \mid 1 \le a < b, \; a + b = n \,\bigr\}$$

If a move splits a state into $k$ independent components, XOR all $k$ component Grundy values inside the $\operatorname{mex}$.

## 4. Finding Grundy Periods Experimentally

When constraints reach $N \le 10^9$ or $10^{18}$:
1. Compute $G(0 \dots 200)$ by brute force and print the values.
2. Look for a pre-period $t_0$ plus period $P$, or a clean closed form (such as $n \bmod (k + 1)$, trailing zeros $\operatorname{ctz}(n + 1)$, or $n / 2$ recurrences).
3. For any finite subtraction set $S$ with $M = \max(S)$, $G(n)$ depends solely on the previous $M$ values (each in $[0, |S|]$). Once a contiguous window of length $M$ repeats, the period is **mathematically proven forever**!
4. Stress-check any conjectured formula against the DP up to $n = 2000$ before submitting.

## 5. Worked Dry Run

### Dry Run A: Subtraction Game with Moves $S = \{1, 3, 4\}$

| $n$ | Reachable $n - s$ | Reachable $G$ Values | $G(n) = \operatorname{mex}$ |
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

Since $\max(S) = 4$ and $(G[7..10]) = (0, 1, 0, 1) = (G[0..3])$, $G(n)$ repeats with **exact period $7$** (`0, 1, 0, 1, 2, 3, 2`) forever! For heaps `[5, 6]`, $G(5) \oplus G(6) = 3 \oplus 2 = 1 \ne 0 \implies$ First wins.

### Dry Run B: Grundy's Splitting Game ($1 \le a < b, a + b = n$)

| $n$ | Valid Splits $(a, b)$ | $G(a) \oplus G(b)$ | $G(n) = \operatorname{mex}$ |
| :--- | :--- | :--- | :--- |
| $1$ | none | $\emptyset$ | $0$ |
| $2$ | none | $\emptyset$ | $0$ |
| $3$ | $(1, 2)$ | $\{0\}$ | $1$ |
| $4$ | $(1, 3)$ | $\{1\}$ | $0$ |
| $5$ | $(1, 4), (2, 3)$ | $\{0, 1\}$ | $2$ |
| $6$ | $(1, 5), (2, 4)$ | $\{2, 0\}$ | $1$ |
| $7$ | $(1, 6), (2, 5), (3, 4)$ | $\{1, 2, 1\}$ | $0$ |
| $8$ | $(1, 7), (2, 6), (3, 5)$ | $\{0, 1, 3\}$ | $2$ |

## 6. Implementation (C++20)

```cpp
#include <bits/stdc++.h>
using namespace std;

// O(max_h * moves.size()) with zero heap allocations inside loop
vector<int> compute_subtraction_grundy(int max_h, const vector<int>& moves) {
    int m = (int)moves.size();
    vector<int> g(max_h + 1, 0);
    vector<int> stamp(m + 2, -1);
    for (int h = 1; h <= max_h; h++) {
        for (int s : moves) {
            if (s <= h) {
                int v = g[h - s];
                if (v <= m) stamp[v] = h;
            }
        }
        int mex = 0;
        while (stamp[mex] == h) ++mex;
        g[h] = mex;
    }
    return g;
}

// Returns {pre_period, period}, or {-1, -1} if no window of size `window` repeats
pair<int, int> detect_period(const vector<int>& g, int window) {
    if (window <= 0 || (int)g.size() <= window) return {-1, -1};
    map<vector<int>, int> seen;
    for (int i = 0; i + window <= (int)g.size(); i++) {
        vector<int> state(g.begin() + i, g.begin() + i + window);
        auto it = seen.find(state);
        if (it != seen.end()) return {it->second, i - it->second};
        seen[move(state)] = i;
    }
    return {-1, -1};
}

// Splitting game: split n into unequal positive (a, b) with a + b = n
vector<int> grundys_splitting_game(int max_n) {
    vector<int> g(max_n + 1, 0);
    vector<int> stamp(max_n + 2, -1);
    for (int n = 3; n <= max_n; n++) {
        for (int a = 1; a * 2 < n; a++) {
            int v = g[a] ^ g[n - a];
            if (v <= max_n) stamp[v] = n;
        }
        int mex = 0;
        while (stamp[mex] == n) ++mex;
        g[n] = mex;
    }
    return g;
}

int main() {
    int m, k;
    if (!(cin >> m >> k)) return 0;
    vector<int> moves(m);
    for (int& x : moves) cin >> x;
    vector<long long> heaps(k);
    for (long long& x : heaps) cin >> x;

    int max_move = moves.empty() ? 0 : *ranges::max_element(moves);
    long long max_h = heaps.empty() ? 0 : *ranges::max_element(heaps);

    int limit = (int)min<long long>(max_h, max(200, max_move * 50));
    vector<int> g = compute_subtraction_grundy(limit, moves);
    auto [t0, period] = detect_period(g, max_move);

    int total = 0;
    for (long long h : heaps) {
        if (h <= limit) {
            total ^= g[(int)h];
        } else if (period != -1) {
            total ^= g[t0 + (int)((h - t0) % period)];
        } else {
            vector<int> g_full = compute_subtraction_grundy((int)max_h, moves);
            total ^= g_full[(int)h];
        }
    }
    cout << (total != 0 ? "First" : "Second") << '\n';
}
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

- **Using Sprague-Grundy on Misère Play:** Disjunctive sums under Misère play do **not** obey $G(A + B) = G(A) \oplus G(B)$. Only Normal Play satisfies Sprague-Grundy!
- **Using Sprague-Grundy on Partisan or Score-Maximizing Games:** If players have different moves or optimize a score difference, use minimax DP instead.
- **Allocating `std::set<int>` per state for `mex`:** Replacing `std::set` with a single reusable `stamp` array (sized to `max_outdeg + 2`) eliminates $O(V \log V)$ heap overhead and runs in strict $O(V + E)$.
- **Trusting a short apparent period:** Always confirm that a contiguous window of length $\ge \max(\text{moves})$ repeats before declaring a subtraction game periodic; some games (such as Grundy's splitting game) exhibit long irregular pre-periods!

## 8. Complexity Summary

| Computation | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| General DAG Grundy numbers ($V$ states, $E$ edges) | $O(V + E)$ (timestamp `stamp`) | $O(V)$ |
| Fixed subtraction game ($H$ max heap, $M$ moves) | $O(H \cdot M)$ | $O(H + M)$ |
| Splitting game up to $N$ | $O(N^2)$ | $O(N)$ |
| Querying $K$ heaps via detected period / closed form | $O(K)$ | $O(t_0 + P)$ |
