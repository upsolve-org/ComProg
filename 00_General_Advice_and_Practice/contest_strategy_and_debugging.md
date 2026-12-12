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

```python
import random


def brute(a):
    n = len(a)
    return max(sum(a[l:r + 1]) for l in range(n) for r in range(l, n))


def fast(a):
    best = run = a[0]
    for x in a[1:]:
        run = max(run + x, x)
        best = max(best, run)
    return best


def main():
    tests = int(input())
    random.seed(1)
    for t in range(1, tests + 1):
        n = random.randint(1, 8)
        a = [random.randint(-5, 5) for _ in range(n)]
        if brute(a) != fast(a):
            print("Different on test", t, ":", *a)
            return
    print("All", tests, "tests agree")


main()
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
