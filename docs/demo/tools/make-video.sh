# Rebuild the demo video (run from an empty work folder). Needs node, python3 (Pillow, kokoro-onnx), ffmpeg, google-chrome.
# Kokoro model files are not in the repo; point tts.py at kokoro-v1.0.onnx and voices-v1.0.bin.
set -e
T=/path/to/sovereign-library/docs/demo/tools; U=https://sovereign-library.onrender.com/
mkdir -p audio rec cards steps
cp $T/script.json .
python3 $T/../tools/tts.py af_heart 0.96            # audio/*.wav + script.timed.json
python3 $T/gen_steps.py script.timed.json steps
(cd /path/to/sovereign-library && node --test 2>&1 | grep -E "^ℹ (tests|suites|pass|fail|duration)"; node scripts/validate.mjs) > testout.txt
python3 $T/mkcards.py /path/to/sovereign-library cards
for s in s1 s2; do node $T/record.mjs $U rec/$s steps/$s.json; done
node $T/record.mjs ${U}#passage-3 rec/s3 steps/s3.json
node $T/record.mjs ${U}#passage-3 rec/s4 steps/s4.json
node $T/record.mjs ${U}#passage-2 rec/s5 steps/s5.json
REC_W=390 REC_H=844 REC_DPR=2 node $T/record.mjs ${U}#passage-3 rec/s6 steps/s6.json
cp $T/build.py . && python3 build.py "$PWD" sovereign-library-demo.mp4
ffprobe -v error -show_entries format=duration -of csv=p=0 sovereign-library-demo.mp4
