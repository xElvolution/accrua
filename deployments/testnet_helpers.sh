#!/usr/bin/env bash
# Helpers for Accrua Stellar testnet runs.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
V=CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S
USDC=CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB
LOG=deployments/testnet_runs_v2.log
pk() { stellar keys public-key "accrua-$1"; }

# call <label> <source> <send|read> -- <fn args...>
call() {
  local label="$1" src="$2" mode="$3"; shift 4
  local out
  if [ "$mode" = "read" ]; then
    out=$(stellar contract invoke --id $V --source-account "accrua-$src" --network testnet --send=no -- "$@" 2>&1)
  else
    out=$(stellar contract invoke --id $V --source-account "accrua-$src" --network testnet -- "$@" 2>&1)
  fi
  local hash result events
  hash=$(echo "$out" | grep -oE 'explorer/testnet/tx/[0-9a-f]{64}' | head -1 | sed 's#.*/##')
  [ -z "$hash" ] && hash=none
  result=$(echo "$out" | grep -vE '^(ℹ️|🌎|✅|🔗|📅)' | tr '\n' ' ')
  events=$(echo "$out" | grep '^📅' | sed 's/^📅 //' | tr '\n' ';')
  echo "[$label] mode=$mode src=$src fn=$* | tx=$hash | result=$result | events=$events" | tee -a "$LOG"
  if echo "$out" | grep -qE '❌|error:'; then echo "$out" | grep -E '❌|error:' | head -3; fi
}

bal() {
  local who="$1" addr
  if [[ "$who" == C* ]]; then addr="$who"; else addr=$(pk "$who"); fi
  local b
  b=$(stellar contract invoke --id $USDC --source-account accrua-deployer --network testnet --send=no -- balance --id "$addr" 2>&1 | tail -1)
  echo "[balance] $who = $b" | tee -a "$LOG"
}
