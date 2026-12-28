#!/usr/bin/env bash
set -euo pipefail
# Mesma trilha 10s nas 3 rotas: Mira 0-4.42, Nick 4.5-7.17, silencio/reacao ate 10s. Loudnorm final no QA.
ffmpeg -y -i shared/mira.wav -i shared/luta.wav -filter_complex "[0:a]aresample=48000,apad=whole_dur=4.5[a];[1:a]aresample=48000,adelay=4500|4500,apad=whole_dur=10[b];[a][b]amix=inputs=2:duration=longest,atrim=0:10,loudnorm=I=-14:TP=-1.5:LRA=11[out]" -map "[out]" -ar 48000 shared/dialog-10s.wav
