"""Codex-in UI nümunəsindən (ui-preview/styles.css) anqar ekranının qaydalarını src/styles/hangar.css-ə köçürür.

  python tools/ui/port_hangar_css.py ui-preview/styles.css src/styles/hangar.css

Hər seçici #menuScr altına salınır (oyunun qalan CSS-i ilə toqquşmasın), :root dəyişənləri də #menuScr-ə keçir,
şriftlər oyundakı @fontsource adlarıdır, animasiya adlarına 'cx-' prefiksi qoyulur.
"""
import re
import sys

src, dst = sys.argv[1], sys.argv[2]
css = open(src, encoding='utf8').read()
css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)

KEEP = ['lobby', 'hangar-art', 'ambient', 'topbar', 'brand', 'player-bar', 'profile', 'player-stat', 'icon-button',
        'main-nav', 'nav-item', 'nav-rule', 'hangar-view', 'chapter-label', 'tiny-line', 'chapter-desc',
        'vehicle-marker', 'hero-bottom', 'supplies-preview', 'chest', 'faction-card', 'faction-icon', 'chevrons',
        'battle-cta', 'lobby-footer', 'prototype-label', 'footer-location', '.panel', '.eyebrow', '.primary',
        '.gold', '.teal', '.view', 'data-faction', ':root']
DROP = ['battle-world', 'battle-top', 'world-unit', 'troop', 'mission', 'campaign', 'supply-card', 'supply-note',
        'modal', 'toast', 'rotate', 'minimap', 'command', 'selection', 'production', 'queue', 'objective',
        'content-view', 'section-heading', 'faction-option', 'sample-note', 'sprite', 'battle-hint', 'battle-demo',
        'battle-clock', 'battle-objective', 'battle-resources', '.screen', 'body', 'build-tab', 'mini-', 'terrain',
        'entities', 'marker-', 'health', 'commands', 'secondary', 'reward', 'stat-bar', 'map-grid', 'route']


def rules(text):
    out, i = [], 0
    while True:
        j = text.find('{', i)
        if j < 0:
            return out
        d, k = 1, j + 1
        while d:
            d += {'{': 1, '}': -1}.get(text[k], 0)
            k += 1
        out.append((text[i:j].strip(), text[j + 1:k - 1]))
        i = k


def scope(sel):
    out = []
    for s in sel.split(','):
        s = s.strip()
        if s == ':root':
            out.append('#menuScr')
        elif re.match(r'\.lobby(?![\w-])', s):
            out.append('#menuScr' + s[len('.lobby'):])
        elif s.startswith('[data-faction'):
            m = re.match(r'(\[data-faction=[^\]]+\])(.*)', s)
            out.append('#menuScr' + m.group(1) + m.group(2))
        else:
            out.append('#menuScr ' + s)
    return ','.join(out)


def wanted(sel):
    parts = [p for p in sel.split(',') if any(k in p for k in KEEP) and not any(k in p for k in DROP)]
    return ','.join(parts)


def fix(body):
    body = body.replace("Barlow,'Arial Narrow',sans-serif", "'Barlow Condensed','Arial Narrow',sans-serif")
    body = body.replace('Nunito,Arial,sans-serif', "'Nunito Sans',Arial,sans-serif")
    body = re.sub(r"url\('assets/hangar\.png'\)", "url('../assets/ui/hangar.webp')", body)
    return re.sub(r'animation:([a-z-]+)', r'animation:cx-\1', body)


def emit(rs):
    out = []
    for sel, body in rs:
        if sel.startswith('@font-face'):
            continue
        if sel.startswith('@keyframes'):
            out.append(f"@keyframes cx-{sel.split()[1]}{{{body}}}")
        elif sel.startswith('@media'):
            inner = emit(rules(body))
            if inner:
                out.append(f'{sel}{{\n' + '\n'.join(inner) + '\n}')
        else:
            w = wanted(sel)
            if w:
                out.append(f'{scope(w)}{{{fix(body)}}}')
    return out


head = ('/* Avtomatik yaradılıb: tools/ui/port_hangar_css.py (Codex-in ui-preview/styles.css). Əl ilə dəyişmə —\n'
        '   düzəlişlər src/styles/hangar-fix.css-ə. */\n')
open(dst, 'w', encoding='utf8', newline='\n').write(head + '\n'.join(emit(rules(css))) + '\n')
print(dst)
