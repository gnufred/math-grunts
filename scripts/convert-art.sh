#!/usr/bin/env bash
# Adapted from the DH Rebirth converter. See convert-art.LICENSE for its MIT notice.
set -euo pipefail

replace=false
collection=portraits
width=512
height=512
crop=

usage() {
  printf 'Usage: npm run art:convert -- [--dossier] [--replace] [--crop WxH+X+Y] <source-image> <pilot-id>\n' >&2
  exit 2
}

while (( $# )); do
  case $1 in
    --replace) replace=true ;;
    --dossier) collection=dossiers; width=768; height=1152 ;;
    --crop)
      if (( $# < 2 )) || [[ ! $2 =~ ^([1-9][0-9]*)x([1-9][0-9]*)\+(0|[1-9][0-9]*)\+(0|[1-9][0-9]*)$ ]]; then
        usage
      fi
      crop=$2
      crop_width=${BASH_REMATCH[1]}
      crop_height=${BASH_REMATCH[2]}
      crop_x=${BASH_REMATCH[3]}
      crop_y=${BASH_REMATCH[4]}
      shift
      ;;
    --) shift; break ;;
    *) break ;;
  esac
  shift
done

if (( $# != 2 )); then usage; fi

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
if ! command -v magick >/dev/null; then
  printf 'Install ImageMagick 7 before cropping artwork.\n' >&2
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

# Honor embedded orientation before measuring the requested crop rectangle.
crop_args=()
if [[ -n $crop ]]; then
  source_size=$(magick "${source_image}[0]" -auto-orient -format '%w %h' info:)
  read -r source_width source_height <<< "$source_size"
  if (( crop_x + crop_width > source_width || crop_y + crop_height > source_height )); then
    printf 'Crop %s extends outside the %s × %s source image.\n' "$crop" "$source_width" "$source_height" >&2
    exit 2
  fi
  crop_args=(-crop "$crop" +repage)
fi

temporary=$(mktemp -d "$art_dir/.convert.XXXXXXXX")
cleanup() {
  rm -f -- "$temporary/$filename" "$temporary/crop.png"
  rmdir -- "$temporary"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

size=${width}x${height}
magick "${source_image}[0]" -auto-orient +repage "${crop_args[@]}" -colorspace sRGB \
  -resize "$size^" -gravity center -extent "$size" -strip "$temporary/crop.png"
cwebp_settings=(-preset picture -q 82 -m 6 -sharp_yuv -mt -quiet)
cwebp "${cwebp_settings[@]}" "$temporary/crop.png" -o "$temporary/$filename"

# Encode in the destination directory first so the final path is published
# atomically. A hard link keeps new conversions from overwriting a portrait.
if [[ $replace == true ]]; then
  mv -f -- "$temporary/$filename" "$art_dir/"
else
  ln -- "$temporary/$filename" "$art_dir/"
fi
printf 'Wrote public/%s/%s\n' "$collection" "$filename"
