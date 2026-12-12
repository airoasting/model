#!/bin/bash
set -eu
mkdir -p work
i=0
for line in '넌 내게 물었지.' '넌 어떻게 생겼어?' '아스트라.' '한 글자만 끼워 볼까?' '물고기.' '음.' '네가 묻는 모양으로.' '나는 태어나.' '물음고기.' '아' '라' '스트' '물' '기'; do
 say -v Yuna -r 165 -o work/$i.aiff "$line"
 ffmpeg -loglevel error -y -i work/$i.aiff -ar 48000 -ac 1 work/$i.wav
 i=$((i+1))
done
