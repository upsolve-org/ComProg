# Sparse tables

You have an array that never changes and many questions about the minimum of a range. A sparse table answers each one in $O(1)$, with code shorter than a segment tree.

## 1. Store Powers of Two

Let `table[j][i]` be the minimum of the $2^j$ elements that start at $i$. Each entry combines two entries of the row before:

$$\text{table}[j][i] = \min(\text{table}[j-1][i],\ \text{table}[j-1][i + 2^{j-1}])$$

## 2. Two Blocks That Overlap

For a range of length $\text{len}$, take the largest $j$ with $2^j \le \text{len}$. One block starts at the left end and one ends at the right end. Together they cover the range. They may overlap, and for a minimum that does no harm.

The program reads an array and $q$ ranges, counted from 1, and prints each minimum.

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<vector<int>> table(1, vector<int>(n));
    for (auto& x : table[0]) cin >> x;
    for (int j = 1; (1 << j) <= n; j++) {
        int half = 1 << (j - 1);
        table.push_back(vector<int>(n - 2 * half + 1));
        for (int i = 0; i + 2 * half <= n; i++) {
            table[j][i] = min(table[j - 1][i], table[j - 1][i + half]);
        }
    }
    while (q--) {
        int l, r;
        cin >> l >> r;
        l--;                             // the range is now l, ..., r - 1
        int j = __lg(r - l);
        cout << min(table[j][l], table[j][r - (1 << j)]) << '\n';
    }
}
```

Example input:

```text
6 3
5 2 8 1 9 3
1 3
3 5
5 6
```

Example output:

```text
2
1
3
```

## 3. Which Operations Work?

Counting an element twice must not change the result. Minimum, maximum, gcd, bitwise AND and bitwise OR all work. Sums and XOR do not, so use prefix sums for those.

## 4. Binary Search on the Table

To find how far you can extend from $l$ while the gcd stays above some value, go through $j$ from large to small and jump $2^j$ whenever the condition still holds. This takes $O(\log n)$ per start.

A useful fact: when the left end is fixed and the right end moves, the gcd, the AND and the OR of the range change only $O(\log V)$ times, where $V$ is the largest value.

## 5. Lowest Common Ancestor in $O(1)$

Write down the vertices of an Euler tour with their depths. The lowest common ancestor of $u$ and $v$ is the vertex of least depth between their first appearances. That is a range minimum, so a sparse table answers it at once.

## 6. Complexity

Building takes $O(n \log n)$ time and memory, and a query takes $O(1)$. For $n = 10^6$ the table holds 20 million numbers, so check the memory limit. If values change, use a segment tree.
