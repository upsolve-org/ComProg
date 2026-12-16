# Matrix Exponentiation and Tropical Matrix DP

Whenever a DP maintains a compact state vector of size $M$ ($M \le 100$) and repeats an identical linear or $(\min, +)$ transition $K$ times ($K \le 10^{18}$), step-by-step DP ($O(K M^2)$) is impossible. Encoding one transition step as an $M \times M$ matrix $T$ lets binary exponentiation jump straight to step $K$ in $O(M^3 \log K)$ time.

---

## 1. State Design Framework: Matrix-Accelerated DP

| Component | Linear Recurrence / Graph Walks | Tropical Min-Plus Shortest $K$-Edge Paths |
|---|---|---|
| **Semiring** | Standard $(+, \times) \pmod P$ | Tropical $(\min, +)$ on $\mathbb{Z} \cup \{+\infty\}$ |
| **State** | Column vector $v_t \in \mathbb{Z}_P^M$ at step $t$ | Matrix $D^{(t)}_{u, v}$: shortest exact-$t$-edge walk $u \to v$ |
| **Base Case** | $v_0$; standard identity $I$ ($1$ diagonal, $0$ off) | $D^{(1)} = W$; tropical identity $I_\oplus$ (**$0$ diagonal, `INF` off**) |
| **Transition** | $v_K = T^K \cdot v_0$ | $(A \otimes B)_{i, j} = \min_{0 \le k < M}(A_{i, k} + B_{k, j}) \implies D^{(K)} = W^{\otimes K}$ |
| **Evaluation Order** | Binary exponentiation over bits of $K$ | Binary exponentiation over bits of $K$ |
| **Answer** | Target coordinate of $v_K$, or $(A^K)_{s, t}$ | $D^{(K)}_{s, t}$ |
| **Multi-Query Speedup** | Precompute $P_b = T^{2^b}$; answer each query with vector-matrix multiplies in **$O(M^2 \log K)$** | Precompute $W^{\otimes 2^b}$; vector-matrix min-plus per query in $O(M^2 \log K)$ |

---

## 2. Three Essential Matrix DP Models

### A. Linear Recurrences with Constants and Prefix Sums
For $a_n = c_1 a_{n-1} + c_2 a_{n-2} + d$ and running sum $S_n = S_{n-1} + a_n$, stack $v_n = [a_n,\; a_{n-1},\; S_n,\; 1]^T$:
$$\begin{pmatrix} a_{n+1} \\ a_n \\ S_{n+1} \\ 1 \end{pmatrix} = \begin{pmatrix} c_1 & c_2 & 0 & d \\ 1 & 0 & 0 & 0 \\ c_1 & c_2 & 1 & d \\ 0 & 0 & 0 & 1 \end{pmatrix} \begin{pmatrix} a_n \\ a_{n-1} \\ S_n \\ 1 \end{pmatrix}$$
Polynomial inhomogeneous terms ($n, n^2$) fit the exact same template by storing $[1, n, n^2]^T$ and expanding $(n+1)^k$.

### B. Counting Exact-$K$-Edge Walks
If $A_{u, v}$ is the number of directed edges $u \to v$, then $(A^K)_{u, v}$ equals the number of directed walks of length **exactly $K$** from $u$ to $v$. To count walks of length **at most $K$**, add an absorbing sink vertex $t^*$ with self-loop $t^* \to t^*$ and an edge $u \to t^*$ from every valid terminal vertex; then $(A^{K+1})_{s, t^*}$ sums all lengths $0 \dots K$.

### C. Min-Plus (Tropical) Matrix Power for Shortest $K$-Edge Paths
Because $\min$ is associative and $+$ distributes over $\min$, tropical multiplication $(A \otimes B)_{i, j} = \min_k (A_{i, k} + B_{k, j})$ supports binary exponentiation:
- **Exact $K$ edges:** $W^{\otimes K}$ starting from $I_\oplus$ (`0` on diagonal, `INF` off-diagonal).
- **At most $K$ edges:** Set `W[u][u] = min(W[u][u], 0LL)` before exponentiating.
- **Cache-Optimal Inner Loop:** Always nest loops `i - k - j` and skip `a[i][k] == 0` (modular) or `a[i][k] == INF` (tropical). In C++, `i-k-j` keeps both `b[k][j]` and `c[i][j]` sequential in L1 cache, speeding up $M = 200$ by 5--10x!

---

## 3. Worked Dry Runs

### Dry Run A: Fibonacci Matrix $T^6$
$T = \begin{pmatrix} 1 & 1 \\ 1 & 0 \end{pmatrix}$, $K = 6 = (110)_2$:

| Bit | Update to `res` | `res` | `base` After Squaring |
|---|---|---|---|
| Init | `-` | $\begin{pmatrix} 1 & 0 \\ 0 & 1 \end{pmatrix}$ | $T^1 = \begin{pmatrix} 1 & 1 \\ 1 & 0 \end{pmatrix}$ |
| $b=0$ ($0$) | skip | $\begin{pmatrix} 1 & 0 \\ 0 & 1 \end{pmatrix}$ | $T^2 = \begin{pmatrix} 2 & 1 \\ 1 & 1 \end{pmatrix}$ |
| $b=1$ ($1$) | `res *= base` | $T^2 = \begin{pmatrix} 2 & 1 \\ 1 & 1 \end{pmatrix}$ | $T^4 = \begin{pmatrix} 5 & 3 \\ 3 & 2 \end{pmatrix}$ |
| $b=2$ ($1$) | `res *= base` | $T^6 = \begin{pmatrix} 13 & 8 \\ 8 & 5 \end{pmatrix}$ | done |

$T^6 [1, 0]^T = [13, 8]^T \implies F_6 = 8$.

### Dry Run B: Tropical Min-Plus Power on a 3-Node Directed Graph
Edges: $0 \to 1$ ($3$), $1 \to 2$ ($4$), $2 \to 0$ ($2$), $0 \to 2$ ($10$).

| Power | Key Entries | Shortest Exact-$K$ Walk $0 \to 2$ |
|---|---|---|
| $W^{\otimes 1}$ | $0 \to 1:3,\; 0 \to 2:10,\; 1 \to 2:4,\; 2 \to 0:2$ | $10$ |
| $W^{\otimes 2}$ | $0 \to 2 = 3+4 = 7,\; 1 \to 0 = 6,\; 2 \to 1 = 5$ | $7$ ($0 \to 1 \to 2$) |
| $W^{\otimes 3}$ | $0 \to 0 = 9,\; 0 \to 2 = \infty,\; 1 \to 1 = 9$ | $+\infty$ (impossible) |

---

## 4. Clean C++20 Implementations

### A. Modular Matrix Exponentiation (Exact-$K$-Length Graph Walks & Linear Recurrences)

```cpp
#include <bits/stdc++.h>
using namespace std;

constexpr long long MOD = 1'000'000'007;

struct Mat {
    int n;
    vector<long long> a;
    Mat(int n = 0, long long diag = 0) : n(n), a(n * n, 0) {
        for (int i = 0; i < n; i++) a[i * n + i] = diag % MOD;
    }
    long long& at(int r, int c) { return a[r * n + c]; }
    long long at(int r, int c) const { return a[r * n + c]; }
};

Mat mul_mod(const Mat& x, const Mat& y) {
    int n = x.n;
    Mat z(n, 0);
    for (int i = 0; i < n; i++) {
        for (int k = 0; k < n; k++) {
            long long xik = x.at(i, k);
            if (!xik) continue;
            for (int j = 0; j < n; j++) {
                // Use __int128 or reduce immediately; here xik, ykj < 1e9 so product < 1e18
                z.at(i, j) = (z.at(i, j) + xik * y.at(k, j)) % MOD;
            }
        }
    }
    return z;
}

Mat pow_mod(Mat base, long long exp) {
    Mat res(base.n, 1);
    while (exp > 0) {
        if (exp & 1) res = mul_mod(res, base);
        exp >>= 1;
        if (exp > 0) base = mul_mod(base, base);
    }
    return res;
}

int main() {
    int n, m;
    long long k;
    if (!(cin >> n >> m >> k)) return 0;
    Mat adj(n, 0);
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        --u; --v;
        adj.at(u, v) = (adj.at(u, v) + 1) % MOD;
    }
    Mat ak = pow_mod(adj, k);
    long long total = 0;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            total = (total + ak.at(i, j)) % MOD;
    cout << total << '\n';
}
```

### B. Tropical Min-Plus Matrix Power (Shortest Exact-$K$-Edge Path)

```cpp
#include <bits/stdc++.h>
using namespace std;

constexpr long long INF = 4'000'000'000'000'000'000LL;

struct TropMat {
    int n;
    vector<long long> a;
    TropMat(int n = 0, bool identity = false) : n(n), a(n * n, INF) {
        if (identity) {
            for (int i = 0; i < n; i++) a[i * n + i] = 0;
        }
    }
    long long& at(int r, int c) { return a[r * n + c]; }
    long long at(int r, int c) const { return a[r * n + c]; }
};

TropMat mul_tropical(const TropMat& x, const TropMat& y) {
    int n = x.n;
    TropMat z(n, false);
    for (int i = 0; i < n; i++) {
        for (int k = 0; k < n; k++) {
            long long xik = x.at(i, k);
            if (xik == INF) continue;
            for (int j = 0; j < n; j++) {
                long long ykj = y.at(k, j);
                if (ykj == INF) continue;
                long long cand = xik + ykj;
                if (cand < z.at(i, j)) z.at(i, j) = cand;
            }
        }
    }
    return z;
}

TropMat pow_tropical(TropMat base, long long exp) {
    TropMat res(base.n, true);
    while (exp > 0) {
        if (exp & 1) res = mul_tropical(res, base);
        exp >>= 1;
        if (exp > 0) base = mul_tropical(base, base);
    }
    return res;
}

int main() {
    int n, m;
    long long k;
    if (!(cin >> n >> m >> k)) return 0;
    TropMat w(n, false);
    for (int i = 0; i < m; i++) {
        int u, v;
        long long c;
        cin >> u >> v >> c;
        --u; --v;
        w.at(u, v) = min(w.at(u, v), c);
    }
    TropMat ans = pow_tropical(w, k);
    long long best = ans.at(0, n - 1);
    if (best == INF) cout << -1 << '\n';
    else cout << best << '\n';
}
```

---

## 5. Pitfalls & Complexity Table

| Pitfall | Symptom | Fix |
|---|---|---|
| Overflowing `a * b` before `% MOD` | `long long` holds $9.2 \times 10^{18}$, so delaying `% MOD` past $9$ products of $10^9 \times 10^9$ overflows! | Reduce `% MOD` every iteration (or accumulate in `__int128` and reduce once per `j`) |
| Wrong tropical identity matrix (`1` diag, `0` off) | Returns `0` for every unreachable pair | Tropical identity MUST have **`0` on diagonal and `INF` off-diagonal** |
| Missing `if (xik == INF) continue;` or `if (ykj == INF) continue;` | `INF + INF` overflows signed `long long`, or `INF + negative_weight < INF` creates fake paths | Guard **both** `xik == INF` and `ykj == INF` |
| Poor `i-j-k` cache locality | $M = 200$ TLEs due to column-striding cache misses | Use flat 1D vector with **`i - k - j`** loop ordering |
| Parallel edges overwritten instead of summed / minimized | Drops multi-edges in graph walk counting or keeps worse edge in shortest path | Use `+= 1` for counting and `min(w, c)` for shortest paths |

| Operation | Time Complexity | Space Complexity | Practical Limits |
|---|---|---|---|
| Matrix Power $T^K$ | $O(M^3 \log K)$ | $O(M^2)$ | $M \le 150,\; K \le 10^{18}$ |
| $Q$ Queries via Precomputed $T^{2^b}$ | $O(M^3 \log K + Q M^2 \log K)$ | $O(M^2 \log K)$ | $M \le 150,\; Q \le 10^5$ |
| Tropical Min-Plus Power | $O(N^3 \log K)$ | $O(N^2)$ | $N \le 150,\; K \le 10^{18}$ |
