# Session Card: Test Cases

```cpp
#include <bits/stdc++.h>
using namespace std;

struct Case { string input, expected; };

vector<Case> cases = {
    {"5\n-1 -2 -3 -4 -5\n", "-1"},          // all negative
    {"1\n-8\n", "-8"},                       // single element
    {"3\n2 -1 2\n", "3"},                    // reset on every negative is wrong
    {"4\n1000000000 1000000000 1000000000 1000000000\n", "4000000000"},  // 32-bit overflow
};

int main() {
    int failures = 0;
    for (auto& test : cases) {
        ofstream("in.txt") << test.input;
        system("./main < in.txt > out.txt");     // on Windows: main < in.txt > out.txt
        string actual;
        getline(ifstream("out.txt"), actual);
        if (actual != test.expected) {
            cout << "Failed on:\n" << test.input << "Got " << actual << '\n';
            failures++;
        }
    }
    return failures;
}
```

- Include the constraint extremes: $n = 1$, the largest value, the smallest value, all-equal input.
- Include the case a named failure mode produces (see the statement's pitfalls).
- One case per pitfall, not five random ones.
- Print the input when a case fails so it is reproducible.
- Keep cases in the repository, not in a scratch file.