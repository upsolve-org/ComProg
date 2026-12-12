# Digit DP

"How many numbers from $L$ to $R$ have some property of their digits?" The range may hold $10^{18}$ numbers, but each one has only 18 digits. So build the numbers digit by digit, and count them in groups.

## 1. Count up to a Limit

Let $F(X)$ be the number of good integers from 0 to $X$. Then the answer for a range is $F(R) - F(L - 1)$. From here on there is only one limit to think about.

## 2. The State

Go through the digits of $X$ from left to right. At each position remember:

- **tight**: are all digits so far equal to those of $X$? If yes, the next digit cannot exceed the digit of $X$. If not, it can be anything from 0 to 9.
- **whatever the property needs**: a digit sum, a remainder, a count, or the last digit.

Once a number is below $X$ at some position, the rest is free. All those numbers fall into a few groups, and each group is counted once.

The program counts the integers from $L$ to $R$ whose digit sum is divisible by $k$.

```cpp
#include <bits/stdc++.h>
using namespace std;

int k;

long long countUpTo(long long x) {
    if (x < 0) return 0;
    string digits = to_string(x);
    vector<long long> free(k, 0);        // numbers already below x, by digit sum mod k
    int tight = 0;                       // digit sum mod k of the prefix of x
    for (char ch : digits) {
        int limit = ch - '0';
        vector<long long> next(k, 0);
        for (int sum = 0; sum < k; sum++) {
            for (int d = 0; d < 10; d++) next[(sum + d) % k] += free[sum];
        }
        for (int d = 0; d < limit; d++) next[(tight + d) % k]++;
        tight = (tight + limit) % k;
        free = next;
    }
    return free[0] + (tight == 0);
}

int main() {
    long long l, r;
    cin >> l >> r >> k;
    cout << countUpTo(r) - countUpTo(l - 1) << '\n';
}
```

Example input:

```text
1 100 5
```

Example output:

```text
19
```

At most one prefix is tight at any time: the prefix of $X$ itself.

## 3. Leading Zeros

Here leading zeros do no harm, because they do not change the digit sum. Sometimes they matter: "no two equal neighbours" must not reject 007. In that case add a flag that tells you whether the number has started.

## 4. Choosing the State

Ask what the rest of the number needs to know about the part already written.

| Property | Remember |
|---|---|
| digit sum divisible by $k$ | sum modulo $k$ |
| number divisible by $k$ | value modulo $k$ |
| at most 3 nonzero digits | how many so far |
| no two equal neighbours | the last digit |
| contains a pattern | how much of the pattern matches now |

## 5. Practical Advice

- Test $F(X)$ against a simple loop for every $X$ up to 2000 before you submit.
- When $L = 0$, take care that $F(-1)$ is 0.
- If you use memoization over many queries, store only the states that are not tight. They do not depend on $X$.

## 6. Complexity

It takes (digits) × (states) × 10 steps. For the program this is about $18 \cdot k \cdot 10$.
