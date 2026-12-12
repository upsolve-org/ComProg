# Contest strategy and debugging

Many lost points have nothing to do with algorithms. They come from a misread limit, an hour spent on one idea, or a bug that a small random test would have found.

## 1. During the Contest

- Read every problem before you settle on one. The order on the page is not always the order of difficulty.
- In an olympiad with subtasks, write the slow solution first. It earns points, and you need it later to check the fast one.
- Give yourself a limit. If an idea has not moved for 20 minutes, switch problems and come back.
- Reread the statement before you submit: the limits, whether indexes start at 0 or 1, and what to print when there is no answer.

## 2. Test Against a Brute Force

When the samples pass but the judge says Wrong Answer, do not stare at the code. Write the simplest correct solution and compare the two on many small random inputs.

The program below checks a fast maximum subarray sum against a brute force. It reads the number of random tests.

```cpp
#include <bits/stdc++.h>
using namespace std;

long long brute(vector<int>& a) {
    long long best = LLONG_MIN;
    for (int l = 0; l < (int)a.size(); l++) {
        long long sum = 0;
        for (int r = l; r < (int)a.size(); r++) {
            sum += a[r];
            best = max(best, sum);
        }
    }
    return best;
}

long long fast(vector<int>& a) {
    long long best = LLONG_MIN, run = 0;
    for (int x : a) {
        run = max(run + x, (long long)x);
        best = max(best, run);
    }
    return best;
}

int main() {
    int tests;
    cin >> tests;
    mt19937 rng(1);
    for (int t = 1; t <= tests; t++) {
        int n = rng() % 8 + 1;
        vector<int> a(n);
        for (int& x : a) x = (int)(rng() % 11) - 5;
        if (brute(a) != fast(a)) {
            cout << "Different on test " << t << ":";
            for (int x : a) cout << ' ' << x;
            cout << '\n';
            return 0;
        }
    }
    cout << "All " << tests << " tests agree\n";
}
```

Example input:

```text
500
```

Example output:

```text
All 500 tests agree
```

Keep the inputs tiny. Arrays of length 1 to 8 with values from -5 to 5 reach almost every edge case, and you can trace a failing one by hand.

## 3. When You Find a Failing Input

1. Shrink it. Remove elements while the two answers still differ.
2. Work out the right answer on paper.
3. Print the variables at each step until one of them disagrees with your paper.
4. Explain the code line by line to someone, or to nobody. You often hear the mistake as you say it.

## 4. Common Causes

- Integer overflow, or an array that is one element too short.
- Data left over from the previous test case.
- A loop that fails when $n = 1$.
- Comparing floating-point numbers with `==`.

## 5. After the Contest

Solve the problems you missed. That is upsolving, and it teaches more than the contest itself. Write down why you missed each one: a new idea, a misread statement, or a bug.
