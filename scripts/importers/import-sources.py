from pathlib import Path
import argparse,subprocess,sys

parser=argparse.ArgumentParser(description='Build the Scholion Scripture, lexicon, and alignment data pack.')
parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parent)
parser.add_argument('--skip-fetch',action='store_true')
args=parser.parse_args();scripts=Path(__file__).resolve().parent
phases=[] if args.skip_fetch else ['fetch-sources.py']
phases+=['normalize-translations.py','normalize-language.py','validate-translations.py','validate-pack.py']
for phase in phases:
 subprocess.run([sys.executable,str(scripts/phase),'--root',str(args.root.resolve())],check=True)
