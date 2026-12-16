# Session Card: Input Parsing

**Core rule:** Plain `cin >>` is clean and fast for standard inputs; add `ios::sync_with_stdio(false); cin.tie(nullptr);` at the top of `main()` whenever total input/output exceeds $2 \times 10^5$ tokens or queries interleave reads and writes, and never mix `cin` with `scanf`/`printf` afterward.

## Quick Lookup Table

| Input Shape | Plain C++20 Idiom | Critical Pitfall |
|---|---|---|
| Single / multiple tokens | `cin >> n >> m;` | `>>` skips all whitespace (spaces, tabs, newlines) |
| Array of $N$ values | `vector<long long> a(n); for (auto& x : a) cin >> x;` | Pick `long long` if $\|a_i\| > 2 \times 10^9$ or sums overflow |
| Single word (no spaces) | `string s; cin >> s;` | Stops at first space or newline |
| Full line with spaces | `string line; getline(cin, line);` | Consume leftover `'\n'` after `>>` with `cin >> ws` or `cin.ignore` |
| Unknown number of tests (EOF) | `while (cin >> n) { ... }` | Never check `while (!cin.eof())` (reads last token twice!) |
| Grid of characters (`H x W`) | `vector<string> g(h); for (auto& row : g) cin >> row;` | `g[r][c]` is 0-indexed `char` |
| High-volume / interleaved I/O | `ios::sync_with_stdio(false); cin.tie(nullptr);` | **Never** call `scanf`/`printf` once disabled |
| Interactive judge replies | `cout << "? " << x << '\n' << flush; cin >> ans;` | Always flush before reading the reply; exit on `-1` |

## Copy-Ready Plain C++20 Patterns

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // 1. Standard array + word input
    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;

    // 2. Reading a full line with spaces right after formatted >>
    string line;
    getline(cin >> ws, line);  // skips trailing '\n' and leading blank lines

    // 3. Splitting a line of unknown integer count via istringstream
    istringstream iss(line);
    vector<long long> extra;
    long long v;
    while (iss >> v) extra.push_back(v);

    cout << a.size() << ' ' << k << ' ' << extra.size() << '\n';
}
```

## Bug vs. Fix

**1. `getline` right after `cin >> n` reads an empty string:**

```cpp
// BUG: `cin >> n` leaves the newline '\n' in the buffer; getline stops immediately at it
int n;
cin >> n;
string line;
getline(cin, line);  // line == ""!

// FIX: discard the remainder of the current line (works even if line starts with spaces)
int n;
cin >> n;
cin.ignore(numeric_limits<streamsize>::max(), '\n');
string line;
getline(cin, line);
```

**2. `while (!cin.eof())` processes the final test case twice:**

```cpp
// BUG: eofbit is only set AFTER a read fails, so the last n is processed twice
int n;
while (!cin.eof()) {
    cin >> n;
    solve(n);
}

// FIX: test the extraction expression directly
int n;
while (cin >> n) {
    solve(n);
}
```

**3. Interleaved `cin >>` and `cout <<` without untying causes $Q$ OS flushes (TLE):**

```cpp
// BUG: default cin.tie(&cout) flushes cout on every single `cin >> l >> r` (2e5 syscalls!)
for (int i = 0; i < q; i++) {
    int l, r;
    cin >> l >> r;
    cout << query(l, r) << '\n';
}

// FIX: untie streams once at the top of main() (only outside interactive problems, or flush manually)
ios::sync_with_stdio(false);
cin.tie(nullptr);
```

## Pre-Submission Reminders

- Read all input for a test case **before** returning early on an impossible case — leaving unread tokens corrupts the next test case!
- Strip `\r` when parsing lines from Windows-formatted files locally (`if (!s.empty() && s.back() == '\r') s.pop_back();`).
- If input contains decimal numbers representing exact money or percentages (e.g. `12.34`), read as a `string` and parse into integer cents to avoid floating-point rounding drift.
