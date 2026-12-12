# Complete search and backtracking

Complete search tries every possibility. It is slow, but it is always correct, and it is the right choice when the limits are small. Learn to recognize those limits before you look for something clever.

## 1. Count the Possibilities First

| You try every... | How many | Works up to about |
|---|---|---|
| pair | $n^2$ | $n = 5000$ |
| triple | $n^3$ | $n = 400$ |
| subset | $2^n$ | $n = 20$ |
| order | $n!$ | $n = 10$ |

These sizes are for C++. Python handles about 50 times fewer steps.

## 2. Subsets with a Mask

Every number from $0$ to $2^n - 1$ describes one subset: bit $i$ tells you whether element $i$ is taken. One loop over the numbers visits all subsets, with no recursion.

## 3. Backtracking

Often you build an answer one choice at a time. After each choice, check whether the partial answer can still work. If it cannot, undo the choice and try the next one. This cuts off whole groups of possibilities at once.

The program counts the ways to place $n$ queens on an $n \times n$ board so that no two attack each other. It places one queen per row and remembers which columns and diagonals are taken.

```cpp
#include <bits/stdc++.h>
using namespace std;

int n, answer = 0;
vector<bool> usedCol, falling, rising;

void place(int row) {
    if (row == n) {
        answer++;
        return;
    }
    for (int col = 0; col < n; col++) {
        int f = row - col + n, r = row + col;
        if (usedCol[col] || falling[f] || rising[r]) continue;
        usedCol[col] = falling[f] = rising[r] = true;
        place(row + 1);
        usedCol[col] = falling[f] = rising[r] = false;
    }
}

int main() {
    cin >> n;
    usedCol.resize(n);
    falling.resize(2 * n);
    rising.resize(2 * n);
    place(0);
    cout << answer << '\n';
}
```

Example input:

```text
8
```

Example output:

```text
92
```

Two cells are on the same falling diagonal when `row - col` is equal, and on the same rising diagonal when `row + col` is equal. That turns each check into one lookup.

## 4. The Pattern

1. If the answer is complete, count it or save it, then return.
2. For each choice that is allowed now: make it, recurse, undo it.

Forgetting to undo is the most common bug. Every line that changes shared state before the call needs a matching line after it.

## 5. Make It Faster

- Make the most restricted choice first. Fewer branches near the top saves the most time.
- Stop as soon as the partial answer is already worse than the best one found.
- When $n$ is around 40, split the items into two halves, list the $2^{20}$ subsets of each half, and combine them with sorting or a map. This is called meet in the middle.
