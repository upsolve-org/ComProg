# Fast I/O and Submission Templates in C++20

## Intuition and Recognition

Most competitive programming problems read $N \le 2 \times 10^5$ integers and print a single answer or a short array. For these problems, plain `cin` and `cout` with `'\n'` already run well inside a 1.0–2.0 second time limit. However, when a problem reads $10^6$ or more integers—or alternates between reading a query and printing an answer $2 \times 10^5$ times—default C++ stream synchronization and automatic flushing can turn an optimal $O(N)$ algorithm into Time Limit Exceeded (TLE).

Reach for fast I/O techniques whenever:
- Total input integers exceed $\approx 5 \times 10^5$, or output lines exceed $\approx 10^5$.
- Your loop interleaves `cin >> ...` and `cout << ...` inside a `while (q--)` query loop with $q \ge 10^5$.
- You are solving an **interactive** problem, where you must understand stream flushing so you flush *only* when required.

## Stream Architecture: Why Default `cin`/`cout` Can Stall

By default, C++ standard streams enforce two safety guarantees inherited from C interoperability:

1. **C/C++ stream synchronization (`sync_with_stdio(true)`).** Every character read from `cin` or written to `cout` stays synchronized with C's `stdin`/`stdout` buffers (`scanf`/`printf`), disabling large internal C++ block buffering and adding per-character overhead.
2. **Stream tying (`cin.tie(&cout)`).** `cin` is tied to `cout` by default. Before **every** input operation `cin >> x`, the runtime automatically flushes `cout`! If you read a query and print its answer $2 \times 10^5$ times inside a loop, `cin` forces $2 \times 10^5$ separate operating-system `write()` syscalls even though you carefully wrote `'\n'` instead of `endl`!

Untying the streams with:
```cpp
ios::sync_with_stdio(false);
cin.tie(nullptr);
```
eliminates both bottlenecks: `cin` and `cout` use large independent internal buffers (typically 4–8 KB), reducing $2 \times 10^5$ syscalls down to a few dozen block reads/writes.

| I/O Pattern | Syscalls for $Q = 2 \times 10^5$ Read/Print Pairs | Typical Time ($10^6$ ints) | Safe to Mix with `scanf`/`printf`? |
|---|---|---|---|
| Default `cin` / `cout << endl` | $\ge 2 \times 10^5$ flushes | ~1.5 – 3.0 s (TLE risk) | Yes |
| Default `cin` / `cout << '\n'` (interleaved) | $2 \times 10^5$ flushes (via `cin.tie`) | ~0.6 – 1.2 s | Yes |
| `sync_with_stdio(false)` + `cin.tie(nullptr)` + `'\n'` | $\approx 50$ block writes | ~0.08 – 0.15 s | **No** (UB / out-of-order!) |
| `scanf` / `printf` | $\approx 50$ block writes | ~0.12 – 0.20 s | Yes (C streams only) |
| Custom `fread` / bulk buffer integer parser | $\approx 20$ block reads | ~0.02 – 0.05 s | No |

## Step-by-Step Worked Dry Run: Tracing Interleaved Query Flushes

Suppose a program answers $Q = 3$ range queries using a `while (q--)` loop:

```cpp
while (q--) {
    int l, r;
    cin >> l >> r;
    cout << pre[r] - pre[l - 1] << '\n';
}
```

Trace what happens to the output buffer **with default tied streams** vs. **with `cin.tie(nullptr)`**:

| Step | Statement Executed | Default (`cin.tie(&cout)`) | Untied (`cin.tie(nullptr)`) |
|---|---|---|---|
| 1 | `cin >> l >> r` (query 1) | Checks `cout` buffer (empty) -> reads `l, r` | Reads `l, r` from `cin` buffer |
| 2 | `cout << ans1 << '\n'` | Appends `"6\n"` to `cout` buffer | Appends `"6\n"` to `cout` buffer |
| 3 | `cin >> l >> r` (query 2) | **Flushes `"6\n"` via OS syscall!** Then reads `l, r` | Does NOT flush; reads `l, r` directly |
| 4 | `cout << ans2 << '\n'` | Appends `"9\n"` to `cout` buffer | Appends `"9\n"` to `cout` buffer |
| 5 | `cin >> l >> r` (query 3) | **Flushes `"9\n"` via OS syscall!** Then reads `l, r` | Does NOT flush; reads `l, r` directly |
| 6 | `cout << ans3 << '\n'` + exit | Flushes `"15\n"` at program exit (3 syscalls total) | Flushes `"6\n9\n15\n"` in **1** syscall at exit |

For $Q = 3$, the difference is invisible. For $Q = 2 \times 10^5$, tied streams trigger $200{,}000$ OS flushes while untied streams trigger roughly 20.

## Clean Reference Implementations

### 1. Plain Starter Template (Default for Most Problems)

For standard problems where total input/output stays below a few hundred thousand numbers and queries are not heavily interleaved, plain `cin` and `cout` with `'\n'` is clean, readable, and fast enough:

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (auto& x : a) cin >> x;
    cout << accumulate(a.begin(), a.end(), 0LL) << '\n';
}
```

### 2. High-Volume Contest Template (Untied Streams)

Use these two lines at the very top of `main()` whenever a problem has massive I/O ($N, Q \ge 5 \times 10^5$) or interleaved query-read/answer-write loops:

```cpp
#include <bits/stdc++.h>
using namespace std;

void solve() {
    int n, q;
    cin >> n >> q;
    vector<long long> pre(n + 1, 0);
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        pre[i] = pre[i - 1] + x;
    }
    while (q--) {
        int l, r;
        cin >> l >> r;
        cout << pre[r] - pre[l - 1] << '\n';
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int t;
    cin >> t;
    while (t--) solve();
}
```

### 3. Single-Buffer Output Builder (`string::reserve`)

When outputting millions of integers, assembling output in a pre-reserved `string` (or writing straight to untied `cout`) avoids repeated allocations and flushes:

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;
    string out;
    out.reserve((size_t)n * 12);

    for (int i = 1; i <= n; i++) {
        int x;
        cin >> x;
        out += to_string(x);
        out += (i == n ? '\n' : ' ');
    }
    cout << out;
}
```

### 4. Interactive Problem Template (Explicit Flush)

In interactive problems, you **must** flush every query before reading the judge's response, otherwise both programs wait for each other forever (Idleness Limit Exceeded). Even if you keep `ios::sync_with_stdio(false); cin.tie(nullptr);`, using `cout << endl;` or `cout << '\n' << flush;` on each interactive query guarantees immediate delivery:

```cpp
#include <bits/stdc++.h>
using namespace std;

int ask(int x) {
    cout << "? " << x << endl;  // endl writes '\n' and flushes immediately
    int resp;
    if (!(cin >> resp) || resp == -1) exit(0);
    return resp;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    int lo = 1, hi = n;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (ask(mid) == 1) hi = mid;
        else lo = mid + 1;
    }
    cout << "! " << lo << endl;
}
```

### 5. Bulk Raw-Buffer Integer Reader (Extreme I/O: $N \ge 5 \times 10^6$)

For rare problems reading $5 \times 10^6+$ integers in under 0.5 seconds, bypass `operator>>` formatting by reading raw bytes into a buffer:

```cpp
#include <bits/stdc++.h>
using namespace std;

struct FastReader {
    static constexpr size_t BUF_SIZE = 1 << 16;
    char buf[BUF_SIZE];
    size_t idx = 0, len = 0;

    char nextChar() {
        if (idx >= len) {
            len = fread(buf, 1, BUF_SIZE, stdin);
            idx = 0;
            if (len == 0) return '\0';
        }
        return buf[idx++];
    }

    bool readLongLong(long long& out) {
        char c = nextChar();
        while (c != '\0' && c <= ' ') c = nextChar();
        if (c == '\0') return false;
        bool neg = false;
        if (c == '-') { neg = true; c = nextChar(); }
        long long val = 0;
        while (c >= '0' && c <= '9') {
            val = val * 10 + (c - '0');
            c = nextChar();
        }
        out = neg ? -val : val;
        return true;
    }
};

int main() {
    FastReader fr;
    long long x, sum = 0;
    while (fr.readLongLong(x)) sum += x;
    cout << sum << '\n';
}
```

## Key Patterns and Template Hygiene

1. **Reading until EOF:** Write `while (cin >> n >> m)` rather than checking `cin.eof()` (which only flips *after* a read fails, causing one extra garbage iteration!).
2. **Reading full lines after `cin >> n`:** `cin >> n` leaves the trailing `'\n'` in the stream. Call `cin >> ws;` (or `string dummy; getline(cin, dummy);`) before calling `getline(cin, line)`, otherwise the first `getline` reads an empty string!
3. **What NOT to put in your template:**
   - **Never `#define int long long` globally.** It doubles memory usage for large `vector<int>` tables, slows cache throughput and `std::sort`, and breaks `int main()` (forcing `signed main()`). Instead declare `long long` explicitly wherever sums or products exceed $2 \times 10^9$.
   - **Never mix `cin`/`cout` with `scanf`/`printf`** after calling `ios::sync_with_stdio(false);`—their buffers become unsynchronized and output lines arrive in scrambled order.
   - **Never leave `-D_GLIBCXX_DEBUG` or file redirection (`freopen`) hardcoded** in a judge submission unless the specific contest (like older USACO) requires file I/O.

## Common Pitfalls and Edge-Case Traps

- **Using `endl` in a loop of $2 \times 10^5$ lines.** Even with `sync_with_stdio(false)`, `endl` explicitly forces a flush on every line! Always write `'\n'`.
- **Mixing `scanf` and untied `cin`.** Reading `n` with `scanf` and the array with `cin` after `sync_with_stdio(false)` reads stale/wrong bytes. Stick to one I/O family per program.
- **Calling `getline` right after `cin >> t`.** Reads the leftover newline instead of the first text line. Consume whitespace first with `cin >> ws;` (note: `ws` skips *all* leading whitespace, so if leading spaces on the next line are significant, use `cin.ignore(numeric_limits<streamsize>::max(), '\n');`).
- **Forgetting to flush in interactive problems after `cin.tie(nullptr)`.** Untying removes automatic flush before `cin`, so every interactive query must explicitly flush with `endl` or `flush`.
- **Using `while (!cin.eof())`.** Triggers an extra iteration at EOF with the previous value of `x`. Always loop on the extraction itself: `while (cin >> x)`.

## Exact Time and Space Complexity Table

Let $B$ be total input bytes, $K$ be total numbers parsed, and $O_{\text{bytes}}$ be total output bytes.

| Operation | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| Untied `cin` / `cout` with `'\n'` | $O(B + O_{\text{bytes}})$ | $O(1)$ fixed stream buffer | Standard fast C++20 I/O |
| `cout << x << endl` ($Q$ times) | $O(Q)$ OS flush syscalls | $O(1)$ | Avoid outside interactive problems |
| `string out; out.reserve(...)` | $O(O_{\text{bytes}})$ | $O(O_{\text{bytes}})$ | Single contiguous output write |
| `FastReader` (`fread` 64 KB blocks) | $O(B)$ (lowest constant) | $O(1)$ (64 KB) | For $5 \times 10^6+$ integers |
| `getline` + `cin.ignore` | $O(B)$ | $O(\text{max line length})$ | Preserves spaces inside lines |
