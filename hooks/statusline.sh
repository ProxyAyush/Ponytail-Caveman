#!/usr/bin/env bash
PONY_FLAG="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/.ponytail-active"
CAVE_FLAG="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/.caveman-active"

PONY=""
CAVE=""

if [ -f "$PONY_FLAG" ] && [ ! -L "$PONY_FLAG" ]; then
  MODE=$(head -c 16 "$PONY_FLAG" 2>/dev/null | tr -d '[:space:]' | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9-')
  if [[ "$MODE" =~ ^(lite|full|ultra|review)$ ]]; then
    PONY="PONYTAIL:${MODE^^}"
  fi
fi

if [ -f "$CAVE_FLAG" ] && [ ! -L "$CAVE_FLAG" ]; then
  MODE=$(head -c 16 "$CAVE_FLAG" 2>/dev/null | tr -d '[:space:]' | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9-')
  if [[ "$MODE" =~ ^(lite|full|ultra|wenyan-lite|wenyan|wenyan-full|wenyan-ultra|commit|review|compress)$ ]]; then
    CAVE="CAVEMAN:${MODE^^}"
  fi
fi

if [ -n "$PONY" ] && [ -n "$CAVE" ]; then
  printf '\033[38;5;108m[%s|\033[38;5;172m%s]\033[0m' "$PONY" "$CAVE"
elif [ -n "$PONY" ]; then
  printf '\033[38;5;108m[%s]\033[0m' "$PONY"
elif [ -n "$CAVE" ]; then
  printf '\033[38;5;172m[%s]\033[0m' "$CAVE"
fi
