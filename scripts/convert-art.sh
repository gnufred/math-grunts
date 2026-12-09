#!/usr/bin/env bash
# Adapted from the DH Rebirth converter. See convert-art.LICENSE for its MIT notice.
set -euo pipefail

replace=false
collection=portraits
width=512
while (( $# )); do
  case $1 in
    --replace) replace=true ;;
    --dossier) collection=dossiers; width=768 ;;
    --) shift; break ;;
    *) break ;;
  esac
  shift
done

if (( $# != 2 )); then
  printf 'Usage: npm run art:convert -- [--dossier] [--replace] <source-image> <pilot-id>\n' >&2
  exit 2
fi

source_image=$1
id=$2
if [[ ! -f $source_image ]]; then
  printf 'Source image not found: %s\n' "$source_image" >&2
  exit 1
fi
if [[ ! $id =~ ^[a-z0-9][a-z0-9_-]*$ ]]; then
  printf 'Expected a lowercase pilot ID, for example vesper.\n' >&2
  exit 2
fi
if ! command -v cwebp >/dev/null; then
  printf 'Install cwebp from the libwebp tools before converting artwork.\n' >&2
  exit 1
fi

[[ $source_image == /* ]] || source_image=$PWD/$source_image
public_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../public" && pwd -P)
art_dir=$public_dir/$collection
mkdir -p -- "$art_dir"
filename=$id.webp
output=$art_dir/$filename
if [[ $source_image -ef $output ]]; then
  printf 'Use a master image as the source for public/%s/%s.\n' "$collection" "$filename" >&2
  exit 1
fi
if [[ -L $output || ( -e $output && ! -f $output ) ]]; then
  printf 'Expected a regular file at public/%s/%s.\n' "$collection" "$filename" >&2
  exit 1
fi
if [[ -e $output && $replace == false ]]; then
  printf 'Art already exists: public/%s/%s. Use --replace to regenerate it.\n' "$collection" "$filename" >&2
  exit 1
fi

temporary=$(mktemp -d "$art_dir/.convert.XXXXXXXX")
cleanup() {
  rm -f -- "$temporary/$filename"
  rmdir -- "$temporary"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

cwebp_settings=(-preset picture -q 82 -m 6 -sharp_yuv -mt -quiet)
cwebp "${cwebp_settings[@]}" -resize "$width" 0 "$source_image" -o "$temporary/$filename"

# Encode in the destination directory first so the final path is published
# atomically. A hard link keeps new conversions from overwriting a portrait.
if [[ $replace == true ]]; then
  mv -f -- "$temporary/$filename" "$art_dir/"
else
  ln -- "$temporary/$filename" "$art_dir/"
fi
printf 'Wrote public/%s/%s\n' "$collection" "$filename"
