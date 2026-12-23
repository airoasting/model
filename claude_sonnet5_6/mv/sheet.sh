# 사용: bash sheet.sh 1,4,5.2  → work/sheet.jpg (3열)
node render.mjs sheet "$1" || exit 1
cd work; : > list.txt; for t in ${1//,/ }; do echo "file 'f-$t.jpg'" >> list.txt; done
n=$(wc -l < list.txt); ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -vf "scale=640:360,tile=3x$(( (n+2)/3 ))" -frames:v 1 sheet.jpg
