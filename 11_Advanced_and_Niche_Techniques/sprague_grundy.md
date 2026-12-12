# Grundy numbers

Nim tells you who wins with heaps of stones. The Sprague–Grundy theorem says that every fair two-player game behaves like one Nim heap. You only need to know its size.

## 1. Winning and Losing Positions

Take a game where both players have the same moves and whoever cannot move loses.

- A position is losing if every move leads to a winning position.
- It is winning if at least one move leads to a losing position.

For a single game, this simple DP is enough.

## 2. Several Games at Once

Now there are several separate games, and each turn you move in one of them. Knowing who wins each one alone is not enough. Give each position a Grundy number instead:

$$g(\text{position}) = \text{mex}\{\, g(\text{positions you can move to}) \,\}$$

The mex is the smallest non-negative integer that does not appear in the set. A position without moves has $g = 0$.

The theorem: the Grundy number of several games together is the XOR of their Grundy numbers. The first player wins exactly when that XOR is not zero.

## 3. Example

There are several heaps. A move removes $s$ stones from one heap, where $s$ is in a fixed list. The program reads the list, then the heaps, and prints who wins.

```python
import sys


def main():
    data = list(map(int, sys.stdin.read().split()))
    m = data[0]
    moves, heaps = data[2:2 + m], data[2 + m:]

    grundy = [0] * (max(heaps) + 1)
    for h in range(1, len(grundy)):
        seen = {grundy[h - s] for s in moves if s <= h}
        while grundy[h] in seen:
            grundy[h] += 1

    total = 0
    for h in heaps:
        total ^= grundy[h]
    print("First" if total else "Second")


main()
```

Example input:

```text
3 2
1 3 4
5 6
```

Example output:

```text
First
```

## 4. Moves That Split a Game

If a move breaks a heap into two separate heaps, the new position is two games at once. Its Grundy number is the XOR of the two parts. Nothing else changes.

## 5. Large Limits: Look for a Pattern

When heaps go up to $10^9$ you cannot compute every number. Print the first 50 Grundy numbers and look at them. Very often they:

- repeat with a short period;
- depend only on whether $n$ is even;
- follow powers of two.

Then write the formula and check it against the slow program.

## 6. When It Does Not Apply

- The players have different moves, as in chess.
- The player who cannot move wins.
- The players collect points. Then use a DP on the difference in score, where each player picks the move that is best for them.

## 7. Complexity

Computing $g$ for heaps up to $h$ with $m$ possible moves takes $O(h \cdot m)$. A Grundy number is never larger than the number of moves, so the mex loop is short.
