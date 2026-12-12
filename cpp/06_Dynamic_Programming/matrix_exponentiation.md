# Matrix exponentiation

A DP with few states and $10^{18}$ steps cannot be simulated. When every step applies the same linear rule, you can jump ahead by doubling.

## 1. One Step Is a Matrix

Take $f(n) = f(n-1) + f(n-2)$. Keep the last two values in a vector. One step multiplies it by a fixed matrix:

$$\begin{pmatrix} f(n+1) \\ f(n) \end{pmatrix} = \begin{pmatrix} 1 & 1 \\ 1 & 0 \end{pmatrix} \begin{pmatrix} f(n) \\ f(n-1) \end{pmatrix}$$

So $n$ steps multiply it by the matrix to the power $n$. Fast exponentiation finds that power with about $2 \log_2 n$ multiplications: square the matrix again and again, and multiply in the powers that match the bits of $n$.

## 2. Any Linear Recurrence

The program solves $f(n) = c_1 f(n-1) + c_2 f(n-2) + \dots + c_k f(n-k)$ modulo $10^9 + 7$. It reads $k$ and $n$, then $c_1 \dots c_k$, then $f(0) \dots f(k-1)$.

```cpp
#include <bits/stdc++.h>
using namespace std;

const long long MOD = 1'000'000'007;
using Matrix = vector<vector<long long>>;

Matrix multiply(const Matrix& a, const Matrix& b) {
    int n = a.size();
    Matrix c(n, vector<long long>(n, 0));
    for (int i = 0; i < n; i++) {
        for (int k = 0; k < n; k++) {
            for (int j = 0; j < n; j++) c[i][j] = (c[i][j] + a[i][k] * b[k][j]) % MOD;
        }
    }
    return c;
}

int main() {
    int k;
    long long n;
    cin >> k >> n;
    vector<long long> c(k), f(k);
    for (auto& x : c) cin >> x;
    for (auto& x : f) cin >> x;
    if (n < k) {
        cout << f[n] % MOD << '\n';
        return 0;
    }

    Matrix step(k, vector<long long>(k, 0)), power(k, vector<long long>(k, 0));
    for (int i = 0; i < k; i++) {
        step[0][i] = c[i] % MOD;
        if (i > 0) step[i][i - 1] = 1;
        power[i][i] = 1;
    }
    for (long long e = n - k + 1; e > 0; e /= 2) {
        if (e % 2 == 1) power = multiply(power, step);
        step = multiply(step, step);
    }

    long long answer = 0;                // the vector starts as f(k-1), ..., f(0)
    for (int i = 0; i < k; i++) answer = (answer + power[0][i] * (f[k - 1 - i] % MOD)) % MOD;
    cout << answer << '\n';
}
```

Example input:

```text
2 10
1 1
0 1
```

Example output:

```text
55
```

The first row holds the coefficients. The ones below the diagonal shift the older values down by one place.

## 3. Walks in a Graph

Let $A$ be the adjacency matrix of a graph. The entry $(i, j)$ of $A^n$ is the number of walks with exactly $n$ edges from $i$ to $j$. If a DP moves between a few states with fixed rules, draw the states as a graph and use this.

## 4. Extra Terms

- For a constant such as $f(n) = f(n-1) + 5$, add one more entry to the vector that is always 1.
- For the sum of the first $n$ values, add an entry that collects $f$ at each step.
- When the rules repeat with a period, multiply one full period into a single matrix first.

## 5. Minimum Instead of Sum

Replace addition with minimum and multiplication with addition. The product still combines paths, and the power now gives the cheapest walk with exactly $n$ edges.

## 6. Complexity

One product takes $O(k^3)$, so the total is $O(k^3 \log n)$. That suits $k$ up to about 100 in C++ and about 15 in Python. If many queries share a matrix, store its powers $A^1, A^2, A^4, \dots$ and multiply them into a vector, which costs only $O(k^2 \log n)$ per query.
