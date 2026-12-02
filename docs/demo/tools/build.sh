set -e
cd /workspace/kiroween/video
ff(){ ffmpeg -y -loglevel error -f concat -safe 0 -i $1 -vf "fps=30,scale=1920:1080,format=yuv420p" -c:v libx264 -preset veryfast -crf 22 $2; }
ff app/list.txt seg-app.mp4
ff app2/list.txt seg-app2.mp4
mk(){ out=$(python3 -c "print($2-0.4)"); ffmpeg -y -loglevel error -loop 1 -t $2 -i cards/$1.png -vf "scale=1920:1080,fps=30,format=yuv420p,fade=t=in:st=0:d=0.4,fade=t=out:st=$out:d=0.4" -c:v libx264 -preset veryfast -crf 22 seg-$1.mp4; }
: > all.txt; echo "file 'seg-app.mp4'" >> all.txt; echo "file 'seg-app2.mp4'" >> all.txt
for c in "c0-kiro 4" "c1-spec 8" "c1b-cite 7" "c2-steering 8" "c3-hook 10" "c4-agent-mcp 8" "c5-verify 11" "c6-tests 4" "c9-end 8"; do set -- $c; mk $1 $2; echo "file 'seg-$1.mp4'" >> all.txt; done
ffmpeg -y -loglevel error -f concat -safe 0 -i all.txt -c copy sovereign-library-demo.mp4
ffprobe -v error -show_entries format=duration -of csv=p=0 sovereign-library-demo.mp4
