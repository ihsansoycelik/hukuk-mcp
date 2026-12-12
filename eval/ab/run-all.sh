#!/bin/sh
# kullanım: eval/ab/run-all.sh <çıktı-dizini> ; anahtarlar Infisical /models yolundan gelir
OUT=${1:-eval/ab/results}
ID=$(cat /tmp/agentid)
for M in claude-haiku-5-5 claude-sonnet-5-5; do for A in none mcp; do
  infisical run --projectId $ID --env prod --path /models --silent -- node eval/ab/run.ts --model $M --arm $A --out $OUT 2>&1 | grep -v -i -E "warning|trace|Injecting|hukuk-mcp\]"
done; done
infisical run --projectId $ID --env prod --path /models --silent -- node eval/ab/judge.ts --dir $OUT 2>&1 | grep -v -i -E "warning|trace|Injecting"
node eval/ab/report.ts $OUT
