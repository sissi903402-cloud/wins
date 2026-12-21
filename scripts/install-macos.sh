#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source_dir="$repo_root/skills"
target_dir="${CODEX_SKILLS_DIR:-$HOME/.agents/skills}"
timestamp="$(date +%Y%m%d-%H%M%S)"
backup_dir="${target_dir%/}-backup-$timestamp-$$"
python3 "$repo_root/scripts/verify.py"
[[ "$(cd "$source_dir" && pwd -P)" != "$(cd "$target_dir" 2>/dev/null && pwd -P)" ]] || exit 1
backed_up=0

mkdir -p "$target_dir"

for skill_dir in "$source_dir"/*; do
  [[ -d "$skill_dir" && -f "$skill_dir/SKILL.md" ]] || continue
  name="$(basename "$skill_dir")"
  destination="$target_dir/$name"

  if [[ -L "$destination" && "$(readlink "$destination")" == "$skill_dir" ]]; then
    printf '已链接: %s\n' "$name"
    continue
  fi

  if [[ -e "$destination" || -L "$destination" ]]; then
    mkdir -p "$backup_dir"
    mv "$destination" "$backup_dir/$name"
    backed_up=1
  fi

  ln -s "$skill_dir" "$destination"
  printf '已安装: %s\n' "$name"
done

if [[ "$backed_up" -eq 1 ]]; then
  printf '原有 Skill 已备份到: %s\n' "$backup_dir"
fi

printf '完成。请重启 Codex 并开启新会话。\n'

