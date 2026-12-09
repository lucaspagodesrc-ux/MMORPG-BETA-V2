# põe (ou troca) o bloco do Arquipélago Celeste no rules.js, com os pontos do gerador (place_ce.json)
import sys, json, re, os
rules, place = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
blk = open(os.path.join(here, 'bloco_ce.js'), encoding='utf-8').read().replace('__PLACE__', json.dumps(json.load(open(place)), ensure_ascii=False, separators=(',', ':')))
s = open(rules, encoding='utf-8').read()
a, b = '/* ===== v4.8: ARQUIPÉLAGO CELESTE', '/* ===== fim ARQUIPÉLAGO CELESTE ===== */'
if a in s:
    i = s.index(a); j = s.index(b) + len(b); s = s[:i] + blk.rstrip('\n') + s[j:]
else:
    k = s.index("NPCS.push({ id: 'asas'"); s = s[:k] + blk + s[k:]
open(rules, 'w', encoding='utf-8').write(s); print('ok', len(blk))
