# Module 11: Advanced and Niche Techniques (Python)

Once standard data structures, DP, and graph algorithms are automatic, contest ratings above 1800 and NOI.PH medal cuts depend on three specialized pillars: **constructive problem solving**, **square-root tradeoffs (Mo's algorithm & heavy-light degree splitting)**, and **combinatorial game theory (Nim & Sprague-Grundy)**. None of these rely on heavy libraries—instead, they reward sharp invariants, clean proofs, and disciplined implementation details.

## Chapter Roadmap

| Lesson | Core Idea | Primary Use Cases | Typical Complexity |
| :--- | :--- | :--- | :--- |
| [Constructive Algorithms](constructive_algorithms.md) | Necessary invariants, zigzag interleaving, binary/Gray decomposition, induction, brute-force pattern discovery | Building arrays, permutations, graphs, or grids satisfying structural constraints | $O(N)$ or $O(N \log N)$ |
| [Mo's Algorithm and Sqrt Decomposition](mo_algorithm_and_sqrt_decomp.md) | Block partitioning ($B = \lfloor N/\sqrt{Q} \rfloor$), serpentine offline ordering, block lazy updates, heavy-light degree splitting | Offline range distinct/frequency queries, $O(\sqrt{N})$ range updates, $O(M\sqrt{M})$ triangle counting | $O(N\sqrt{Q})$ / $O(M\sqrt{M})$ |
| [Game Theory and Nim](game_theory_nim.md) | Impartial DAG backward induction, Bouton's XOR theorem, Misère Nim endgame, Staircase Nim pairing | Two-player optimal-play winner determination and winning move extraction | $O(N)$ or $O(V + E)$ |
| [Sprague-Grundy Theorem](sprague_grundy.md) | `mex` nimbers, composite game XOR decomposition, splitting moves, empirical period discovery | Multi-game combinations, take-away/splitting games, huge-limit pattern games | $O(H \cdot M)$ or $O(1)$ closed form |

## Choosing the Right Tool

- **Output asks for *any* valid object (array, permutation, matrix, graph) or `-1` if impossible:** Enter the **Constructive Playbook**. First prove necessary impossibility invariants (parity, sum, degree bounds), test $N = 1, 2, 3, 4$ with a quick brute-force checker, then look for zigzag interleaving, binary decomposition, or induction on $N$.
- **Static array with $Q \le 2 \times 10^5$ offline range queries on frequencies/modes where merging two halves is hard (so Segment Tree fails), OR graph queries sensitive to high-degree hubs:** Reach for **Mo's Algorithm** (with serpentine sorting and expand-before-shrink pointers) or **Heavy-Light Degree Splitting** ($\sqrt{2M}$ threshold).
- **Single two-player impartial game with normal or misère play:** Check whether it reduces directly to **Normal Nim**, **Misère Nim**, or **Staircase Nim**; otherwise run **N/P backward induction** on small states.
- **Multiple independent impartial games played in parallel (or a move splits one game into subgames):** Apply the **Sprague-Grundy Theorem**. Compute small Grundy values via `mex`, combine independent subgames with XOR, and inspect for periodicity when constraints reach $10^9$.

## Core Invariants to Remember

1. **Always write a checker for constructive problems.** A 15-line brute-force checker validates your constructive formula on every small $(N, K)$ and catches edge cases like $N = 1, 2, 3$ before you submit.
2. **In Mo's algorithm, ALWAYS expand before shrinking.** Running `add(--l)` and `add(++r)` before `remove(l++)` and `remove(r--)` guarantees the active window $[l, r]$ never inverts past empty and frequency counters never dip negative.
3. **Never apply Sprague-Grundy blindly to Misère play.** The XOR composition theorem $G(A + B) = G(A) \oplus G(B)$ relies on Normal Play (last move wins). Misère Nim works only because of its explicit all-ones endgame exception—general Misère games do **not** decompose by XOR.
4. **Watch Python constant factors in $O(N\sqrt{N})$ algorithms.** For Mo's algorithm or heavy-light graph algorithms in Python, avoid `dict` lookups inside the inner `add`/`remove` loop; coordinate-compress values to `[0, N)` so `freq` is a plain `list[int]`, and run on PyPy3 when available.

## Contest Checklist

- Constructive: did you verify the boundary cases ($N = 1, 2, 3$, $K = 0$, $K = \max$) and test with a local checker?
- Mo's algorithm: did you set `block = max(1, int(n / math.sqrt(q)))`, use serpentine even/odd sorting, and expand pointers before shrinking?
- Heavy-light graph splitting: did you break degree ties deterministically (`(deg[u], u) < (deg[v], v)`) so the oriented graph is a strict DAG?
- Nim / Grundy: did you check whether the problem uses Normal Play or Misère Play, and verify any conjectured Grundy period against brute force for at least $5\times$ the period length?
