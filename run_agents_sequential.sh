set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
AGENTS_DIR="$ROOT_DIR/agents"
LOG_DIR="${USERPROFILE:-$HOME}/Documents/Ingescape/logs"
mkdir -p "$LOG_DIR"

echo "🚀 Starting Smart Study Assistant agents (sequential mode)"
echo "📂 Root: $ROOT_DIR"
echo "📝 Logs: $LOG_DIR"
echo

AGENTS=(
  "Content_Manager|"
  "Cognitive_State_Estimator|"
  "Learner_Model|"
  "Adaptation_Engine|"
  "Feedback_Generator|"
  "Interaction_Logger|"
  "Study_UI|--web"
)

PIDS=()

start_agent() {
  local name="$1"
  local extra="${2:-}"
  local dir="$AGENTS_DIR/$name"
  local log="$LOG_DIR/${name}.log"

  if [[ ! -d "$dir" ]]; then
    echo "❌ Missing agent dir: $dir"
    exit 1
  fi

  echo "------------------------------------------"
  echo "▶ Starting agent: $name ${extra:+($extra)}"
  echo "📁 Directory: $dir"
  echo "📝 Log file: $log"
  echo "------------------------------------------"

  # Start agent in background and redirect output to log
  (
    cd "$dir"
    # if node_modules missing, this will fail -> log will show it
    node index.js $extra
  ) >"$log" 2>&1 &

  local pid=$!
  PIDS+=("$pid")
  echo "✅ $name started (PID=$pid)"
  echo "⏳ Waiting 3 seconds before next agent..."
  sleep 3
}

cleanup() {
  echo
  echo "🛑 Stopping all agents..."
  for pid in "${PIDS[@]}"; do
    kill "$pid" 2>/dev/null || true
  done
  echo "✅ Done."
}
trap cleanup INT TERM EXIT

for entry in "${AGENTS[@]}"; do
  IFS="|" read -r name extra <<< "$entry"
  start_agent "$name" "$extra"
done

echo
echo "🎉 All agents launched!"
echo "🌐 Web UI: http://localhost:3000"
echo "📡 SSE: http://localhost:3000/events"
echo "🛑 Stop everything with: Ctrl + C"

# Keep script alive
while true; do sleep 3600; done
