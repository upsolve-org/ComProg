# Matrix Exponentiation and Tropical Matrix DP

When a DP has a **small state vector of size $M$** ($M \le 100$) and applies the **exact same linear (or min-plus) transition** $K$ times where $K \le 10^{18}$, iterating step-by-step takes $O(K M^2)$ and TLEs instantly. Representing one step as an $M \times M$ matrix $T$ turns $K$ transitions into $T^K$, computable in $O(M^3 \log K)$ via binary exponentiation.

---

## 1. State Design Framework: Matrix-Accelerated DP

| Component | Linear Recurrence / Walk Counting | Min-Plus Tropical Shortest $K$-Edge Path |
|---|---|---|
| **Semiring** | Standard $(+, \times) \pmod P$ | Tropical $(\min, +)$ over $\mathbb{Z} \cup \{+\infty\}$ |
| **State Vector** | Column vector $v_t \in \mathbb{Z}_P^M$ holding the $M$ DP values at step $t$ | Matrix $D^{(t)}_{u, v}$: shortest walk from $u$ to $v$ using **exact** $t$ edges |
| **Base Case** | $v_0$ from initial conditions; identity matrix $I$ has $1$ on diagonal, $0$ elsewhere | $D^{(1)} = W$ (edge weights, $+\infty$ for missing edges); tropical identity $I_\oplus$ has **$0$ on diagonal, $+\infty$ elsewhere** |
| **Transition** | $v_{t+1} = T \cdot v_t \implies v_K = T^K \cdot v_0$ | $(A \otimes B)_{i, j} = \min_{0 \le k < M} (A_{i, k} + B_{k, j}) \implies D^{(K)} = W^{\otimes K}$ |
| **Evaluation Order** | Binary exponentiation over the bits of $K$ ($O(\log K)$ matrix products) | Binary exponentiation over the bits of $K$ ($O(\log K)$ tropical products) |
| **Answer** | Specific entry of $v_K$, or $(A^K)_{s, t}$ | $D^{(K)}_{s, t}$ (or $\min_v D^{(K)}_{s, v}$) |
| **Multi-Query Speedup** | Precompute $P_b = T^{2^b}$ ($b = 0 \dots 60$); answer each query $K$ via vector-matrix products in **$O(M^2 \log K)$**! | Precompute $W^{\otimes 2^b}$; answer fixed-source queries in $O(M^2 \log K)$ |

---

## 2. Three Essential Matrix DP Models

### A. Linear Recurrences (Including Constants & Prefix Sums)
Consider $a_n = c_1 a_{n-1} + c_2 a_{n-2} + d$ along with its prefix sum $S_n = S_{n-1} + a_n$. Maintain the state vector $v_n = [a_n,\; a_{n-1},\; S_n,\; 1]^T$:
$$\begin{pmatrix} a_{n+1} \\ a_n \\ S_{n+1} \\ 1 \end{pmatrix} = \begin{pmatrix} c_1 & c_2 & 0 & d \\ 1 & 0 & 0 & 0 \\ c_1 & c_2 & 1 & d \\ 0 & 0 & 0 & 1 \end{pmatrix} \begin{pmatrix} a_n \\ a_{n-1} \\ S_n \\ 1 \end{pmatrix}$$
Adding constant `1` (or powers $n, n^2$ via binomial expansion $(n+1)^2 = n^2 + 2n + 1$) handles inhomogeneous terms and cumulative sums effortlessly!

### B. Counting Graph Walks of Exact Length $K$ (or At Most $K$)
Let $A$ be the $N \times N$ adjacency matrix of a directed multigraph, where $A_{u, v}$ is the number of edges $u \to v$. By induction on $K$:
$$(A^K)_{u, v} = \text{number of directed walks from } u \text{ to } v \text{ of exact length } K$$
- **Walks of length $\le K$:** Add a dummy sink vertex $t^*$ (or duplicate every vertex with an absorbing self-loop of weight $1$): in an $(N + 1) \times (N + 1)$ matrix, add edge $u \to t^*$ for every valid ending vertex $u$ and self-loop $t^* \to t^*$. Then $(A^{K+1})_{s, t^*}$ sums all walks of length $0 \dots K$!

### C. Min-Plus (Tropical) Matrix Multiplication for Shortest $K$-Edge Paths
Replace $(+, \times)$ with $(\min, +)$:
$$(A \otimes B)_{i, j} = \min_{0 \le k < N} \left(A_{i, k} + B_{k, j}\right)$$
Because $\min$ is associative and $+$ distributes over $\min$ ($x + \min(y, z) = \min(x + y, x + z)$), tropical matrix multiplication is associative!
- **Exact $K$ edges:** Compute $W^{\otimes K}$ starting from the tropical identity $I_\oplus$ ($0$ on diagonal, $+\infty$ off-diagonal).
- **At most $K$ edges:** Set $W_{u, u} = \min(W_{u, u}, 0)$ (a zero-cost "wait at vertex $u$" self-loop) before taking $W^{\otimes K}$.
- **Longest $K$-edge path:** Use $(\max, +)$ with $-\infty$ off-diagonal and $0$ on diagonal!

---

## 3. Worked Dry Runs

### Dry Run A: Binary Exponentiation for Fibonacci $F_6$
$T = \begin{pmatrix} 1 & 1 \\ 1 & 0 \end{pmatrix}$, binary $K = 6 = (110)_2$, starting from `res = I`, `base = T`:

| Bit of $K = 6$ | Operation on `res` | `res` Matrix | `base` After Squaring |
|---|---|---|---|
| Init | `-` | $\begin{pmatrix} 1 & 0 \\ 0 & 1 \end{pmatrix}$ | $T^1 = \begin{pmatrix} 1 & 1 \\ 1 & 0 \end{pmatrix}$ |
| Bit $0 = 0$ | skip | $\begin{pmatrix} 1 & 0 \\ 0 & 1 \end{pmatrix}$ | $T^2 = \begin{pmatrix} 2 & 1 \\ 1 & 1 \end{pmatrix}$ |
| Bit $1 = 1$ | `res = res * base` | $T^2 = \begin{pmatrix} 2 & 1 \\ 1 & 1 \end{pmatrix}$ | $T^4 = \begin{pmatrix} 5 & 3 \\ 3 & 2 \end{pmatrix}$ |
| Bit $2 = 1$ | `res = res * base` | $T^6 = \begin{pmatrix} 13 & 8 \\ 8 & 5 \end{pmatrix}$ | (done) |

Applying $T^6$ to $[F_1, F_0]^T = [1, 0]^T$ yields $[F_7, F_6]^T = [13, 8]^T$, so $F_6 = 8$.

### Dry Run B: Tropical Min-Plus Power on a 3-Node Directed Graph
Edges: $0 \to 1$ ($3$), $1 \to 2$ ($4$), $2 \to 0$ ($2$), $0 \to 2$ ($10$).

| Power | Matrix Entries $(i, j)$ | Shortest Exact-$K$ Walk $0 \to 2$ |
|---|---|---|
| $W^{\otimes 1}$ | $0 \to 1:3,\; 0 \to 2:10,\; 1 \to 2:4,\; 2 \to 0:2$ | $10$ ($0 \to 2$) |
| $W^{\otimes 2}$ | $0 \to 2 = \min(\infty, 3+4, \infty) = 7$; $1 \to 0 = 6$; $2 \to 1 = 5$ | $7$ ($0 \to 1 \to 2$) |
| $W^{\otimes 3}$ | $0 \to 0 = 9$; $0 \to 2 = \infty$; $1 \to 1 = 9$ | $+\infty$ (no 3-edge walk $0 \to 2$) |

---

## 4. Clean Python 3 / PyPy3 Implementation

```python
import sys

MOD = 1_000_000_007
INF = 4 * 10**18


def mat_mul_mod(a, b, mod=MOD):
    n = len(a)
    c = [[0] * n for _ in range(n)]
    # i-k-j loop order with zero-skip is 2-4x faster on sparse matrices
    for i in range(n):
        ai = a[i]
        ci = c[i]
        for k in range(n):
            aik = ai[k]
            if aik == 0:
                continue
            bk = b[k]
            for j in range(n):
                ci[j] = (ci[j] + aik * bk[j]) % mod
    return c


def mat_pow_mod(mat, exp, mod=MOD):
    n = len(mat)
    res = [[1 if i == j else 0 for j in range(n)] for i in range(n)]
    base = [row[:] for row in mat]
    while exp > 0:
        if exp & 1:
            res = mat_mul_mod(res, base, mod)
        exp >>= 1
        if exp > 0:
            base = mat_mul_mod(base, base, mod)
    return res


def mat_vec_mul_mod(mat, vec, mod=MOD):
    n = len(mat)
    out = [0] * n
    for i in range(n):
        s = 0
        row = mat[i]
        for j in range(n):
            s = (s + row[j] * vec[j]) % mod
        out[i] = s
    return out


def tropical_mul(a, b):
    n = len(a)
    c = [[INF] * n for _ in range(n)]
    for i in range(n):
        ai = a[i]
        ci = c[i]
        for k in range(n):
            aik = ai[k]
            if aik == INF:
                continue
            bk = b[k]
            for j in range(n):
                cand = aik + bk[j]
                if cand < ci[j]:
                    ci[j] = cand
    return c


def shortest_k_edge_paths(weight_mat, k):
    n = len(weight_mat)
    # Tropical identity: 0 on diagonal, INF off-diagonal
    res = [[0 if i == j else INF for j in range(n)] for i in range(n)]
    base = [row[:] for row in weight_mat]
    while k > 0:
        if k & 1:
            res = tropical_mul(res, base)
        k >>= 1
        if k > 0:
            base = tropical_mul(base, base)
    return res


def main():
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, m, k = data[0], data[1], data[2]
    adj = [[0] * n for _ in range(n)]
    idx = 3
    for _ in range(m):
        u, v = data[idx] - 1, data[idx + 1] - 1
        idx += 2
        adj[u][v] = (adj[u][v] + 1) % MOD
    ak = mat_pow_mod(adj, k)
    ans = sum(sum(row) for row in ak) % MOD
    sys.stdout.write(str(ans) + "\n")


if __name__ == "__main__":
    main()
```

---

## 5. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Using standard identity (`1` on diagonal, `0` off) for Tropical Min-Plus | Every entry collapses to `0` or corrupts shortest paths | Tropical identity MUST have **`0` on diagonal and `INF` off-diagonal** |
| Not guarding `aik == INF` in Tropical multiply | `INF + negative_edge` produces a huge finite number that looks reachable | Always check `if aik == INF: continue` (and `if bk[j] == INF: continue` when negative edges exist) |
| Off-by-one exponent ($K$ vs $K - 1$) | Recurrence returns $F_{K+1}$ instead of $F_K$ | Verify by hand on $K = 0, 1, 2$ before submitting |
| Recomputing $T^{K_q}$ from scratch on $Q$ queries | $O(Q M^3 \log K)$ TLE | Precompute $T^{2^0}, \dots, T^{2^{60}}$ once ($O(M^3 \log K)$) and multiply a vector per query ($O(Q M^2 \log K)$) |
| Squaring `base` one extra time when `exp == 0` | Wastes one full $O(M^3)$ multiplication | Guard `if exp > 0: base = mul(base, base)` |

| Operation | Time Complexity | Space Complexity | Practical Limits |
|---|---|---|---|
| Single Matrix Power $T^K$ | $O(M^3 \log K)$ | $O(M^2)$ | $M \le 100,\; K \le 10^{18}$ |
| $Q$ Queries via Precomputed $T^{2^b}$ | $O(M^3 \log K + Q M^2 \log K)$ | $O(M^2 \log K)$ | $M \le 100,\; Q \le 10^4$ |
| Shortest Exact-$K$-Edge Paths (Tropical) | $O(N^3 \log K)$ | $O(N^2)$ | $N \le 100,\; K \le 10^{18}$ |
