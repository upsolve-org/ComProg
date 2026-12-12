# Hashing sets and trees

A rolling hash compares strings. With random numbers you can compare sets, multisets and even the shapes of trees the same way.

## 1. Hash a Set

Give each possible value a random 64-bit number. The hash of a set is the XOR of the numbers of its elements.

- The order of the elements does not matter.
- Adding or removing an element takes one XOR.
- Two different sets have the same hash with probability $2^{-64}$.

This is called Zobrist hashing.

## 2. Hash a Multiset

XOR cancels an element that appears twice, so it only sees whether each count is odd or even. If counts matter, add the random numbers instead, letting 64-bit values wrap around.

To ask whether every count is a multiple of 3, keep each count modulo 3 and add (count mod 3) × (random number).

## 3. Use Prefixes

Let $h_i$ be the hash of the first $i$ elements. If $h_l = h_r$, then nothing changed between $l$ and $r$: in the part between them, every value appears an even number of times. The program counts all such blocks by counting equal prefix hashes.

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    mt19937_64 rng(chrono::steady_clock::now().time_since_epoch().count());
    map<int, unsigned long long> code;
    map<unsigned long long, long long> seen;
    unsigned long long h = 0;
    seen[0] = 1;                         // the empty prefix
    long long answer = 0;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        if (!code.count(x)) code[x] = rng();
        h ^= code[x];
        answer += seen[h];
        seen[h]++;
    }
    cout << answer << '\n';
}
```

Example input:

```text
6
1 2 1 2 2 2
```

Example output:

```text
4
```

## 4. Hash a Rooted Tree

Two rooted trees have the same shape when the subtrees of their roots can be paired up with equal shapes. The order of children does not matter, so combine them with a sum:

$$h(v) = 1 + \sum_{\text{child } c} f(h(c))$$

Here $f$ must be a function that mixes bits well, such as the `splitmix64` finisher. A plain multiplication is not enough, because different trees would then often collide.

Another way needs no luck: give each different sorted list of child numbers the next free integer, using a map.

For trees without a root, root each tree at its centroid. If there are two centroids, compare both.

## 5. Practical Advice

- On Codeforces, seed the generator with the time. With a fixed seed, others can build a test that breaks your solution.
- Use 64 bits. With $10^6$ hashes there are about $5 \times 10^{11}$ pairs, so 32-bit hashes are certain to collide.
- For safety in a problem with very many comparisons, use two independent hashes.

## 6. Complexity

Hashing $n$ elements takes $O(n)$. Counting equal prefixes adds a map or a sort, so $O(n \log n)$ in total.
