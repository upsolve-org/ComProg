# The image student code runs in. Nothing from this host or the website is in it.
FROM debian:trixie-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends g++ python3 \
 && rm -rf /var/lib/apt/lists/*
# Precompile <bits/stdc++.h> with the judge's exact flags. It is most of the compile time.
RUN header="$(echo '#include <bits/stdc++.h>' | g++ -std=gnu++20 -x c++ -M - | tr ' ' '\n' | grep 'bits/stdc++.h$')" \
 && test -n "$header" \
 && g++ -O2 -std=gnu++20 -x c++-header "$header" -o "$header.gch"
USER 65534:65534
