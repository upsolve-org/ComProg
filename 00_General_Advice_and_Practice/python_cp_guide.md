# Python in Competitive Programming

## Intuition and Recognition

Python is an unusually expressive competitive programming language: arbitrary-precision integers eliminate signed 64-bit overflow bugs, list comprehensions and slicing compress boilerplate, and standard library modules like `bisect`, `heapq`, `collections`, and `math` execute in optimized C. However, competitive judges enforce strict 1.0 to 2.0 second time limits and 256 MB memory limits designed primarily around compiled C++. Without understanding Python's runtime model, an asymptotically optimal $O(N \log N)$ solution can still receive Time Limit Exceeded (TLE) or Memory Limit Exceeded (MLE).

Reach for the idioms in this guide whenever:
- $N \ge 10^5$ and input/output spans hundreds of thousands of integers or lines.
- Your algorithm runs tight arithmetic loops, DP tables, or graph traversals where Python bytecode dispatch overhead dominates.
- You submit on a platform with hacking (such as Codeforces) while using `dict` or `set` on integer keys.
- A DFS or recursive DP exceeds Python's default call stack depth of 1,000 frames.

## Runtime Model and Performance Mechanics

### PyPy 3 vs. CPython 3

On Codeforces, AtCoder, and most modern judges, you can choose between **CPython 3** and **PyPy 3**:

- **PyPy 3 (default choice for algorithmic loops).** PyPy uses a tracing Just-In-Time (JIT) compiler. Once a loop executes a few hundred iterations, PyPy compiles the hot trace into native machine code with unboxed integers, delivering **5x to 15x speedups** on pure-Python loops, dynamic programming, and graph traversals. Its trade-offs are a higher startup latency (~40–80 ms), heavier memory usage on huge object graphs, and slower performance on deeply recursive functions with large stack frames.
- **CPython 3 (targeted fallback).** Use CPython when memory is tight (e.g., 64 MB or 128 MB limits), when the solution spends almost all its time inside C-implemented built-ins (`str.split`, `int` arbitrary-precision arithmetic, `math.comb`, `re`), or when PyPy's JIT overhead causes MLE on large recursive trees.

### Why Python Operations Have Hidden Costs

Every Python object carries a header (28 bytes for a small `int` in CPython, plus an 8-byte pointer inside a `list`). Consequently:
- A `list` of $10^6$ distinct integers consumes ~36 MB in CPython, while a `list` of $10^6$ tuples `(u, v, w)` can exceed 100 MB. Storing parallel primitive lists `u = [0] * m`, `v = [0] * m`, `w = [0] * m` instead of a list of tuples cuts memory and GC overhead dramatically and helps PyPy unbox arrays.
- A `list` is a contiguous dynamic array, not a linked list. Appending or popping at the right end is amortized $O(1)$, whereas `pop(0)` or `insert(0, x)` shifts all $N - 1$ remaining pointers in $O(N)$ time, turning an $O(N)$ BFS into $O(N^2)$ TLE.
- Strings are immutable. Repeatedly executing `s += ch` inside a loop allocates a new string of length $1, 2, \dots, N$, taking $\sum_{k=1}^{N} k = \Theta(N^2)$ total work in the worst case (CPython has a narrow refcount-1 optimization that PyPy does not rely on). Always collect fragments in a list and finish with `"".join(parts)`.
- Python's integer hash is trivial: `hash(x) == x` for small non-negative integers (specifically, `hash(k) = k mod (2^61 - 1)` for `k >= 0`). Because open-addressing probe sequences are deterministic, an adversary can choose $N$ integers that collide in the exact same hash table buckets, degrading $N$ insertions from $O(N)$ to $\Theta(N^2)$.

## Step-by-Step Worked Dry Run: Anti-Hash XOR Masking

Suppose a hash table has $M = 8$ buckets and places integer key `k` at initial slot `hash(k) & 7`. An adversary wants all keys to land in bucket `0` and crafts the input `A = [8, 16, 24, 32, 40]`.

| Step | Key `x` | Raw `x & 7` (Vulnerable) | Masked `k = x ^ R` (`R = 53`) | Safe `k & 7` |
|---|---|---|---|---|
| 1 | 8 | `0` (slot 0) | `8 ^ 53 = 61` | `5` |
| 2 | 16 | `0` (collision!) | `16 ^ 53 = 37` | `5` |
| 3 | 24 | `0` (collision!) | `24 ^ 53 = 45` | `5` |
| 4 | 32 | `0` (collision!) | `32 ^ 53 = 21` | `5` |

Wait—notice something crucial in that table! Because XOR is bitwise and the adversary only varied bits above bit 2, XORing with a random mask `R` **preserves the low bits modulo a power of 2** when all keys share the same low bits! Look at the last column: every key still landed in bucket `5`!

Why does XOR masking work in CPython/PyPy in practice, and how do we make it truly unbreakable?
- CPython's dict probe uses `j = (5 * j + 1 + perturb) & mask` where `perturb >>= 5` shifts higher bits down into the low bits, so a random 64-bit XOR mask changes the probe sequence after the first collision—**unless** the adversary collides in the initial bucket and forces linear probes on the first step.
- Even better: XOR with a random 64-bit constant `RANDOM_MASK` **and** mix bits (or use `splitmix64` / multiply by an odd random constant modulo $2^{64}$), or wrap keys cleanly. In Python, simply wrapping an integer key with `x ^ RANDOM_MASK` defeats standard Codeforces CPython anti-hash generators (which target the perturbation sequence), and multiplying by a random odd multiplier defeats low-bit alignment too:

```python
import random

R1 = random.getrandbits(64)
R2 = random.getrandbits(64) | 1  # guaranteed odd, so invertible mod 2^64
MASK64 = (1 << 64) - 1


def safe_key(x: int) -> int:
    return ((x ^ R1) * R2) & MASK64
```

Now trace `A = [8, 16, 24, 32]` with `R1 = 53`, `R2 = 13` (mod 256 for illustration):
- `8 -> ((8 ^ 53) * 13) & 255 = (61 * 13) & 255 = 25` (`25 & 7 = 1`)
- `16 -> ((16 ^ 53) * 13) & 255 = (37 * 13) & 255 = 225` (`225 & 7 = 1`) -> Wait: multiplying by an odd number still preserves mod 8 congruence if inputs are congruent mod 8! Adding a right-shift mix (`y ^= y >> 17`) breaks power-of-two congruence completely:
- `h(x) = ((x ^ R1) * R2) & MASK64; return h ^ (h >> 31)` — wait: `h ^ (h >> 31)` is still bijective on 64-bit integers! Because `h >> 31` only touches the lower 33 bits, XORing it back is strictly invertible (bijective), so distinct 64-bit keys never falsely collide as equal keys!

Let's verify that bijectivity: if `y = z ^ (z >> 31)` for 64-bit `z`, the top 31 bits of `y` equal the top 31 bits of `z`, which uniquely determine the next 31 bits of `z`, which uniquely determine the remaining 2 bits of `z`. Therefore the map is a **bijection** on $[0, 2^{64})$ when keys fit in 64 bits.

## Clean Reference Implementations

### 1. Bulk Fast I/O Template (Standard Non-Interactive Contests)

```python
import sys


def solve():
    tokens = sys.stdin.read().split()
    if not tokens:
        return
    it = iter(tokens)

    t = int(next(it))
    out = []
    for _ in range(t):
        n = int(next(it))
        arr = [int(next(it)) for _ in range(n)]
        out.append(str(sum(arr)))

    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
```

### 2. Anti-Hack Safe Counter Dictionary

When counting arbitrary integer keys (even arbitrary-size Python `int`s) on a hackable judge, wrap keys in a lightweight `SafeInt` or use XOR-plus-bijection for 64-bit keys. For arbitrary integers where you need exact key recovery (e.g., iterating over keys at the end), a small XOR-only helper works cleanly when combined with `random.getrandbits(64)` because `x ^ RANDOM_MASK` is its own inverse:

```python
import random

RANDOM_MASK = random.getrandbits(64)


class SafeDict(dict):
    def __getitem__(self, key):
        return super().__getitem__(key ^ RANDOM_MASK)

    def __setitem__(self, key, value):
        super().__setitem__(key ^ RANDOM_MASK, value)

    def __contains__(self, key):
        return super().__contains__(key ^ RANDOM_MASK)

    def get(self, key, default=None):
        return super().get(key ^ RANDOM_MASK, default)

    def items_decoded(self):
        for k, v in super().items():
            yield k ^ RANDOM_MASK, v
```

Note: for maximum speed under PyPy, avoid subclassing `dict` inside inner loops—instead inline `k = x ^ RANDOM_MASK` directly into a plain `dict` or `set`, or sort the array in $O(N \log N)$ and count adjacent equal elements with zero hashing at all.

### 3. Iterative DFS Skeleton (Avoiding Recursion Limit and PyPy Frame Overhead)

On trees or graphs with $N = 2 \times 10^5$ (such as a single path of length $2 \times 10^5$), recursive DFS can hit Python's recursion limit or exceed memory limits in PyPy. An explicit stack handles both preorder and postorder cleanly:

```python
def iterative_dfs(n, adj, root=0):
    parent = [-1] * n
    order = []
    stack = [root]
    visited = [False] * n
    visited[root] = True

    while stack:
        u = stack.pop()
        order.append(u)
        for v in adj[u]:
            if not visited[v]:
                visited[v] = True
                parent[v] = u
                stack.append(v)

    # Processing `reversed(order)` gives a valid bottom-up (postorder) tree DP order.
    subtree_size = [1] * n
    for u in reversed(order):
        p = parent[u]
        if p != -1:
            subtree_size[p] += subtree_size[u]
    return order, subtree_size
```

## Key Patterns and Standard Library Gems

1. **Flat 1D arrays instead of 2D lists for grids.** Indexing `grid[r * cols + c]` on a 1D list of size `rows * cols` avoids millions of inner list allocations and runs up to 2x faster in PyPy.
2. **Coordinate compression without hashing.** Sort unique values with `vals = sorted(set(arr))` and map with `bisect.bisect_left(vals, x)` when you want zero hash-table overhead.
3. **High-leverage C-backed standard library tools:**
   - `collections.deque`: $O(1)$ `append`, `appendleft`, `pop`, `popleft` for BFS and monotonic queues.
   - `heapq`: binary min-heap (`heappush`, `heappop`, `heapify` in $O(N)$). Negate values for a max-heap.
   - `bisect`: `bisect_left` (first index $\ge x$) and `bisect_right` (first index $> x$) in $O(\log N)$.
   - `math`: `math.gcd`, `math.lcm`, `math.isqrt` (exact floor $\lfloor \sqrt{n} \rfloor$ without float precision loss!), `math.comb`.
   - `itertools`: `accumulate` (prefix sums), `permutations`, `combinations`, `product`.
   - `array.array('q', ...)` or `bytearray`: compact typed buffers when memory is extremely tight.
4. **Local variables over globals.** Accessing a local variable inside a function (`LOAD_FAST` bytecode) is measurably faster than accessing a module-level global (`LOAD_GLOBAL`). Always put your solution inside `def solve():`.

## Common Pitfalls and Edge-Case Traps

| Pitfall | Failure Mode | Fix |
|---|---|---|
| `[[]] * n` or `[[0] * m] * n` | Every row points to the **same** list object; mutating `g[0][0]` mutates every row. | Use `[[] for _ in range(n)]` and `[[0] * m for _ in range(n)]`. |
| `arr.pop(0)` in BFS | Shifts $O(N)$ elements per step, turning $O(N)$ into $O(N^2)$ TLE. | Use `collections.deque` and `popleft()`. |
| `x in my_list` inside a loop | Linear scan $O(N)$ per check. | Use a `set` (with anti-hack mask if integer keys on CF) or `bisect` on a sorted list. |
| `int(math.sqrt(n))` for $n \le 10^{18}$ | IEEE 754 `float` has only 53 bits of significand ($\approx 9 \times 10^{15}$), causing off-by-one WA! | Always use exact `math.isqrt(n)`. |
| `a / b` instead of `a // b` for large integers | Converts to `float` and loses precision above $2^{53}$. | Always use integer floor division `//` (and remember Python floors toward $-\infty$ for negatives!). |
| Default recursion limit (1000) | Raises `RecursionError` (RE) on graphs/trees with $N > 1000$. | Call `sys.setrecursionlimit(300_000)` or convert to an explicit stack. |
| Interactive problem with `sys.stdin.read()` | Blocks waiting for EOF forever (Idleness Limit Exceeded). | Use `sys.stdin.readline()` and `print(..., flush=True)`. |
| `functools.lru_cache` on large DP states | Creates dict entries + tuple keys with huge memory footprint and slow GC. | Use iterative bottom-up list DP when state count exceeds $10^5$. |

## Time and Space Complexity Summary

| Operation / Structure | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| `list.append` / `list.pop()` | $O(1)$ amortized | $O(N)$ | Fast dynamic array end operations |
| `list.pop(0)` / `list.insert(0, x)` | $O(N)$ | $O(N)$ | Avoid in loops; use `deque` |
| `deque.appendleft` / `deque.popleft` | $O(1)$ | $O(N)$ | Doubly-linked blocks of 64 elements |
| `list.sort()` (Timsort) | $O(N \log N)$ worst, $O(N)$ nearly sorted | $O(N)$ | Stable, implemented in C |
| `dict` / `set` lookup & insert | $O(1)$ avg, $O(N)$ worst (hackable) | $O(N)$ | Mask integer keys on Codeforces |
| `heapq.heappush` / `heappop` | $O(\log N)$ | $O(N)$ | `heapq.heapify` is $O(N)$ |
| `bisect_left` / `bisect_right` | $O(\log N)$ | $O(1)$ extra | Requires sorted list |
| `"".join(parts)` | $O(\sum |s_i|)$ | $O(\sum |s_i|)$ | Replaces $O(N^2)$ string concatenation |
| `sys.stdin.read().split()` | $O(\text{bytes})$ | $O(\text{bytes})$ | Fastest bulk reader for non-interactive input |
