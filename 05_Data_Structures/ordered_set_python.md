# Ordered Set in Python (Coordinate-Compressed BIT & Sqrt Buckets)

An **Ordered Set** (Order Statistic Tree) maintains a dynamic sorted set (or multiset) under four operations:

1. `add(x)` — insert key $x$.
2. `remove(x)` — delete key $x$.
3. `order_of_key(x)` — return the number of stored elements **strictly less than** $x$.
4. `find_by_order(k)` — return the $k$-th smallest element (0-indexed).

Python's standard library has no built-in balanced BST (no `std::set` and no GNU PBDS `tree`), and most competitive judges do not preinstall `sortedcontainers`. Instead, Python competitive programmers use two rock-solid techniques depending on whether queries are **offline** or **online**:

| Technique | Online / Offline | `add` / `remove` | `order_of_key` | `find_by_order` | Memory | Best When |
|---|---|---|---|---|---|---|
| Coordinate-Compressed BIT | Offline (keys known upfront) | $O(\log U)$ | $O(\log U)$ | $O(\log U)$ | $O(U)$ | Fastest in Python; handles $N, Q = 2 \times 10^5$ easily |
| Sqrt-Decomposed Sorted Buckets (`SortedList`) | **Fully Online** (arbitrary keys) | $O(\sqrt{N})$ worst, fast in practice | $O(\sqrt{N})$ | $O(\sqrt{N})$ | $O(N)$ | Interactive / XOR-encrypted online queries |

---

## 1. Approach 1: Coordinate-Compressed Fenwick Tree (Offline, $O(\log U)$)

Whenever all queries can be read before answering (which covers ~90% of contest problems):

1. Collect every value that will ever be inserted into a sorted deduplicated array `vals[0..U-1]`, mapping each key $x$ to a 1-based rank $r(x) \in \{1, \dots, U\}$.
2. Maintain a **Fenwick Tree (BIT)** of size $U$ where cell `rank` stores the multiplicity of `vals[rank - 1]` (0 or 1 for a set; $\ge 0$ for a multiset).
3. **Operations:**
   - `add(x)`: `bit.add(rank[x], +1)`.
   - `remove(x)`: `bit.add(rank[x], -1)`.
   - `order_of_key(x)`: even if $x$ is **not** in `vals`, `idx = bisect_left(vals, x)` equals the exact number of compressed ranks strictly less than $x$, so `bit.prefix_sum(idx)` returns the exact count of elements $< x$!
   - `find_by_order(k)` (0-indexed): use **$O(\log U)$ binary lifting on the BIT** to find the smallest 1-based rank whose prefix sum is $\ge k + 1$, then return `vals[rank - 1]`.

### Why Binary Lifting Beats `bisect` + `prefix_sum`

Binary searching the rank and calling `prefix_sum(mid)` costs $O(\log^2 U)$. Walking bits from `1 << (U.bit_length() - 1)` down to `1` reads each BIT block directly in $O(\log U)$ total time!

---

## 2. Approach 2: Online Sqrt-Decomposed Buckets (`SortedList` Pattern)

When queries are **online** (interactive or encrypted with the previous answer), you cannot coordinate-compress keys in advance. A **Sqrt-Decomposed Bucket List** (the exact architecture behind Python's famous `sortedcontainers.SortedList`) stores elements in sorted chunks (`lists`) of size roughly $B \approx \sqrt{N}$ (or $O(N^{1/3})$, practically `LOAD = 500`–`1000`), along with `maxes[b]` (the largest element in bucket `b`) and `len(lists[b])`:

- **Locating a bucket:** binary search `maxes` in $O(\log(N/B))$ using `bisect_left`.
- **Inside a bucket:** Python's C-implemented `bisect_left`, `list.insert`, and `list.pop` operate on a tiny contiguous array of $\le 2 \cdot \text{LOAD}$ elements — blazingly fast in CPython/PyPy3!
- **Splitting & Merging:**
  - When `len(lists[b]) > 2 * LOAD`, split the bucket in half (`lists[b][LOAD:]`) so no bucket ever grows beyond $O(\sqrt{N})$.
  - When a bucket becomes empty after `remove`, delete it from `lists` and `maxes`.
- **`order_of_key(x)`:** locate bucket `b` via `bisect_left(maxes, x)`, sum `len(lists[0..b-1])`, plus `bisect_left(lists[b], x)`.
- **`find_by_order(k)`:** walk bucket sizes subtracting `len(lists[b])` until `k < len(lists[b])`, then index `lists[b][k]` in $O(1)$!

*(Note: for even larger $N$, maintaining bucket lengths in a small Fenwick tree makes `order_of_key` and `find_by_order` $O(\log N)$ on the bucket index layer too.)*

---

## 3. Worked Step-by-Step Dry Run

Trace operations on a set: `add(10)`, `add(20)`, `add(5)`, `add(15)`, `order_of_key(15)`, `find_by_order(2)`, `remove(10)`, `find_by_order(1)`.

### Trace with Coordinate-Compressed BIT (`vals = [5, 10, 15, 20]`, ranks `1..4`)

| Step | Operation | Rank / Lookup | Frequency `[r1, r2, r3, r4]` | `bit[1..4]` | Result |
|---|---|---|---|---|---|
| 1 | `add(10)` | rank 2 | `[0, 1, 0, 0]` | `[0, 1, 0, 1]` | — |
| 2 | `add(20)` | rank 4 | `[0, 1, 0, 1]` | `[0, 1, 0, 2]` | — |
| 3 | `add(5)` | rank 1 | `[1, 1, 0, 1]` | `[1, 2, 0, 3]` | — |
| 4 | `add(15)` | rank 3 | `[1, 1, 1, 1]` | `[1, 2, 1, 4]` | — |
| 5 | `order_of_key(15)` | `bisect_left(vals, 15) = 2` | `prefix_sum(2) = bit[2] = 2` | `[1, 2, 1, 4]` | **`2`** (`{5, 10}`) |
| 6 | `find_by_order(2)` | target $k+1 = 3$; lift: `step=4` (`4>=3` skip), `step=2` (`2<3` take `idx=2, cur=2`), `step=1` (`2+1=3>=3` skip) $\to$ rank `3` | `vals[3 - 1] = 15` | `[1, 2, 1, 4]` | **`15`** |
| 7 | `remove(10)` | rank 2, `-1` | `[1, 0, 1, 1]` | `[1, 1, 1, 3]` | — |
| 8 | `find_by_order(1)` | target $k+1 = 2$; lift lands on rank `3` (`vals[2]`) | `{5, 15, 20}` | `[1, 1, 1, 3]` | **`15`** |

---

## 4. Implementation 1: Offline Coordinate-Compressed Ordered Set / Multiset

```python
import bisect
import sys


class OfflineOrderedSet:
    """
    Offline Order Statistic Set/Multiset via Coordinate Compression + Fenwick Tree.
    All operations run in O(log U) where U is the number of distinct inserted keys.
    """

    def __init__(self, possible_keys, allow_duplicates=False):
        self.vals = sorted(set(possible_keys))
        self.rank = {v: i + 1 for i, v in enumerate(self.vals)}
        self.u = len(self.vals)
        self.bit = [0] * (self.u + 1)
        self.freq = [0] * (self.u + 1)
        self.total = 0
        self.allow_duplicates = allow_duplicates
        self.max_step = 1 << (self.u.bit_length() - 1) if self.u > 0 else 0

    def _bit_add(self, i, delta):
        u = self.u
        bit = self.bit
        while i <= u:
            bit[i] += delta
            i += i & -i

    def _bit_sum(self, i):
        s = 0
        bit = self.bit
        while i > 0:
            s += bit[i]
            i -= i & -i
        return s

    def add(self, x):
        r = self.rank[x]
        if not self.allow_duplicates and self.freq[r] > 0:
            return
        self.freq[r] += 1
        self.total += 1
        self._bit_add(r, 1)

    def remove(self, x):
        r = self.rank.get(x)
        if r is None or self.freq[r] == 0:
            return
        self.freq[r] -= 1
        self.total -= 1
        self._bit_add(r, -1)

    def order_of_key(self, x):
        """Number of elements strictly less than x."""
        idx = bisect.bisect_left(self.vals, x)
        return self._bit_sum(idx)

    def find_by_order(self, k):
        """0-indexed k-th smallest element, or None if out of bounds."""
        if k < 0 or k >= self.total:
            return None
        target = k + 1
        idx = 0
        cur = 0
        step = self.max_step
        bit = self.bit
        u = self.u
        while step > 0:
            nxt = idx + step
            if nxt <= u and cur + bit[nxt] < target:
                idx = nxt
                cur += bit[nxt]
            step >>= 1
        return self.vals[idx]


def main():
    tokens = sys.stdin.buffer.read().split()
    if not tokens:
        return
    it = iter(tokens)
    q = int(next(it))
    ops = []
    keys = []
    for _ in range(q):
        cmd = next(it)
        arg = int(next(it))
        ops.append((cmd, arg))
        if cmd == b"add":
            keys.append(arg)

    oset = OfflineOrderedSet(keys, allow_duplicates=False)
    out = []
    for cmd, arg in ops:
        if cmd == b"add":
            oset.add(arg)
        elif cmd == b"remove":
            oset.remove(arg)
        elif cmd == b"order":
            out.append(str(oset.order_of_key(arg)))
        elif cmd == b"find":
            ans = oset.find_by_order(arg)
            out.append(str(ans) if ans is not None else "-1")
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

---

## 5. Implementation 2: Online Sqrt-Bucket Ordered Multiset (Pure Python)

Use this whenever keys arrive **online** and cannot be pre-collected.

```python
import bisect


class SqrtSortedList:
    """Online ordered multiset using sqrt-decomposed sorted buckets."""

    def __init__(self, load=512):
        self.load = load
        self.lists = []
        self.maxes = []
        self.size = 0

    def __len__(self):
        return self.size

    def add(self, x):
        self.size += 1
        if not self.lists:
            self.lists.append([x])
            self.maxes.append(x)
            return
        b = bisect.bisect_left(self.maxes, x)
        if b == len(self.lists):
            b -= 1
            self.lists[b].append(x)
            self.maxes[b] = x
        else:
            bisect.insort(self.lists[b], x)
        if len(self.lists[b]) > 2 * self.load:
            half = self.lists[b][self.load:]
            del self.lists[b][self.load:]
            self.maxes[b] = self.lists[b][-1]
            self.lists.insert(b + 1, half)
            self.maxes.insert(b + 1, half[-1])

    def remove(self, x):
        b = bisect.bisect_left(self.maxes, x)
        if b == len(self.lists):
            return False
        bucket = self.lists[b]
        i = bisect.bisect_left(bucket, x)
        if i == len(bucket) or bucket[i] != x:
            return False
        bucket.pop(i)
        self.size -= 1
        if not bucket:
            self.lists.pop(b)
            self.maxes.pop(b)
        else:
            self.maxes[b] = bucket[-1]
        return True

    def order_of_key(self, x):
        """Count of elements strictly less than x."""
        b = bisect.bisect_left(self.maxes, x)
        ans = 0
        for i in range(b):
            ans += len(self.lists[i])
        if b < len(self.lists):
            ans += bisect.bisect_left(self.lists[b], x)
        return ans

    def find_by_order(self, k):
        """0-indexed k-th smallest element, or None if out of bounds."""
        if k < 0 or k >= self.size:
            return None
        for bucket in self.lists:
            if k < len(bucket):
                return bucket[k]
            k -= len(bucket)
        return None
```

Example input for `OfflineOrderedSet`:

```text
8
add 10
add 20
add 5
add 15
order 15
find 2
remove 10
find 1
```

Example output:

```text
2
15
15
```

---

## 6. Pitfalls and Complexity Table

| Pitfall | Cause | Fix |
|---|---|---|
| Removing a non-existent key from BIT | Decrements `bit[r]` to `-1`, corrupting `find_by_order` | Track `freq[r]` and guard `if freq[r] == 0: return` |
| Adding duplicates into a set-mode BIT | Counts the same element twice in `order_of_key` | Check `if freq[r] > 0: return` when unique-set semantics are wanted |
| Querying `order_of_key(x)` for an `x` not in `rank` | `rank[x]` raises `KeyError` | Always use `bisect.bisect_left(self.vals, x)` instead of `rank[x]` |
| Calling `find_by_order(k)` when `k >= total` | Binary lifting returns out-of-range index `u` | Guard `if k < 0 or k >= self.total: return None` |
| Forgetting to update `maxes[b]` after deleting last element of bucket | Subsequent `bisect_left(maxes, x)` routes to wrong bucket | Always set `self.maxes[b] = bucket[-1]` (or pop bucket if empty) |

| Implementation | Build | `add` / `remove` | `order_of_key` | `find_by_order` | Online? |
|---|---|---|---|---|---|
| `OfflineOrderedSet` (BIT) | $O(U \log U)$ | $O(\log U)$ | $O(\log U)$ | $O(\log U)$ | Offline only |
| `SqrtSortedList` (Buckets) | $O(1)$ | $O(\sqrt{N})$ worst | $O(\sqrt{N})$ | $O(\sqrt{N})$ | Yes (Online) |
| C++20 PBDS `tree` | $O(1)$ | $O(\log N)$ | $O(\log N)$ | $O(\log N)$ | Yes (Online) |
