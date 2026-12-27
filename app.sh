#!/usr/bin/env bash
set -euo pipefail

case ${1:-} in
  start|stop) ;;
  *) printf 'Uso de %s {start|stop}\n' "$0" >&2; exit 2 ;;
esac

CDPATH= cd -P -- "$(dirname -- "${BASH_SOURCE[0]}")"
state_dir="$PWD/.app"
pid_file="$state_dir/vite.pid"
log_file="$state_dir/vite.log"
port=5173
url="http://localhost:$port/"
vite="$PWD/node_modules/.bin/vite"
vite_command=(node "$vite" --host localhost --port "$port" --strictPort)

mkdir -p -- "$state_dir"
exec 9>"$state_dir/lock"
flock 9

pid=
if [[ -f $pid_file ]]; then
  read -r pid <"$pid_file" || true
fi

is_running() {
  [[ $pid =~ ^[1-9][0-9]*$ ]] &&
    [[ $(ps -ww -p "$pid" -o args= 2>/dev/null) == "${vite_command[*]}" ]]
}

stop_app() {
  if is_running; then
    kill -TERM "$pid" 2>/dev/null || true
    for attempt in {1..50}; do
      if ! is_running; then
        break
      fi
      sleep 0.1
    done
    if is_running; then
      printf 'O servidor ainda está em execução. Consulte %s.\n' "$log_file" >&2
      return 1
    fi
  fi

  rm -f -- "$pid_file"
  printf 'App parada.\n'
}

start_app() {
  if is_running; then
    printf 'App já em execução em %s\n' "$url"
    return
  fi
  if ! command -v node >/dev/null || [[ ! -x $vite ]]; then
    printf 'Instale o Node.js e execute npm install na pasta do projeto.\n' >&2
    return 1
  fi

  # O servidor grava seu PID antes de liberar a trava herdada do script.
  : >"$log_file"
  (
    printf '%s\n' "$BASHPID" >"$pid_file"
    NO_COLOR=1 exec nohup "${vite_command[@]}" 9>&-
  ) </dev/null >>"$log_file" 2>&1 &
  pid=$!

  for attempt in {1..100}; do
    if grep -Fq -- "$url" "$log_file" && is_running; then
      printf 'App em execução em %s\n' "$url"
      return
    fi
    if ! kill -0 "$pid" 2>/dev/null; then
      break
    fi
    sleep 0.1
  done

  printf 'Falha ao iniciar a app. Consulte %s.\n' "$log_file" >&2
  tail -n 10 -- "$log_file" >&2
  stop_app >/dev/null
  return 1
}

case $1 in
  start) start_app ;;
  stop) stop_app ;;
esac
