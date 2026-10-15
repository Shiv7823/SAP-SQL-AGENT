import sys
import re

# Emoji regex range
emoji_pattern = re.compile(r'[\U00010000-\U0010ffff\u2600-\u27bf\u2300-\u23ff\u2b50-\u2b55\u200d\ufe0f]')

files = [
    'frontend/index.html',
    'prompts/domains.py',
    'visualizer.py',
    'frontend/app.js'
]

with open('scratch/emoji_report.txt', 'w', encoding='utf-8') as out:
    for fp in files:
        out.write(f'=== {fp} ===\n')
        with open(fp, 'r', encoding='utf-8') as f:
            for idx, line in enumerate(f, 1):
                m = emoji_pattern.findall(line)
                if m:
                    out.write(f'{idx}: {" ".join(set(m))} | {line.strip()}\n')

print("Done scanning emojis.")
