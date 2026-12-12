# Sums over divisors and quotients

Some sums run up to $10^{12}$, far too long to loop over. If the terms depend on $\lfloor n / i \rfloor$, only about $2\sqrt{n}$ of them are different.

## 1. Few Different Quotients

For $n = 10$, the values of $\lfloor 10 / i \rfloor$ are 10, 5, 3, 2, 2, 1, 1, 1, 1, 1. There are many $i$ and few quotients, because:

- for $i \le \sqrt{n}$ there are only $\sqrt{n}$ values of $i$;
- for $i > \sqrt{n}$ the quotient itself is below $\sqrt{n}$.

If a block starts at `left` and its quotient is $q = \lfloor n / \text{left} \rfloor$, then the block ends at $\lfloor n / q \rfloor$.

## 2. Sum of Remainders

We want $\sum_{i=1}^{m} (n \bmod i)$. Since $n \bmod i = n - i \lfloor n / i \rfloor$, the sum equals

$$n \cdot m - \sum_{i=1}^{m} i \left\lfloor \frac{n}{i} \right\rfloor$$

Inside a block the quotient is fixed, so the block adds $q$ times a sum of consecutive integers.

The program reads $n$ and $m$ and prints the sum modulo $10^9 + 7$.

```cpp
#include <bits/stdc++.h>
using namespace std;

const long long MOD = 1'000'000'007;

int main() {
    long long n, m;
    cin >> n >> m;
    long long answer = (n % MOD) * (m % MOD) % MOD;
    long long last = min(n, m);          // past n every quotient is zero
    for (long long left = 1, right; left <= last; left = right + 1) {
        long long q = n / left;
        right = min(n / q, last);
        long long a = left + right, b = right - left + 1;
        if (a % 2 == 0) a /= 2;
        else b /= 2;
        long long block = (a % MOD) * (b % MOD) % MOD;
        answer = (answer - q % MOD * block % MOD + MOD) % MOD;
    }
    cout << answer << '\n';
}
```

Example input:

```text
7 9
```

Example output:

```text
22
```

It takes $O(\sqrt{n})$ steps, about two million for $n = 10^{12}$.

## 3. Counting Pairs Instead of Dividing

The number of pairs $(a, b)$ with $ab \le n$ is $\sum_i \lfloor n / i \rfloor$. The same sum adds up the number of divisors of every integer up to $n$. Switching between "divisors of each number" and "multiples of each divisor" is the trick behind most of these problems.

## 4. Harmonic Loops

For $n$ up to about $10^6$ you need nothing clever. The loop "for each $d$, visit every multiple of $d$ up to $n$" makes $n + \frac{n}{2} + \frac{n}{3} + \dots \approx n \ln n$ steps.

## 5. Practical Advice

- The sum $l + (l+1) + \dots + r$ is $\frac{(l + r)(r - l + 1)}{2}$. Divide by 2 before you take the modulus.
- Cut the last block at $m$, and stop when $q = 0$.
- With two limits $a$ and $b$, a block ends at the smaller of $\lfloor a / \lfloor a/l \rfloor \rfloor$ and $\lfloor b / \lfloor b/l \rfloor \rfloor$.
