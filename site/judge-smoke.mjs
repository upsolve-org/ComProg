import { callJudge, judgeConfigured } from './judge.mjs'

// Run after a deploy: known programs must get known verdicts from the live judge.

if (!judgeConfigured()) {
  console.log('Judge is not configured; submissions are off.')
  process.exit(0)
}
const tests = [{ input: '2 3', expected: '5' }, { input: '-4 1', expected: '-3' }]
const cpp = body => '#include <bits/stdc++.h>\nusing namespace std;\nint main(){' + body + '}'
const programs = [
  ['python', 'print(sum(map(int,input().split())))', 'accepted'],
  ['python', 'print(5)', 'wrong_answer'],
  ['python', 'while True: pass', 'time_limit'],
  ['python', 'a = []\nwhile True: a.append("x" * 10**6 + str(len(a)))', 'memory_limit'],
  ['python', '1 / 0', 'runtime_error'],
  ['cpp', cpp('long long a,b;cin>>a>>b;cout<<a+b;'), 'accepted'],
  ['cpp', cpp('cout<<5;'), 'wrong_answer'],
  ['cpp', cpp('for(volatile int i=0;;i=i+1);'), 'time_limit'],
  ['cpp', cpp('int x = missing;'), 'compile_error']
]
let failed = 0
for (const [language, code, expected] of programs) {
  const status = await callJudge({ language, code, tests }).then(result => result.status, error => error.message)
  if (status !== expected) failed++
  console.log((status === expected ? 'ok   ' : 'FAIL ') + language + ': expected ' + expected + ', got ' + status)
}
process.exit(failed ? 1 : 0)
