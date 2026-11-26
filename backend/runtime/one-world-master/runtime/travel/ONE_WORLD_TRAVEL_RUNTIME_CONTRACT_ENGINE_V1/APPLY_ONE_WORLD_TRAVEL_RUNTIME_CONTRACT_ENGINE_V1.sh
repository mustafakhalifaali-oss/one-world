#!/usr/bin/env bash
set -euo pipefail
ROOT="${ONE_WORLD_ROOT:-$HOME/one-world}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TARGET="$ROOT/backend/runtime/travel-contract-engine"
STAMP="$(date +%Y%m%d_%H%M%S)"
SNAP="$ROOT/.one-world-recovery/travel-runtime-contract-engine-$STAMP"

[[ -d "$ROOT" ]] || { echo "ERROR: ONE_WORLD_ROOT not found: $ROOT"; exit 2; }
[[ -f "$ROOT/package.json" ]] || { echo "ERROR: package.json not found in $ROOT"; exit 2; }
mkdir -p "$SNAP" "$TARGET"

# Recovery snapshot only touches files this installer owns.
for f in ONE_WORLD_TRAVEL_RUNTIME_CONTRACT_REGISTRY_V1.json travel-runtime-contract-engine.js; do
  [[ -f "$TARGET/$f" ]] && cp "$TARGET/$f" "$SNAP/$f"
done

cp "$SCRIPT_DIR/ONE_WORLD_TRAVEL_RUNTIME_CONTRACT_REGISTRY_V1.json" "$TARGET/"
cp "$SCRIPT_DIR/travel-runtime-contract-engine.js" "$TARGET/"

node - <<'NODE'
const e=require(process.env.TARGET_ENGINE || './backend/runtime/travel-contract-engine/travel-runtime-contract-engine.js');
const r=e.assertRegistry();
if(!r.ok) process.exit(3);
const ids=e.listTravelContracts().map(x=>x.serviceId);
if(ids.length!==13) process.exit(4);
if(e.getTravelContract('travel-flights').route!=='specialized:travel-flights') process.exit(5);
if(e.getTravelContract('travel-hotels').route!=='specialized:travel-hotels') process.exit(6);
if(e.getTravelContract('travel-visas-immigration').route!=='official-source-routing') process.exit(7);
const flight=e.buildRuntimeRequest('travel-flights',{origin:'CAI',destination:'LHR',departureDate:'2026-09-15'});
if(!flight.ok || !flight.missing.includes('tripType') || !flight.missing.includes('passengers')) process.exit(8);
const actions=e.executableActions('travel-flights',{providerReady:true,transactionReady:false,paymentReady:false});
if(actions.includes('book')) process.exit(9);
console.log(JSON.stringify({state:'APPLIED',registry:r,backup:process.env.SNAPSHOT_DIR||null},null,2));
NODE

cat > "$ROOT/.one-world-recovery/travel-runtime-contract-engine-$STAMP/APPLICATION_RECORD.json" <<EOF
{
  "artifact":"ONE_WORLD_TRAVEL_RUNTIME_CONTRACT_ENGINE_V1",
  "appliedAt":"$(date -Iseconds)",
  "target":"$ROOT",
  "snapshot":"$SNAP",
  "canonicalServices":13,
  "optionAtoms":545,
  "transactionPolicy":"CONDITIONAL",
  "status":"APPLIED_WITH_AUTOMATED_STRUCTURAL_CHECKS"
}
EOF

echo "APPLIED: $TARGET"
echo "RECOVERY: $SNAP"
