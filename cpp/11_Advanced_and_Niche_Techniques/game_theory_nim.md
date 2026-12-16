# Game Theory and Nim

Combinatorial game theory analyzes deterministic, perfect-information two-player games with no draws. Mastering N/P backward induction on game DAGs together with **Bouton's Theorem**, **Misère Nim**, and **Staircase Nim** turns multi-pile game problems into clean $O(N)$ XOR evaluations.

## 1. Impartial Games and N/P Backward Induction

An **impartial game under Normal Play Convention** satisfies:
1. Two players alternate turns with complete information and no randomness.
2. **Impartiality:** Legal moves from state $u$ depend solely on $u$, never on which player is moving.
3. **Finite DAG:** Every play sequence ends in finitely many moves (no cycles).
4. **Normal Play:** The player unable to move **loses** (last player to move wins).

Partition all states into two disjoint sets:
- **P-position (Previous player wins):** Current player loses against optimal play.
- **N-position (Next player wins):** Current player has at least one winning move.

### Backward Induction Rules

1. Every **terminal state** (out-degree $0$) is a **P-position**.
2. State $u$ is an **N-position** iff **at least one** move $u \to v$ reaches a **P-position**.
3. State $u$ is a **P-position** iff **every** move $u \to v$ reaches an **N-position**.

## 2. Bouton's Theorem for Nim (Full Proof)

In **Normal Nim**, $n$ piles have sizes $(a_1, a_2, \dots, a_n)$. A move selects one pile $i$ and reduces $a_i$ to any $a'_i \in [0, a_i - 1]$. Define the **Nim-sum**:

$$S = a_1 \oplus a_2 \oplus \dots \oplus a_n$$

**Theorem (Bouton, 1901):** Position $(a_1, \dots, a_n)$ is an **N-position** (First wins) iff $S \ne 0$, and a **P-position** (Second wins) iff $S = 0$.

### Proof

Verify all three N/P properties by induction on $\sum a_i$:

1. **Terminal state:** $(0, \dots, 0)$ has $S = 0$ (P-position).
2. **From $S = 0$, every move yields $S' \ne 0$:** Reducing pile $i$ from $a_i$ to $a'_i < a_i$ changes the XOR to:
   $$S' = S \oplus a_i \oplus a'_i = a_i \oplus a'_i \ne 0$$
   because $a'_i \ne a_i$.
3. **From $S \ne 0$, some legal move yields $S' = 0$:** Let $b$ be the highest set bit of $S$. Since bit $b$ of $S$ is $1$, an odd number of piles (hence at least one pile $a_i$) has bit $b$ equal to $1$. Set:
   $$a'_i = a_i \oplus S$$
   Bit by bit:
   - Above bit $b$: $S$ is $0$, so $a'_i$ matches $a_i$.
   - At bit $b$: $a_i$ flips from $1 \to 0$.
   - Below bit $b$: even if every lower bit becomes $1$, losing $2^b$ strictly outweighs $\sum_{j < b} 2^j = 2^b - 1$, so $0 \le a'_i < a_i$!
   Thus reducing $a_i \to a'_i$ is legal, and the new Nim-sum is $S \oplus a_i \oplus (a_i \oplus S) = 0$.

By induction, $S = 0 \iff$ P-position and $S \ne 0 \iff$ N-position. $\blacksquare$

## 3. Misère Nim (Exact Adjustment and Proof)

In **Misère Nim**, the player who takes the **last stone loses**.

**Theorem (Bouton's Misère Rule):**
- **If all piles have size $\le 1$:** There are no real choices—each move removes one $1$-pile. First player wins iff the number of piles of size $1$ is **even** (i.e., $S = 0$, opposite of Normal Nim!).
- **If at least one pile has size $\ge 2$:** First player wins iff $S = a_1 \oplus \dots \oplus a_n \ne 0$ (**identical** to Normal Nim!).

### Proof

Suppose at least one pile has size $\ge 2$:
- If $S = 0$, there must be **at least two** piles $\ge 2$ (a single pile $\ge 2$ cannot cancel its high bit $\ge 2^1$ against $0$/$1$-piles). Every move leaves $S' \ne 0$ with at least one pile $\ge 2$.
- If $S \ne 0$:
  - If at least two piles are $\ge 2$, play the normal Bouton move to $S' = 0$ (which reduces at most one pile, leaving at least one pile $\ge 2$).
  - If **exact one** pile is $\ge 2$ (and $k$ piles have size $1$), reduce that single large pile to `0` (leaving $k$ ones) or `1` (leaving $k + 1$ ones)—whichever makes the number of `1`-piles **odd**! The opponent enters an all-ones state with an odd count of `1`s and is forced to take the last stone! $\blacksquare$

## 4. Staircase Nim (Full Proof)

Coins sit on stairs $0, 1, \dots, n$, with stair $0$ as the floor. A move picks any stair $i \ge 1$ and slides $k \ge 1$ coins from stair $i$ down to stair $i - 1$. The player with no legal moves (all coins on stair $0$) loses.

**Theorem:** First player wins Staircase Nim iff the XOR of coins on **odd stairs** is non-zero:

$$a_1 \oplus a_3 \oplus a_5 \oplus \dots \ne 0$$

### Proof (Pairing / Mirror Strategy)

Let $S_{\text{odd}} = \bigoplus_{j \ge 0} a_{2j + 1}$.

1. **When $S_{\text{odd}} \ne 0$:** By Bouton's Theorem, some odd stair $2j + 1$ can be decreased by $k \ge 1$ to make $S_{\text{odd}} = 0$. Slide those $k$ coins down to even stair $2j$. This updates $S_{\text{odd}} \to 0$ cleanly.
2. **When $S_{\text{odd}} = 0$ (opponent moves):**
   - If the opponent slides $k$ coins from odd stair $2j + 1 \to 2j$, $S_{\text{odd}}$ becomes non-zero and we immediately restore $S_{\text{odd}} = 0$ via Step 1.
   - If the opponent slides $k$ coins from even stair $2j$ ($j \ge 1$) down to odd stair $2j - 1$, they increase $a_{2j - 1}$ by $k$. We immediately slide those **exact same $k$ coins** from $2j - 1 \to 2j - 2$ (valid since $2j - 2 \ge 0$), restoring every odd pile and keeping $S_{\text{odd}} = 0$!
3. Every move strictly decreases $\sum_{i=1}^n i \cdot a_i$, so the game terminates—and it can only end at $a_1 = \dots = a_n = 0$ ($S_{\text{odd}} = 0$), on the opponent's turn! $\blacksquare$

## 5. Worked Dry Run

### Dry Run A: Backward Induction on Take-Away Game (`moves = {1, 3, 4}`)

| Stones $n$ | Reachable $n - m$ | Reachable Labels | Label | Winning Move |
| :--- | :--- | :--- | :--- | :--- |
| $0$ | $\emptyset$ | — | **P** | — |
| $1$ | $\{0\}$ | `{P}` | **N** | `-1 -> 0` |
| $2$ | $\{1\}$ | `{N}` | **P** | — |
| $3$ | $\{2, 0\}$ | `{P, P}` | **N** | `-1` or `-3` |
| $4$ | $\{3, 1, 0\}$ | `{N, N, P}` | **N** | `-4 -> 0` |
| $5$ | $\{4, 2, 1\}$ | `{N, P, N}` | **N** | `-3 -> 2` |
| $6$ | $\{5, 3, 2\}$ | `{N, N, P}` | **N** | `-4 -> 2` |
| $7$ | $\{6, 4, 3\}$ | `{N, N, N}` | **P** | — |

### Dry Run B: Normal Nim Winning Move on `[3, 5, 7]`

- Binary: `3 = 011`, `5 = 101`, `7 = 111`.
- Nim-sum: `S = 011 ^ 101 ^ 111 = 001 = 1` (highest set bit $b = 0$).
- Pile `0` (`3`): `target = 3 ^ 1 = 2 < 3`, remove `1` stone $\to [2, 5, 7]$ with XOR `010 ^ 101 ^ 111 = 000`!

## 6. Implementation (C++20)

```cpp
#include <bits/stdc++.h>
using namespace std;

// Returns {pile_index, stones_to_remove}, or {-1, 0} if losing
pair<int, long long> normal_nim_winning_move(const vector<long long>& piles) {
    long long xor_sum = 0;
    for (long long p : piles) xor_sum ^= p;
    if (xor_sum == 0) return {-1, 0};
    for (int i = 0; i < (int)piles.size(); i++) {
        long long target = piles[i] ^ xor_sum;
        if (target < piles[i]) {
            return {i, piles[i] - target};
        }
    }
    return {-1, 0};
}

// True iff First player wins Misere Nim (last stone loses)
bool misere_nim_first_wins(const vector<long long>& piles) {
    bool all_leq_one = true;
    int ones = 0;
    long long xor_sum = 0;
    for (long long p : piles) {
        if (p > 1) all_leq_one = false;
        if (p == 1) ones++;
        xor_sum ^= p;
    }
    if (all_leq_one) return (ones % 2 == 0);
    return xor_sum != 0;
}

// stairs[i] = coins on stair i (0 = floor); First wins iff odd-stair XOR != 0
bool staircase_nim_first_wins(const vector<long long>& stairs) {
    long long xor_sum = 0;
    for (int i = 1; i < (int)stairs.size(); i += 2) {
        xor_sum ^= stairs[i];
    }
    return xor_sum != 0;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> piles(n);
    for (long long& x : piles) cin >> x;

    auto [idx, rem] = normal_nim_winning_move(piles);
    if (idx == -1) {
        cout << "Normal Nim: Second\n";
    } else {
        cout << "Normal Nim: First (remove " << rem << " from pile " << idx << ")\n";
    }
    cout << "Misere Nim: " << (misere_nim_first_wins(piles) ? "First" : "Second") << '\n';

    vector<long long> stairs(n + 1, 0);
    for (int i = 0; i < n; i++) stairs[i + 1] = piles[i];
    cout << "Staircase Nim (1-indexed): " << (staircase_nim_first_wins(stairs) ? "First" : "Second") << '\n';
}
```

Example input:

```text
3
3 5 7
```

Example output:

```text
Normal Nim: First (remove 1 from pile 0)
Misere Nim: First
Staircase Nim (1-indexed): First
```

## 7. Common Pitfalls

- **Assuming Misère Nim is simply `xor_sum == 0`:** Fails on `[2, 2]` where `xor_sum == 0` and Second still wins! Always branch on `all_leq_one` first.
- **Counting `0`-piles as `1`-piles in Misère Nim:** Empty piles do not affect parity—check `p > 1` for large piles and `p == 1` specifically for unit piles.
- **32-bit `int` overflow on large pile sizes:** Always accumulate `xor_sum` in `long long` (`int64_t`) when pile sizes can exceed $2 \times 10^9$.
- **0-indexed vs 1-indexed Staircase Nim:** Stair `0` is the floor; if input lists stairs $1 \dots n$ in a 0-indexed array, XOR the 0-based even indices `0, 2, 4, ...` (or prepend `0` at index `0`).

## 8. Complexity Summary

| Algorithm / Variant | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| Game DAG N/P Backward Induction | $O(V + E)$ | $O(V)$ |
| Normal Nim winner + winning move | $O(N)$ | $O(1)$ auxiliary |
| Misère Nim winner | $O(N)$ | $O(1)$ auxiliary |
| Staircase Nim winner | $O(N)$ | $O(1)$ auxiliary |
