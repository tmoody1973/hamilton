#!/bin/sh
# Rebuilds everything this spike needs. Third-party code (GPL) is cloned here and is NOT committed.
#   webAGC   GPL-2.0-or-later  https://github.com/michaelfranzl/webAGC   (yaAGC compiled to WebAssembly, with Luminary099.bin)
#   yaYUL    GPL-2.0-or-later  https://github.com/virtualagc/virtualagc   (the assembler, from the yaYUL directory)
# The 1969 source is read from ../../reference/apollo-11 (git submodule) and is never modified: it is copied to build/.
set -e
cd "$(dirname "$0")"
[ -d webAGC ] || git clone --depth 1 https://github.com/michaelfranzl/webAGC.git
(cd webAGC && npm install --omit=dev --no-audit --no-fund >/dev/null)
if [ ! -d virtualagc ]; then
  git clone --depth 1 --filter=blob:none --sparse https://github.com/virtualagc/virtualagc.git
  (cd virtualagc && git sparse-checkout set yaYUL)
fi
(cd virtualagc/yaYUL && cc -O1 -w -DNVER='"spike"' -DINSTALLDIR='"/usr/local"' -o yaYUL *.c -lm)
rm -rf build && mkdir build
cp -R ../../reference/apollo-11/Luminary099/. build/
# MAIN.agc names two files differently from how this copy of the repo names them. Fixed in the COPY only.
(cd build && ln -sf GENERAL_LAMBERT_AIMPOINT_GUIDANCE.agc LAMBERT_AIMPOINT_GUIDANCE.agc \
          && ln -sf TRIM_GIMBAL_CONTROL_SYSTEM.agc TRIM_GIMBAL_CNTROL_SYSTEM.agc \
          && ../virtualagc/yaYUL/yaYUL --force MAIN.agc > listing.txt 2> asm-errors.txt || true)
echo "assembled: $(grep -c . build/asm-errors.txt) assembler messages (expected 1: a bank-overflow warning)"
echo "ready. Try: node boot.mjs | node slots.mjs | node steal.mjs | node storm.mjs | node record-1202.mjs"
