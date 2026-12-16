# Module 11: Advanced and Niche Techniques (C++20)

Beyond standard data structures, DP, and graph algorithms, Gold-medal NOI.PH and Codeforces Div. 1/2 problems rely on three distinct pillars: **constructive problem solving**, **square-root tradeoffs (Mo's algorithm, lazy blocks, and heavy-light degree splitting)**, and **combinatorial game theory (Nim & Sprague-Grundy)**. In C++20, square-root methods easily process $2 \times 10^5$ queries in under a second when written with cache-friendly arrays and serpentine ordering.

## Chapter Roadmap

| Lesson | Core Idea | Primary Use Cases | Typical Complexity |
| :--- | :--- | :--- | :--- |
| [Constructive Algorithms](constructive_algorithms.md) | Necessary invariants, zigzag interleaving, binary/Gray code decomposition, induction, brute-force validators | Constructing permutations, partitions, matrices, or graphs meeting exact invariants | $O(N)$ or $O(N \log N)$ |
| [Mo's Algorithm and Sqrt Decomposition](mo_algorithm_and_sqrt_decomp.md) | Block size $B = \lfloor N/\sqrt{Q} \rfloor$, serpentine comparator, expand-before-shrink pointers, lazy blocks, heavy-light DAG orientation | Offline distinct/frequency range queries, $O(\sqrt{N})$ range add/sum, $O(M\sqrt{M})$ triangle counting | $O(N\sqrt{Q})$ / $O(M\sqrt{M})$ |
| [Game Theory and Nim](game_theory_nim.md) | Game DAG backward induction (N/P), Bouton's Theorem proof, Misère Nim endgame, Staircase Nim pairing | Exact winner determination and winning move extraction for impartial games | $O(N)$ or $O(V + E)$ |
| [Sprague-Grundy Theorem](sprague_grundy.md) | `mex` nimbers, composite game XOR decomposition, splitting moves, empirical period discovery | Multi-game parallel sums, splitting/take-away games, huge-limit periodic games | $O(H \cdot M)$ or $O(1)$ closed form |

## Choosing the Right Tool

- **Problem asks to construct *any* valid object or print `-1`:** Follow the **Constructive Playbook**: establish impossibility invariants (parity, sum, degree, extremal bounds), test $N = 1, 2, 3, 4$ with a tiny local checker, then look for extreme/zigzag interleaving, binary decomposition, or modulo-block induction.
- **Static offline range queries with non-mergeable aggregates (distinct count, mode, sum of `freq[x]^2`), OR online $O(\sqrt{N})$ range updates, OR degree-sensitive graph enumeration:** Use **Mo's Algorithm** (with coordinate compression, serpentine comparator, and expand-before-shrink pointers), **Lazy Sqrt Decomposition**, or **Heavy-Light Vertex Orientation**.
- **Single impartial normal/misère game:** Check **Normal Nim**, **Misère Nim**, or **Staircase Nim** first; otherwise compute N/P states via reverse topological DP.
- **Disjunctive sum of independent games or moves that split a state into subgames:** Apply the **Sprague-Grundy Theorem** ($G(A + B) = G(A) \oplus G(B)$) with a timestamp `seen` array for $O(\text{deg})$ `mex` and experimental period detection when constraints exceed $10^6$.

## C++20 Engineering Invariants

1. **Coordinate-compress before Mo's algorithm:** Never use `unordered_map` inside `add`/`remove`—an array `vector<int> freq(m, 0)` after `ranges::sort` + `unique` + `lower_bound` is 10x faster and cannot be hacked.
2. **Enforce expand-before-shrink pointer ordering:** Always run `while (l > ql) add(--l);` and `while (r < qr) add(++r);` **before** `while (l < ql) remove(l++);` and `while (r > qr) remove(r--);` so the active window never inverts and `freq` never goes negative.
3. **Use `int64_t` (`long long`) for XOR and sums:** Pile sizes in Nim and range sums in Lazy Sqrt Decomposition routinely reach $10^9$–$10^{18}$; using 32-bit `int` silently overflows.
4. **Use a timestamp array for `mex` instead of `std::set`:** Computing `mex` across $d$ transitions with `vector<int> seen(d + 2, -1)` and `seen[v] = state_id` runs in $O(d)$ with zero heap allocations per state.

## Contest Checklist

- Constructive: did you write a local verifier testing every small $(N, K)$ including $N = 1, 2, 3$?
- Mo's algorithm: did you initialize `l = 0, r = -1`, pick `block = max(1, (int)(n / sqrt(q)))`, use even/odd serpentine sorting, and expand before shrinking?
- Heavy-light triangle counting: did you orient edges strictly by `tie(deg[u], u) < tie(deg[v], v)` so every vertex has out-degree $\le \sqrt{2M}$?
- Nim / Grundy: did you check Normal Play vs Misère Play, and verify any conjectured Grundy period across a full window of length $\max(\text{moves})$?
