# Fast I/O and the Submission Template

## 1. Start Plain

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

This is all most problems need. On our judge, plain `cin` reads $6 \times 10^5$ numbers in about 0.2 seconds.

Input becomes the bottleneck only when a program reads around $10^6$ values or more, or when it reads and prints in turn hundreds of thousands of times. If a solution with the right complexity still gets Time Limit Exceeded, you have two choices:

- Switch to `scanf` and `printf`.
- Put these two lines at the top of `main`:

```cpp
ios::sync_with_stdio(false);
cin.tie(nullptr);
```

The first line stops `cin` and `cout` from sharing buffers with C input and output, so do not mix them with `scanf` or `printf` afterwards. The second stops `cin` from flushing `cout` before every read.

Use them because a problem needs them, not as a header you paste into everything.

## 2. One Output Write per Token Is Slow

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    string out;
    out.reserve(1 << 20);                       // one megabyte of head room
    int n;
    cin >> n;
    for (int i = 1, x; i <= n; i++) {
        cin >> x;
        out += to_string(x);
        out += (i == n ? '\n' : ' ');
    }
    cout << out;                                // single write at the end
}
```

An `ostringstream` with `.str()` works the same way.

## 3. Bulk Reading When the Format Allows It

If the whole input is integers, reading tokens in bulk avoids `operator>>` formatting overhead.

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    string data((istreambuf_iterator<char>(cin)), istreambuf_iterator<char>());
    long long sum = 0;
    bool inNumber = false, negative = false;
    long long value = 0;
    for (char c : data) {
        if (c == '-') { negative = true; continue; }
        if (isdigit((unsigned char)c)) {
            inNumber = true;
            value = value * 10 + (c - '0');
            continue;
        }
        if (inNumber) {
            sum += negative ? -value : value;
            inNumber = false;
            negative = false;
            value = 0;
        }
    }
    if (inNumber) sum += negative ? -value : value;
    cout << sum << '\n';
}
```

## 4. What the Template Should Not Do

- Do not `#define int long long` globally: memory doubles for big vectors and `std::sort` loses throughput.
- Do not put `#include`s inside `main`.
- Do not leave `-D_GLIBCXX_DEBUG` on for submission; it is fine while stress testing.

## 5. Complexity Notes

- Text parsing is $\Theta(\text{bytes})$; storing the whole input costs as many bytes.
- Build the output in one buffer, then a single `cout <<` — flushing per line is $\Theta(n)$ syscalls.
- `'\n'` is a byte; `endl` adds a flush.