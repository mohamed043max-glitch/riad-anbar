#!/bin/bash
set -e
D=/downloads; O=/workspace/riad-anbar/assets/img
mk(){ src=$1; name=$2; shift 2; for w in "$@"; do magick "$src" -resize ${w}x -strip -quality 80 -define webp:method=6 "$O/$name-$w.webp"; done; }
magick "$D/noon.png" -modulate 100,84 -sigmoidal-contrast 2,50% /tmp/noon-g.png
mk $D/hero-wide.png      hero    900 1400 2000
mk $D/hero-portrait.png  hero-p  750 1200
mk $D/rooftop.png        house   900 1400 2000
mk /tmp/noon-g.png       noon    900 1400 2000
mk $D/dawn.png           dawn    900 1400 2000
mk $D/dusk.png           dusk    900 1400 2000
mk $D/night.png          night   900 1400 2000
mk $D/room-olive.png     room1   900 1400 2000
mk $D/room-zellige.png   room2   900 1400 2000
mk $D/room-anbar.png     room3   900 1400 2000
mk $D/dining.png         dining  900 1400 2000
mk $D/medina.png         medina  900 1400 2000
mk $D/stair.png          g1      900
mk $D/detail-1.png       g2      900
mk $D/detail-2.png       g3      900
mk $D/detail-3.png       g4      900
mk $D/fountain.png       g5      900
mk $D/door.png           g6      900
echo built
