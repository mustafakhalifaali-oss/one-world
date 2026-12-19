#!/data/data/com.termux/files/usr/bin/bash
set -Eeuo pipefail
PROJECT_DIR="${OW_PROJECT_DIR:-$HOME/one-world}"
SELF_DIR="$(cd "$(dirname "$0")" && pwd)"
RUN_ID="$(date +%Y%m%d_%H%M%S)"
BASE="$PROJECT_DIR/.one-world-autopilot"
LOG_DIR="$BASE/logs"
STAGE="$BASE/stage/$RUN_ID"
mkdir -p "$LOG_DIR" "$STAGE"
LOG="$LOG_DIR/$RUN_ID.log"
exec > >(tee -a "$LOG") 2>&1
say(){ printf '\n[OW-AUTOPILOT] %s\n' "$*"; }
fail(){ printf '\n[OW-AUTOPILOT][HARD-STOP] %s\n' "$*" >&2; exit 1; }
say "ONE WORLD MATRIX — AUTOPILOT V1"
say "Project: $PROJECT_DIR"
[ -d "$PROJECT_DIR" ] || fail "Project directory not found: $PROJECT_DIR"
[ -f "$PROJECT_DIR/package.json" ] || fail "package.json missing; refusing to guess project root"
WAVES=(
"7|ONE_WORLD_WORK_ECONOMY_LEARNING_OPPORTUNITY_WAVE7.zip"
"8|ONE_WORLD_WORK_ECONOMY_LEARNING_PROVIDER_WAVE8.zip"
"9|ONE_WORLD_WORK_ECONOMY_CAREER_OUTCOME_WAVE9.zip"
"10|ONE_WORLD_WORK_ECONOMY_CAREER_EXECUTION_PROGRESS_WAVE10.zip"
"11|ONE_WORLD_WORK_ECONOMY_APPLICATION_WORKSPACE_WAVE11.zip"
"12|ONE_WORLD_WORK_ECONOMY_CAREER_INTELLIGENCE_WAVE12.zip"
"13|ONE_WORLD_WORK_ECONOMY_CAREER_INTELLIGENCE_FEEDBACK_WAVE13.zip"
)
for item in "${WAVES[@]}"; do
  wave="${item%%|*}"; zip="${item#*|}"
  src="$SELF_DIR/artifacts/$zip"; [ -f "$src" ] || fail "Missing Wave $wave artifact: $zip"
  dest="$STAGE/wave-$wave"; mkdir -p "$dest"; unzip -q -o "$src" -d "$dest"
  apply="$(find "$dest" -type f -name 'APPLY*.sh' | head -1 || true)"
  validate="$(find "$dest" -type f -name "validate-wave$wave.js" | head -1 || true)"
  [ -n "$apply" ] || fail "Wave $wave has no APPLY script"
  chmod +x "$apply"
  say "Wave $wave — structural gate"
  [ -z "$validate" ] || node "$validate" || fail "Wave $wave validator failed"
  say "Wave $wave — APPLY"
  (cd "$PROJECT_DIR" && bash "$apply") || fail "Wave $wave APPLY failed"
  say "Wave $wave — done"
done
cat > "$BASE/LAST_RUN.json" <<EOF
{
  "artifact":"ONE_WORLD_AUTOPILOT_V1",
  "runId":"$RUN_ID",
  "status":"APPLIED_SEQUENCE_COMPLETED",
  "waves":[7,8,9,10,11,12,13],
  "liveProviderCredentials":"NOT_ASSUMED",
  "productionReadiness":"NOT_CLAIMED",
  "log":"$LOG"
}
EOF
say "COMPLETED: Waves 7→13"
say "Log: $LOG"
say "Record: $BASE/LAST_RUN.json"
