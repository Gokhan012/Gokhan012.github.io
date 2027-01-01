#!/usr/bin/env bash
set -euo pipefail

browser=${1:?Browser name required}
log=$(mktemp)
trap 'rm -f "$log"' EXIT

recover_apt() {
  local source
  for source in /etc/apt/sources.list /etc/apt/sources.list.d/*.{list,sources} /etc/apt/apt-mirrors.txt; do
    if [[ -f $source ]]; then
      sudo sed -i 's/azure\.archive\.ubuntu\.com/archive.ubuntu.com/g' "$source"
    fi
  done
  sudo env DEBIAN_FRONTEND=noninteractive timeout -k 5s 45s dpkg --configure -a \
    || echo "::warning::Package recovery failed before apt retry"
}

install() {
  local action=$1 limit=$2 attempt start status elapsed last
  for attempt in 1 2 3; do
    if [[ $action == install-deps && $attempt -gt 1 ]]; then
      recover_apt
    fi
    echo "Playwright $action $browser (attempt $attempt/3)"
    start=$SECONDS
    status=0
    # Stop the entire service, including sudo and apt descendants, before retrying.
    sudo systemd-run --quiet --wait --pipe --collect --uid="$USER" \
      --working-directory="$PWD" --setenv="PATH=$PATH" --setenv="HOME=$HOME" \
      -p "RuntimeMaxSec=${limit}s" -p TimeoutStopSec=5s -p KillMode=control-group \
      "$(command -v npx)" playwright "$action" "$browser" 2>&1 | tee "$log" || status=$?
    elapsed=$((SECONDS - start))
    echo "Attempt $attempt took $elapsed seconds (exit $status)"
    if (( status == 0 )); then return 0; fi

    # Escape workflow command data so the entire tail stays in one annotation.
    last=$(tail -n 5 "$log")
    last=${last//'%'/'%25'}
    last=${last//$'\r'/'%0D'}
    last=${last//$'\n'/'%0A'}
    echo "::warning::$action $browser attempt $attempt failed after $elapsed seconds (exit $status)%0A$last"
  done
  return 1
}

install install 150
sudo tee /etc/apt/apt.conf.d/99-playwright >/dev/null <<'APT'
Acquire::Retries "3";
Acquire::http::Timeout "15";
Acquire::https::Timeout "15";
APT
install install-deps 120
