#!/bin/sh
# kullanım: run-set.sh <set.jsonl> <çıktı-dizini> <arm: none|mcp|both> <modeller...>
SET=$1; OUT=$2; ARMS=$3; shift 3
ID=$(cat /tmp/agentid)
[ "$ARMS" = both ] && ARMS="none mcp"
for M in "$@"; do for A in $ARMS; do
  infisical run --projectId $ID --env prod --path /models --silent -- node eval/ab/run.ts --set $SET --model $M --arm $A --out $OUT 2>&1 | grep -E "HATA" 
done; done
echo "yanıtlar tamam: $OUT"
