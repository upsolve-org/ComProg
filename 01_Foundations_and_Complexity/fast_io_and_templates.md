# Fast I/O and Contest Templates in Python

## Intuition and Recognition

In Python, an algorithm with optimal $O(N)$ or $O(N \log N)$ complexity frequently receives Time Limit Exceeded solely because of input and output overhead. Calling `input()` $2 \times 10^5$ times and `print()` $2 \times 10^5$ times can burn over 1.2 seconds before your algorithm executes a single meaningful calculation.

Reach for fast I/O templates whenever:
- Total integers or strings read exceed $5 \times 10^4$ (common whenever $N \le 2 \times 10^5$ or $T \le 10^5$).
- Your program outputs tens of thousands of lines (for example, one answer per query across $Q = 2 \times 10^5$ queries).
- You are solving an **interactive** problem, where the opposite danger applies: buffering output without flushing causes Idleness Limit Exceeded (ILE).

## Underlying Mechanics: Buffering, Syscalls, and Allocation Cost

Every call to built-in `input()` performs several steps: checking `sys.stdin` and `sys.stdout` encoding, flushing prompt buffers, reading up to a newline, decoding UTF-8 bytes to a Python `str`, and stripping the trailing newline. Similarly, every `print(x)` converts `x` to a string, writes it, writes a newline, and frequently triggers extra buffer flushes or repeated Python-to-C transitions.

Compare the asymptotic and constant-factor work of reading $N$ integers and printing $Q$ answers:

| Method | Python Function Calls | OS Read/Write Syscalls | Typical Time ($N = 5 \times 10^5$, PyPy 3) |
|---|---|---|---|
| `input()` + `print()` per item | $O(N + Q)$ | Up to $O(N + Q)$ | ~0.8 – 1.8 s (high TLE risk) |
| `sys.stdin.readline` + `out.append` | $O(\text{lines})$ | $O(\text{bytes} / 8\text{KB})$ | ~0.18 – 0.30 s |
| `sys.stdin.read().split()` + `"\n".join(out)` | $O(1)$ bulk read + $O(1)$ write | $O(\text{bytes} / \text{buf})$ | ~0.10 – 0.18 s |
| `sys.stdin.buffer.read().split()` | $O(1)$ raw bytes (no UTF-8 decode) | $O(\text{bytes} / \text{buf})$ | ~0.07 – 0.14 s |

Why is `sys.stdin.buffer.read().split()` even faster than `sys.stdin.read().split()`?
1. `sys.stdin.buffer` operates on raw ASCII `bytes` directly, skipping UTF-8 decoding for millions of digits.
2. `int(b"12345")` parses a `bytes` object directly in C without ever creating a Unicode `str` object.
3. For output, collecting strings in a Python list `out` and issuing a single `sys.stdout.write("\n".join(out) + "\n")` pays only one output buffer write instead of $Q$ separate writes.

## Step-by-Step Worked Dry Run: Tracing the Token Iterator

Suppose a multi-testcase input arrives as:

```text
2
3
10 20 30
2
-5 8
```

When `tokens = sys.stdin.buffer.read().split()` executes, Python splits on **all whitespace** (spaces, `\n`, `\r`, `\t`) in a single C pass and produces:
`tokens = [b'2', b'3', b'10', b'20', b'30', b'2', b'-5', b'8']`.

Now trace `it = iter(tokens)` step by step:

| Step | Expression | Consumed Token | Resulting Variable | Remaining in Iterator |
|---|---|---|---|---|
| 1 | `t = int(next(it))` | `b'2'` | `t = 2` | `[b'3', b'10', b'20', b'30', b'2', b'-5', b'8']` |
| 2 | `n = int(next(it))` (case 1) | `b'3'` | `n = 3` | `[b'10', b'20', b'30', b'2', b'-5', b'8']` |
| 3 | `[int(next(it)) for _ in range(3)]` | `b'10', b'20', b'30'` | `arr = [10, 20, 30]` | `[b'2', b'-5', b'8']` |
| 4 | `out.append(str(sum(arr)))` | — | `out = ['60']` | `[b'2', b'-5', b'8']` |
| 5 | `n = int(next(it))` (case 2) | `b'2'` | `n = 2` | `[b'-5', b'8']` |
| 6 | `[int(next(it)) for _ in range(2)]` | `b'-5', b'8'` | `arr = [-5, 8]` | `[]` |
| 7 | `out.append(str(sum(arr)))` | — | `out = ['60', '3']` | `[]` |
| 8 | `sys.stdout.write("\n".join(out) + "\n")` | — | prints `60\n3\n` | `[]` |

Notice a huge side benefit: because `.split()` ignores blank lines and inconsistent line breaks, token-iterator templates never crash on extra spaces, Windows `\r\n` endings, or input split across unexpected lines.

## Clean Reference Implementations

### 1. Standard Multi-Testcase Bulk Template (Recommended Default)

Use this skeleton for 95% of non-interactive competitive programming problems:

```python
import sys


def solve():
    tokens = sys.stdin.buffer.read().split()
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

### 2. Integer-Only Ultra-Fast Iterator (`map(int, ...)`)

When the entire input consists strictly of integers (no strings), wrapping `map(int, sys.stdin.buffer.read().split())` moves the `int()` conversion into a C iterator, avoiding repeated Python `int(...)` lookups:

```python
import sys


def solve():
    it = map(int, sys.stdin.buffer.read().split())
    try:
        n = next(it)
        q = next(it)
    except StopIteration:
        return

    arr = [next(it) for _ in range(n)]
    pref = [0] * (n + 1)
    for i, x in enumerate(arr):
        pref[i + 1] = pref[i] + x

    out = []
    for _ in range(q):
        l = next(it)
        r = next(it)
        out.append(str(pref[r + 1] - pref[l]))

    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
```

### 3. Line-Oriented Template (Spaces Inside Strings or Memory-Tight Input)

When lines contain spaces that must be preserved (such as sentences) or when the full input file is huge (say 100 MB) and cannot all sit in memory at once, stream line by line with `sys.stdin.readline`:

```python
import sys


def solve():
    readline = sys.stdin.readline
    first = readline()
    if not first:
        return
    n = int(first)
    out = []
    for _ in range(n):
        line = readline().rstrip("\r\n")
        out.append(str(len(line)))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
```

### 4. Interactive Problem Template

Never use `sys.stdin.read()` in an interactive problem—it waits for EOF, which the interactor never sends until you finish! Always read one line at a time and flush every query:

```python
import sys


def ask(x: int) -> str:
    sys.stdout.write(f"? {x}\n")
    sys.stdout.flush()
    resp = sys.stdin.readline().strip()
    if not resp or resp == "-1":
        sys.exit(0)
    return resp


def solve():
    line = sys.stdin.readline()
    if not line:
        return
    n = int(line)
    lo, hi = 1, n
    while lo < hi:
        mid = (lo + hi) // 2
        if ask(mid) == ">=":
            hi = mid
        else:
            lo = mid + 1
    sys.stdout.write(f"! {lo}\n")
    sys.stdout.flush()


if __name__ == "__main__":
    solve()
```

## Key Patterns and Contest Variations

1. **Reading until EOF (unknown number of test cases).** Some older judges omit $T$ and simply provide pairs `(n, m)` until EOF. With `tokens = sys.stdin.buffer.read().split()`, loop `while idx < len(tokens):` or catch `StopIteration` cleanly.
2. **Reading mixed integers and strings from `sys.stdin.buffer`.** Remember that tokens from `sys.stdin.buffer.read().split()` are `bytes`. Convert integers via `int(next(it))` and strings via `next(it).decode()` (or keep strings as `bytes` when comparing ASCII codes like `ord('a') == 97`, since indexing a `bytes` object directly yields an integer byte value `0..255`!).
3. **Printing a single line of $N$ integers.** Use `sys.stdout.write(" ".join(map(str, ans)) + "\n")` instead of `print(*ans)` when $N \ge 10^5$.
4. **Local file redirection without touching submission logic.** Keep your code reading `sys.stdin` and redirect from the shell (`python3 sol.py < input.txt`), so you never accidentally submit a hardcoded `open("input.txt")` path that crashes on the judge.

## Common Pitfalls and Edge-Case Traps

- **Trailing `\r\n` from `sys.stdin.readline()`.** Unlike `input()`, `sys.stdin.readline()` retains the trailing newline (`\n` on Linux, `\r\n` on Windows). Measuring `len(sys.stdin.readline())` without `.rstrip("\r\n")` is off by 1 or 2!
- **Forgetting `if out:` before writing.** Writing `"\n".join(out) + "\n"` when `out` is empty outputs a blank newline. If an empty output is possible, guard with `if out: sys.stdout.write("\n".join(out) + "\n")`.
- **Byte vs. string comparison bugs.** When using `sys.stdin.buffer`, comparing `token == "YES"` is always `False` because `b"YES" != "YES"`. Compare against `b"YES"` or `.decode()`.
- **Using `sys.stdin.read()` in interactive problems.** Guaranteed Idleness Limit Exceeded (ILE) because the stream never closes before your queries are answered.
- **Calling `sys.stdout.write(ans)` with an `int`.** `sys.stdout.write` only accepts `str` (or `bytes` on `sys.stdout.buffer`) and raises `TypeError` on integers.
- **High memory peak with `read().split()` on giant inputs.** A 50 MB input file becomes a 50 MB buffer plus a list of ~10 million short strings (~400+ MB in CPython). If input exceeds ~20 MB, stream with `sys.stdin.buffer.readline()` instead.

## Exact Time and Space Complexity Table

Let $B$ be the total number of input bytes, $K$ be the number of tokens, and $O_{\text{bytes}}$ be the total output bytes.

| Operation | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| `sys.stdin.buffer.read().split()` | $O(B)$ | $O(B + K)$ | Fastest single-pass tokenization |
| `map(int, tokens)` | $O(B)$ total | $O(1)$ extra over `tokens` | Lazy C-level integer parsing |
| `sys.stdin.readline()` loop | $O(B)$ | $O(\text{max line length})$ | Best when input is huge or interactive |
| `"\n".join(out)` + `sys.stdout.write` | $O(O_{\text{bytes}})$ | $O(O_{\text{bytes}})$ | Single output syscall |
| `sys.stdout.flush()` per query | $O(Q)$ syscalls | $O(1)$ | Required for interactive problems only |
