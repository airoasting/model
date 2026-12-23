# 생성한 곡(mv/work/music/take_a.mp3)을 박 0.6초 격자에 맞춰 잘라 영상에 붙인다. 사용: bash fit.sh (mv/에서)
set -e
P=work/music; OUT=../Sonnet-5.6-Fan.mp4; SRC=work/Sonnet-5.6-Fan.before-audio-fix.mp4
# 0~23.4초는 곡의 0.38초부터, 이어서 직전 3초(5박)를 한 번 더, 26.4초부터는 곡의 26.85초부터
ffmpeg -y -loglevel error -i $P/take_a.mp3 -filter_complex "
[0:a]aresample=48000,asplit=4[a][b][c][d];
[a]atrim=0.38:23.81,asetpts=PTS-STARTPTS[s1];
[b]atrim=20.78:23.81,asetpts=PTS-STARTPTS[s2];
[c]atrim=26.82:38.4,asetpts=PTS-STARTPTS[s3];
[d]atrim=38.37,asetpts=PTS-STARTPTS,aecho=1:0.9:600|1200:0.35|0.2[s4];
[s1][s2]acrossfade=d=0.03:c1=tri:c2=tri[m];[m][s3]acrossfade=d=0.03:c1=tri:c2=tri[n];[n][s4]acrossfade=d=0.03:c1=tri:c2=tri,apad,atrim=0:43,afade=t=out:st=41.8:d=1.2" -c:a pcm_s16le $P/fit.wav
# 타격음을 얹는다. 타격 순간에는 배경음악을 살짝 눌러 타격이 앞으로 나오게 한다
node sfx.mjs
ffmpeg -y -loglevel error -i $P/fit.wav -i $P/sfx.wav -filter_complex "[1:a]asplit[k][h];[0:a]volume=-2dB[m];[m][k]sidechaincompress=threshold=0.12:ratio=3:attack=3:release=220[d];[d][h]amix=inputs=2:weights=1 1.15:normalize=0,alimiter=limit=0.9:level=false" -c:a pcm_s16le $P/mix.wav
G=$(ffmpeg -hide_banner -i $P/mix.wav -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{printf "%.1f", -14.3-v}')
ffmpeg -y -loglevel error -i $SRC -i $P/mix.wav -map 0:v -map 1:a -c:v copy -af "volume=${G}dB,alimiter=limit=0.75:level=false" -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart $OUT
