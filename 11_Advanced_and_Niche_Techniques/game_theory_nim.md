# Game Theory and Nim

Combinatorial game theory analyzes two-player games of perfect information with no chance and no ties. Mastering backward induction on game DAGs together with **Bouton's Theorem**, **Misère Nim**, and **Staircase Nim** turns intimidating multi-pile game problems into $O(N)$ XOR checks.

## 1. Impartial Games and N/P Backward Induction

An **impartial game under Normal Play Convention** satisfies four axioms:
1. Two players alternate turns with perfect information and no randomness.
2. **Impartiality:** From any state $u$, the set of legal moves depends only on $u$, never on whose turn it is.
3. **Acyclicity (Finite DAG):** Every sequence of moves terminates in finitely many steps.
4. **Normal Play:** The player who cannot make a legal move **loses** (equivalently, the last player to move wins).

Every state $u$ in the game DAG is classified as either:
- **P-position (Previous-player wins / Losing for current player):** The player about to move loses under optimal play.
- **N-position (Next-player wins / Winning for current player):** The player about to move has a forced win.

### Backward Induction Rules

Compute states in reverse topological order (from sinks back to sources):
1. Every **terminal state** (no outgoing moves) is a **P-position**.
2. State $u$ is an **N-position** iff there exists **at least one** move $u \to v$ where $v$ is a **P-position**.
3. State $u$ is a **P-position** iff **every** legal move $u \to v$ leads to an **N-position**.

## 2. Bouton's Theorem for Nim (Full Proof)

In **Normal Nim**, there are $n$ piles of sizes $(a_1, a_2, \dots, a_n)$. On a turn, a player chooses one pile $i$ and removes any positive number of stones ($1 \le k \le a_i$), leaving $a'_i \in [0, a_i - 1]$.

Define the **Nim-sum**:

$$S = a_1 \oplus a_2 \oplus \dots \oplus a_n$$

**Theorem (Bouton, 1901):** A Nim position $(a_1, \dots, a_n)$ is an **N-position** (first player wins) if and only if $S \ne 0$, and a **P-position** (second player wins) if and only if $S = 0$.

### Proof

We verify the three characterizing properties of N/P positions by induction on $\sum a_i$:

1. **Terminal position:** The only terminal state is $(0, 0, \dots, 0)$, which has $S = 0$ (P-position).
2. **Every move from $S = 0$ leads to $S' \ne 0$:** Suppose $S = 0$ and a player reduces pile $i$ from $a_i$ to $a'_i < a_i$. The new Nim-sum is:
   $$S' = S \oplus a_i \oplus a'_i = 0 \oplus a_i \oplus a'_i = a_i \oplus a'_i$$
   Because $a'_i < a_i$, we have $a'_i \ne a_i$, so $a_i \oplus a'_i \ne 0$. No move can stay at Nim-sum $0$.
3. **Every position with $S \ne 0$ has a legal move to $S' = 0$:** Let $b$ be the index of the **most significant set bit** of $S$ (so bit $b$ of $S$ is $1$, and all bits $> b$ of $S$ are $0$). Since $S = a_1 \oplus \dots \oplus a_n$ has bit $b$ equal to $1$, an odd number of piles (hence **at least one** pile $a_i$) must have bit $b$ equal to $1$. Define:
   $$a'_i = a_i \oplus S$$
   Compare $a'_i$ with $a_i$ bit by bit:
   - For all bits $> b$: $S$ has bit $0$, so $a'_i$ matches $a_i$.
   - At bit $b$: $a_i$ has bit $1$ and $S$ has bit $1$, so $a'_i$ has bit $0 < 1$.
   - Even if all bits $< b$ become $1$, flipping bit $b$ from $1 \to 0$ strictly decreases the value: $0 \le a'_i < a_i$!
   Therefore reducing pile $i$ from $a_i$ to $a'_i$ is a **legal move**, and the resulting Nim-sum is:
   $$S' = S \oplus a_i \oplus a'_i = S \oplus a_i \oplus (a_i \oplus S) = 0$$

By induction, $S = 0$ characterizes all P-positions and $S \ne 0$ characterizes all N-positions. $\blacksquare$

## 3. Misère Nim (Exact Adjustment and Proof)

In **Misère Nim**, the rules are identical except the player who takes the **last stone loses**.

**Theorem (Bouton's Misère Rule):**
- **Case 1 (All piles have size $\le 1$):** Every non-empty pile has size $1$, so players have no choices—each turn simply removes one pile of size $1$. The first player wins iff the number of piles of size $1$ is **even** (i.e., $S = 0$, the exact opposite of Normal Nim!).
- **Case 2 (At least one pile has size $\ge 2$):** The first player wins iff $S = a_1 \oplus \dots \oplus a_n \ne 0$ (**identical** to Normal Nim!).

### Proof of Case 2

If $S = 0$ and some pile has size $\ge 2$, there must be **at least two** piles of size $\ge 2$ (otherwise the unique pile $\ge 2$ would have an uncancelled bit $\ge 2^1$, forcing $S \ne 0$). Any move by the first player gives $S' \ne 0$ while leaving at least one pile $\ge 2$.

Conversely, when $S \ne 0$ and at least one pile has size $\ge 2$:
- If a normal Nim winning move to $S' = 0$ still leaves at least one pile $\ge 2$, play it!
- Otherwise, there is **exact one** pile of size $\ge 2$ right now (and $k$ piles of size $1$). Instead of playing the normal move, reduce that unique large pile to either `0` (leaving $k$ ones) or `1` (leaving $k + 1$ ones)—whichever makes the remaining count of `1`-piles **odd**! That hands the opponent an all-ones position with an odd count of `1`s, which is a forced loss for them! $\blacksquare$

## 4. Staircase Nim (Full Proof)

Coins sit on stairs $0, 1, 2, \dots, n$, where stair $0$ is the floor. A move picks any stair $i \ge 1$ and slides $k \ge 1$ coins from stair $i$ down to stair $i - 1$. The player who cannot move (all coins on stair $0$) loses.

**Theorem:** Staircase Nim is a winning position for the first player if and only if the XOR of coins on **odd-indexed stairs** is non-zero:

$$a_1 \oplus a_3 \oplus a_5 \oplus \dots \ne 0$$

### Proof (Tweedledum-Tweedledee Pairing Strategy)

Call $S_{\text{odd}} = \bigoplus_{j \ge 0} a_{2j + 1}$. Coins on even stairs do not enter $S_{\text{odd}}$.

1. **Whenever $S_{\text{odd}} \ne 0$:** By Bouton's Theorem, there exists an odd stair $2j + 1$ and $k \ge 1$ such that reducing $a_{2j + 1}$ by $k$ makes $S_{\text{odd}} = 0$. Slide those $k$ coins from odd stair $2j + 1$ down to even stair $2j$! This executes the exact Nim reduction on odd stairs without changing any other odd stair.
2. **Whenever $S_{\text{odd}} = 0$ (opponent's turn):**
   - If the opponent moves $k$ coins from an **odd** stair $2j + 1$ to $2j$, they reduce an odd pile, making $S_{\text{odd}} \ne 0$; we immediately restore $S_{\text{odd}} = 0$ as in Step 1.
   - If the opponent moves $k$ coins from an **even** stair $2j$ ($j \ge 1$) down to odd stair $2j - 1$, they *increase* $a_{2j - 1}$ by $k$. We immediately mirror by sliding those **exact same $k$ coins** from $2j - 1$ down to even stair $2j - 2$ (which exists since $2j - 2 \ge 0$)! This restores every odd stair to its exact previous size ($S_{\text{odd}} = 0$ again!).
3. Every move strictly decreases the potential $\sum_{i=1}^n i \cdot a_i \ge 0$, so the game must terminate—and it can only terminate when $S_{\text{odd}} = 0$ (all coins at stair $0$), leaving the opponent with no moves! $\blacksquare$

## 5. Worked Dry Run

### Dry Run A: Backward Induction on Take-Away Game (`moves = {1, 3, 4}`, Normal Play)

| Stones $n$ | Reachable States $n - m$ | Reachable Labels | Label of $n$ | Winning Move (if N) |
| :--- | :--- | :--- | :--- | :--- |
| $0$ | $\emptyset$ | — | **P** | — |
| $1$ | $\{0\}$ | `{P}` | **N** | Take `1` $\to 0$ |
| $2$ | $\{1\}$ | `{N}` | **P** | — |
| $3$ | $\{2, 0\}$ | `{P, P}` | **N** | Take `1` or `3` |
| $4$ | $\{3, 1, 0\}$ | `{N, N, P}` | **N** | Take `4` $\to 0$ |
| $5$ | $\{4, 2, 1\}$ | `{N, P, N}` | **N** | Take `3` $\to 2$ |
| $6$ | $\{5, 3, 2\}$ | `{N, N, P}` | **N** | Take `4` $\to 2$ |
| $7$ | $\{6, 4, 3\}$ | `{N, N, N}` | **P** | — |

### Dry Run B: Finding a Winning Move in Normal Nim `[3, 5, 6]`

- Binary representations: `3 = 011`, `5 = 101`, `6 = 110`.
- Nim-sum: `S = 011 ^ 101 ^ 110 = 000`? Check bit columns: bit 2 has `0+1+1=2` (`0`), bit 1 has `1+0+1=2` (`0`), bit 0 has `1+1+0=2` (`0`)! So `[3, 5, 6]` has $S = 0$ (**P-position**, Second player wins!).
- Now check `[3, 5, 7]`: `S = 011 ^ 101 ^ 111 = 001 = 1` (highest set bit $b = 0$).
  - Pile `3` (`011`): `3 ^ 1 = 2 < 3` (take `1` $\to [2, 5, 7]$, XOR = `0`).
  - Pile `5` (`101`): `5 ^ 1 = 4 < 5` (take `1` $\to [3, 4, 7]$, XOR = `0`).
  - Pile `7` (`111`): `7 ^ 1 = 6 < 7` (take `1` $\to [3, 5, 6]$, XOR = `0`).

## 6. Implementation (Python 3 / PyPy3)

```python
import sys


def normal_nim_winning_move(piles: list[int]) -> tuple[int, int] | None:
    """Return (pile_index, stones_to_remove) for a winning move, or None if losing."""
    xor_sum = 0
    for p in piles:
        xor_sum ^= p
    if xor_sum == 0:
        return None
    for i, p in enumerate(piles):
        target = p ^ xor_sum
        if target < p:
            return i, p - target
    return None


def misere_nim_first_wins(piles: list[int]) -> bool:
    """True iff First player wins Misere Nim (last stone loses)."""
    all_leq_one = all(p <= 1 for p in piles)
    if all_leq_one:
        ones = sum(1 for p in piles if p == 1)
        return ones % 2 == 0
    xor_sum = 0
    for p in piles:
        xor_sum ^= p
    return xor_sum != 0


def staircase_nim_first_wins(stairs: list[int]) -> bool:
    """stairs[i] = coins on stair i (0 = floor). First wins iff odd-stair XOR != 0."""
    xor_sum = 0
    for i in range(1, len(stairs), 2):
        xor_sum ^= stairs[i]
    return xor_sum != 0


def main():
    data = list(map(int, sys.stdin.read().split()))
    if not data:
        return
    n = data[0]
    piles = data[1:1 + n]
    move = normal_nim_winning_move(piles)
    if move is None:
        print("Normal Nim: Second")
    else:
        idx, rem = move
        print(f"Normal Nim: First (remove {rem} from pile {idx})")
    print("Misere Nim:", "First" if misere_nim_first_wins(piles) else "Second")
    print("Staircase Nim (1-indexed):", "First" if staircase_nim_first_wins([0] + piles) else "Second")


if __name__ == "__main__":
    main()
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

- **Inverting Normal Nim for Misère Nim blindly:** Saying "Misère Nim is just `xor_sum == 0`" fails on `[2, 2]` (where `xor_sum == 0` and Second wins by mirroring until `[2, 1] -> [0, 1]`, forcing First to take the last stone!). Always check `all(p <= 1)` first!
- **Zero-sized piles in Misère Nim:** Piles with `0` stones are empty and must **not** be counted as `1`-piles; check `all(p <= 1)` and count only `p == 1`.
- **0-indexed vs. 1-indexed Staircase Nim:** Stair `0` is the floor (coins already dead). If the problem gives coins on stairs $1 \dots n$ in a 0-indexed array `a[0..n-1]`, stair `1` is at `a[0]`, so XOR indices `0, 2, 4, ...` (or prepend `0` as in the code above)!
- **Hidden Staircase Nim in distance/gap games:** Games where tokens move leftward along a 1D strip without passing each other (e.g., Northcott's / Silver Dollar game) reduce to Staircase Nim on the gaps between consecutive tokens!

## 8. Complexity Summary

| Algorithm / Variant | Time Complexity | Space Complexity |
| :--- | :--- | :--- |
| Game DAG N/P Backward Induction | $O(V + E)$ | $O(V)$ |
| Normal Nim winner + winning move | $O(N)$ | $O(1)$ auxiliary |
| Misère Nim winner | $O(N)$ | $O(1)$ auxiliary |
| Staircase Nim winner | $O(N)$ | $O(1)$ auxiliary |
