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

```python
def main():
    low, high, k = map(int, input().split())

    def count_up_to(x):
        if x < 0:
            return 0
        free = [0] * k                   # numbers already below x, by digit sum mod k
        tight = 0                        # digit sum mod k of the prefix of x
        for limit in map(int, str(x)):
            following = [0] * k
            for total in range(k):
                for d in range(10):
                    following[(total + d) % k] += free[total]
            for d in range(limit):
                following[(tight + d) % k] += 1
            tight = (tight + limit) % k
            free = following
        return free[0] + (tight == 0)

    print(count_up_to(high) - count_up_to(low - 1))


main()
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
