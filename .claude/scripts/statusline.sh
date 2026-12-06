input=$(cat)

mapfile -t F < <(printf '%s' "$input" | jq -r '
  [ (.model.display_name // .model.id // "?"),
    (.effort.level // ""),
    (.context_window.used_percentage // 0),
    (.context_window.total_input_tokens // 0),
    (.context_window.context_window_size // 0),
    (.rate_limits.five_hour.used_percentage // ""),
    (.rate_limits.five_hour.resets_at // ""),
    (.rate_limits.seven_day.used_percentage // "")
  ] | .[] | tostring' 2>/dev/null)
MODEL=${F[0]}; EFFORT=${F[1]}; CTX_PCT=${F[2]}; CTX_USED=${F[3]}
CTX_SIZE=${F[4]}; H5_PCT=${F[5]}; H5_RESET=${F[6]}; D7_PCT=${F[7]}

R=$'\033[0m'; DIM=$'\033[2m'; BOLD=$'\033[1m'
CYAN=$'\033[36m'; GRAY=$'\033[90m'
GREEN=$'\033[32m'; YELLOW=$'\033[33m'; RED=$'\033[31m'
SEP="${DIM} │ ${R}"

heat() { awk -v p="${1:-0}" 'BEGIN{ if(p>=90)print "R"; else if(p>=70)print "Y"; else print "G" }'; }
color_of() { case "$1" in R) printf '%s' "$RED";; Y) printf '%s' "$YELLOW";; *) printf '%s' "$GREEN";; esac; }

RESET_TZ="America/Sao_Paulo"

reset_time() {
  local v="$1"
  [ -z "$v" ] && return
  if [[ "$v" =~ ^[0-9]+$ ]]; then
    [ "${#v}" -ge 13 ] && v=$(( v / 1000 ))
    TZ="$RESET_TZ" date -d "@$v" +%H:%M 2>/dev/null
  else
    TZ="$RESET_TZ" date -d "$v" +%H:%M 2>/dev/null
  fi
}

time_left() {
  local v="$1" target now diff h m
  [ -z "$v" ] && return
  if [[ "$v" =~ ^[0-9]+$ ]]; then
    target="$v"
    [ "${#target}" -ge 13 ] && target=$(( target / 1000 ))
  else
    target=$(date -d "$v" +%s 2>/dev/null) || return
  fi
  [ -z "$target" ] && return
  now=$(date +%s)
  diff=$(( target - now ))
  (( diff < 0 )) && diff=0
  h=$(( diff / 3600 )); m=$(( (diff % 3600) / 60 ))
  if (( h > 0 )); then printf '%dh%02dm' "$h" "$m"; else printf '%dm' "$m"; fi
}

hum() {
  awk -v n="${1:-0}" 'BEGIN{
    if (n>=1000000){ v=n/1000000; if (v==int(v)) printf "%dM",v; else printf "%.1fM",v }
    else if (n>=1000){ printf "%dk", int(n/1000+0.5) }
    else printf "%d", n
  }'
}

FILLED=$(awk -v p="${CTX_PCT:-0}" 'BEGIN{f=int(p/10+0.5); if(f<0)f=0; if(f>10)f=10; print f}')
BAR=""
for ((i=0; i<10; i++)); do
  if (( i < FILLED )); then BAR+="*"; else BAR+="·"; fi
done
CTX_COL=$(color_of "$(heat "$CTX_PCT")")
CTX_PCT_INT=$(printf '%.0f' "${CTX_PCT:-0}" 2>/dev/null)
CTX_STR="${CTX_COL}[${BAR}]${R} ${CTX_PCT_INT}% ${DIM}$(hum "$CTX_USED")/$(hum "$CTX_SIZE")${R}"

if [ -n "$H5_PCT" ]; then
  h5_int=$(printf '%.0f' "$H5_PCT" 2>/dev/null)
  h5_col=$(color_of "$(heat "$H5_PCT")")
  h5_time=$(reset_time "$H5_RESET")
  if [ -n "$h5_time" ]; then
    H5_STR="${h5_col}5h ${h5_int}%${R} ${DIM}${h5_time}${R}"
    h5_left=$(time_left "$H5_RESET")
    [ -n "$h5_left" ] && H5_STR+=" ${GRAY}(${h5_left})${R}"
  else
    H5_STR="${h5_col}5h ${h5_int}%${R}"
  fi
else
  H5_STR="${DIM}5h --${R}"
fi

if [ -n "$D7_PCT" ]; then
  d7_int=$(printf '%.0f' "$D7_PCT" 2>/dev/null)
  d7_col=$(color_of "$(heat "$D7_PCT")")
  D7_STR="${d7_col}7d ${d7_int}%${R}"
else
  D7_STR="${DIM}7d --${R}"
fi

if [ -n "$EFFORT" ]; then EFF_STR="${DIM}${EFFORT}${R}"; else EFF_STR="${DIM}-${R}"; fi

printf '%b' "${BOLD}${CYAN}${MODEL}${R}${SEP}${EFF_STR}${SEP}${CTX_STR}${SEP}${H5_STR} ${DIM}·${R} ${D7_STR}"
