"""Mockups of PoopCheck screens for the website's app update posts.

Not screenshots: HTML drawn from the app's own components (sizes, colours,
fonts and English strings, read from the app repo), with made-up data. Use
them when nobody has sent real screenshots of a feature. A caption under a
mockup says "Illustration with sample data".

    python3 scripts/app-mockups/build.py      # writes one .html per picture into out/
    scripts/app-mockups/render.sh             # turns each into a 2x PNG with Chrome

Then copy the PNGs you need to public/images/updates/<changelog_id>/.

To draw a new screen, read its component in the app repo first (StyleSheet
values, the theme colours in src/constants/THEME.ts, the strings in
src/i18n/locales/en.json) and reuse the pieces below: the phone frame, the
status bar, the dashboard header, the streak badge. Never a real stool photo:
the camera pictures use a drawing in the app's own drawing colours
(COLORS.guidePhoto).

First written 2026-12-11 for the 175.0 posts: Streaks, the Dark Mode switch
and the camera's photo guide.
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
APP_REPO = os.environ.get('POOPCHECK_APP_REPO', os.path.expanduser('~/Desktop/PoopCheck'))
FONTS = os.path.join(APP_REPO, 'android/app/src/main/assets/fonts')

LIGHT = dict(page='#FFFFFF', card='#F5F2E9', fg='#121212', fg2='#666666', link='#244159',
             border='#D0D0D0', divider='#F5F2E9', thumb='#CBCBCB')
DARK = dict(page='#121212', card='#1E1E1E', fg='#FFFFFF', fg2='#A3A3A3', link='#8DB4D9',
            border='#3A3A3A', divider='#2A2A2A', thumb='#CBCBCB')

DROP = 'M19.9602 6.95618C19.9602 6.95618 9.11035 13.7373 9.11035 22.2736C9.11035 28.257 13.9768 33.1235 19.9602 33.1235C25.9436 33.1235 30.8101 28.257 30.8101 22.2736C30.8101 13.7373 19.9602 6.95618 19.9602 6.95618Z'

DISC = dict(day=['#D4FFE3', '#A3FFBF', '#9BF0FF'],
            week=['#B9BDC3', '#F4F5F7', '#A9AEB5', '#E9EBEE', '#BFC3C9'],
            month=['#E7B949', '#FFF0B0', '#D49B2A', '#FBE08A', '#C98E22'],
            legend=['#1A1A1A', '#3A3A3A', '#111111'])
RIM = dict(day='#6FCFA4', week='#8E939A', month='#A9761A', legend='#E7B949')
INK = dict(day='#121212', week='#121212', month='#3A2A06', legend='#E7B949')

BASE_CSS = f"""
@font-face {{ font-family: Inter; font-weight: 400; src: url('file://{FONTS}/Inter-Regular.ttf'); }}
@font-face {{ font-family: Inter; font-weight: 500; src: url('file://{FONTS}/Inter-Medium.ttf'); }}
@font-face {{ font-family: Inter; font-weight: 600; src: url('file://{FONTS}/Inter-SemiBold.ttf'); }}
@font-face {{ font-family: Inter; font-weight: 700; src: url('file://{FONTS}/Inter-Bold.ttf'); }}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{ background: transparent; }}
body {{ font-family: Inter, sans-serif; -webkit-font-smoothing: antialiased; }}
.phone {{ position: relative; width: 390px; overflow: hidden; border-radius: 44px;
         border: 1px solid #2f2f2f; }}
.status {{ height: 54px; display: flex; align-items: flex-end; justify-content: space-between;
          padding: 0 32px 10px; font-weight: 600; font-size: 16px; letter-spacing: -0.3px; }}
.status .right {{ display: flex; gap: 6px; align-items: center; }}
.sectionTitle {{ font-weight: 700; font-size: 14px; line-height: 16px; letter-spacing: -0.56px; }}
.tagLink {{ font-weight: 700; font-size: 14px; line-height: 24px; letter-spacing: -0.56px; }}
.ctaText {{ font-weight: 600; font-size: 16px; line-height: 24px; letter-spacing: -0.64px; }}
.bodySmall {{ font-weight: 500; font-size: 14px; line-height: 16px; letter-spacing: -0.56px; }}
.disclaimer {{ font-weight: 500; font-size: 12px; line-height: 16px; letter-spacing: -0.48px; }}
"""


def status_bar(color):
    return f"""<div class="status" style="color:{color}"><span>9:41</span>
<span class="right">
<svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="{color}"/><rect x="5" y="5" width="3" height="7" rx="1" fill="{color}"/><rect x="10" y="2.5" width="3" height="9.5" rx="1" fill="{color}"/><rect x="15" y="0" width="3" height="12" rx="1" fill="{color}"/></svg>
<svg width="27" height="13" viewBox="0 0 27 13"><rect x="0.5" y="0.5" width="23" height="12" rx="3.5" fill="none" stroke="{color}" opacity="0.4"/><rect x="2" y="2" width="18" height="9" rx="2" fill="{color}"/><rect x="25" y="4" width="2" height="5" rx="1" fill="{color}" opacity="0.5"/></svg>
</span></div>"""


def badge(tier, size, uid):
    stops = DISC[tier]
    rim = max(1, size / 40)
    st = ''.join(f'<stop offset="{i / (len(stops) - 1)}" stop-color="{c}"/>' for i, c in enumerate(stops))
    g = size * 0.56
    off = (size - g) / 2
    return f"""<svg width="{size}" height="{size}" viewBox="0 0 {size} {size}" style="flex:none">
<defs><linearGradient id="d{uid}" x1="0" y1="0" x2="1" y2="1">{st}</linearGradient></defs>
<circle cx="{size / 2}" cy="{size / 2}" r="{size / 2 - rim / 2}" fill="url(#d{uid})" stroke="{RIM[tier]}" stroke-width="{rim}"/>
<g transform="translate({off} {off}) scale({g / 40})"><path d="{DROP}" fill="{INK[tier]}"/></g></svg>"""


def week_strip(t, states):
    names = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
    cols = []
    for i, (n, s) in enumerate(zip(names, states)):
        filled = s in ('counted', 'todayCounted')
        today = s in ('today', 'todayCounted')
        style = f"width:24px;height:24px;border-radius:12px;overflow:hidden;position:relative;"
        if s == 'missed':
            style += f"border:1.5px dashed {t['border']};"
        else:
            style += f"background:{t['card']};"
        if today:
            style += f"border:2px solid {t['fg']};"
        fill = ('<div style="position:absolute;inset:0;border-radius:12px;'
                'background:linear-gradient(135deg,#5FE39A,#3FD3F0)"></div>') if filled else ''
        label_color = t['fg'] if today else t['fg2']
        cols.append(f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px">'
                    f'<div style="{style}">{fill}</div>'
                    f'<span class="disclaimer" style="color:{label_color}">{n}</span></div>')
    return f'<div style="display:flex;justify-content:space-between">{"".join(cols)}</div>'


def chevron(color):
    return (f'<svg width="16" height="16" viewBox="0 0 16 16" style="margin-left:2px"><path d="M6 3.5 10.5 8 6 12.5" '
            f'fill="none" stroke="{color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>')


def streaks_section(t, uid):
    return f"""<div style="padding:0 20px;margin-top:28px">
  <div style="display:flex;justify-content:space-between;align-items:center;min-height:24px;margin-bottom:7px">
    <span class="sectionTitle" style="color:{t['fg']}">STREAKS</span>
    <span class="tagLink" style="color:{t['link']};display:flex;align-items:center">How streaks work{chevron(t['link'])}</span>
  </div>
  <div style="height:1px;background:{t['divider']};margin-right:-20px;margin-bottom:16px"></div>
  <div style="display:flex;flex-direction:column;gap:16px">
    <div style="display:flex;align-items:center;gap:8px">
      {badge('week', 32, uid)}
      <div><div class="ctaText" style="color:{t['fg']}">9-day streak</div>
      <div class="bodySmall" style="color:{t['fg2']}">Next: Week 2 in 5 days</div></div>
    </div>
    {week_strip(t, ['counted', 'counted', 'missed', 'counted', 'todayCounted', 'future', 'future'])}
  </div>
</div>"""


MOON = ('<path d="M10.2 8.9A4.6 4.6 0 0 1 5.1 3.8 4.6 4.6 0 1 0 10.2 8.9Z" {attrs}/>')


def dark_switch(on):
    ring = '' if on else 'box-shadow: inset 0 0 0 1.6px #A3FFBF;'
    track_bg = 'linear-gradient(45deg,#9BF0FF,#A3FFBF)' if on else '#FFFFFF'
    left = 56 - 24 - 4 if on else 4
    moon = (MOON.format(attrs='fill="url(#mg)"') if on
            else MOON.format(attrs='fill="none" stroke="#FFFFFF" stroke-width="1.2" stroke-linejoin="round"'))
    return f"""<div style="position:relative;width:56px;height:32px;border-radius:16px;background:{track_bg};{ring}">
  <div style="position:absolute;top:4px;left:{left}px;width:24px;height:24px;border-radius:12px;background:#000;display:flex;align-items:center;justify-content:center">
    <svg width="14" height="14" viewBox="0 0 14 14"><defs><linearGradient id="mg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#9BF0FF"/><stop offset="1" stop-color="#A3FFBF"/></linearGradient></defs>{moon}</svg>
  </div></div>"""


GEAR = """<div style="width:32px;height:32px;border-radius:16px;background:#fff;box-shadow:inset 0 0 0 1.6px #A3FFBF;display:flex;align-items:center;justify-content:center">
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#121212" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.5-2-3.4-2.3.9a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4l-.5 2.5a7.6 7.6 0 0 0-2.6 1.5l-2.3-.9-2 3.4 2 1.5a7.6 7.6 0 0 0 0 3l-2 1.5 2 3.4 2.3-.9a7.6 7.6 0 0 0 2.6 1.5l.5 2.5h4l.5-2.5a7.6 7.6 0 0 0 2.6-1.5l2.3.9 2-3.4z"/></svg></div>"""


def header(dark_on):
    return f"""<div style="background:#121212;padding:0 20px 24px;height:160px">
  {''}
  <div style="display:flex;justify-content:flex-end;align-items:center;gap:8px;padding-top:8px;margin-bottom:16px">
    <div style="height:32px;padding:0 16px;border-radius:16px;background:#fff;border:2px solid #A3FFBF;display:flex;align-items:center;font-weight:700;font-size:12px;letter-spacing:-0.48px;color:#121212">SOFTai Chat</div>
    {dark_switch(dark_on)}
    {GEAR}
  </div>
  <div style="display:flex;align-items:center;gap:16px">
    <div style="width:80px;height:80px;border-radius:40px;padding:2px;background:linear-gradient(60deg,#9BF0FF,#FCFF59)">
      <div style="width:100%;height:100%;border-radius:38px;background:#2A2A2A;display:flex;align-items:center;justify-content:center;color:#fff;font-size:30px;font-weight:500">A</div></div>
    <div><div style="color:#fff;font-size:24px;line-height:32px;letter-spacing:-1.2px">@alex</div>
    <div style="font-weight:500;font-size:16px;line-height:24px;background:linear-gradient(90deg,#9BF0FF,#A3FFBF);-webkit-background-clip:text;color:transparent">View Public Profile</div></div>
  </div>
</div>"""


def dashboard(t, dark_on, uid, height=470):
    return f"""<div class="phone" style="height:{height}px;background:{t['page']};border-bottom-left-radius:0;border-bottom-right-radius:0;border-bottom:none">
  <div style="background:#121212">{status_bar('#FFFFFF')}</div>
  {header(dark_on)}
  {streaks_section(t, uid)}
  <div style="position:absolute;left:0;right:0;bottom:0;height:56px;background:linear-gradient(to bottom,transparent,{t['page']})"></div>
</div>"""


def page(body, width, height, extra_css=''):
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}
body {{ width:{width}px; height:{height}px; display:flex; align-items:flex-start; justify-content:center; padding:16px; }}
{extra_css}</style></head><body>{body}</body></html>"""


def rule(icon, title, body, extra=''):
    return f"""<div style="display:flex;gap:12px;padding:14px 0;border-bottom:1px solid #F5F2E9">
  <div style="width:40px;flex:none;display:flex;justify-content:center;padding-top:2px">{icon}</div>
  <div style="flex:1"><div class="ctaText" style="color:#121212">{title}</div>
  <div class="bodySmall" style="color:#666;line-height:19px;margin-top:2px">{body}</div>{extra}</div></div>"""


def how_it_works():
    ring = '<div style="width:32px;height:32px;border-radius:16px;background:#CBCBCB;box-shadow:inset 0 0 0 3px #fff,0 0 0 2px #3FD3F0"></div>'
    kept = ('<div style="position:relative;width:40px;height:28px;display:flex;align-items:center;justify-content:center">'
            '<div style="position:absolute;left:0;right:0;top:12px;height:4px;border-radius:2px;background:linear-gradient(90deg,#5FE39A,#3FD3F0)"></div>'
            '<div style="position:relative;width:28px;height:28px;border-radius:14px;background:#fff;border:1.5px dashed #3FD3F0"></div></div>')
    arcs = ('<svg width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="10" fill="#CBCBCB"/>'
            '<defs><linearGradient id="arc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5FE39A"/><stop offset="1" stop-color="#3FD3F0"/></linearGradient></defs>'
            '<g fill="none" stroke="url(#arc)" stroke-width="2.4" stroke-linecap="round">'
            '<path d="M16 2.5a13.5 13.5 0 0 1 11 5.6"/><path d="M29.3 13.5a13.5 13.5 0 0 1-3.4 11.7"/><path d="M21 28.6a13.5 13.5 0 0 1-12.300-1.300"/></g></svg>')
    sparkle = ('<div style="width:32px;height:32px;border-radius:16px;background:linear-gradient(60deg,#9BF0FF,#FCFF59);display:flex;align-items:center;justify-content:center">'
               '<svg width="18" height="18" viewBox="0 0 24 24"><path d="M12 2.5c.5 5.200 4.300 9 9.500 9.500-5.200.5-9 4.300-9.500 9.500-.5-5.200-4.300-9-9.500-9.500 5.200-.5 9-4.300 9.500-9.500Z" fill="#121212"/></svg></div>')
    ladder_items = [('day', 'Day 3', '+10 pts'), ('week', 'Week 1', '+30 pts'),
                    ('month', '1 month', '+100 pts'), ('legend', '100 days', '+300 pts')]
    ladder = '<div style="display:flex;justify-content:space-between;margin-top:12px;padding-right:8px">' + ''.join(
        f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px">{badge(tier, 40, "l" + tier)}'
        f'<span class="disclaimer" style="color:#121212;font-weight:600">{label}</span>'
        f'<span class="disclaimer" style="color:#666">{pts}</span></div>' for tier, label, pts in ladder_items) + '</div>'
    rules = ''.join([
        rule(ring, 'Log once a day', 'A photo, or tap "No poop today" when nothing happened. Both count.'),
        rule(kept, 'One empty day is OK', 'Two empty days in a row end the streak. Your points and badges stay.'),
        rule(badge('day', 32, 'r'), 'Your badge grows with you',
             "Mint after 3 days, steel after a week, gold after a month. Your level's symbol sits in the middle.", ladder),
        rule(arcs, 'Busy days show arcs', 'Each log adds an arc to that day, up to 3. The first 3 logs of a day earn points.'),
        rule(sparkle, 'Premium: a free pass each week',
             'With Premium, one missed day a week is covered automatically, and every point counts 2×.'),
    ])
    return f"""<div class="phone" style="height:844px;background:#121212">
  {status_bar('#FFFFFF')}
  <div style="padding:8px 20px 0"><svg width="24" height="24" viewBox="0 0 24 24" style="margin:8px 0"><path d="M6 6l12 12M18 6 6 18" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg></div>
  <div style="padding:4px 20px 0;color:#fff;font-size:32px;line-height:40px;letter-spacing:-1.28px">How streaks work</div>
  <div style="padding:8px 20px 20px;color:#A3A3A3;font-weight:500;font-size:16px;line-height:24px;letter-spacing:-0.64px">Log every day and your streak grows. That's really all.</div>
  <div style="position:absolute;left:0;right:0;top:214px;bottom:0;background:#fff;border-radius:24px 24px 0 0;padding:6px 20px 0">
    {rules}
  </div>
  <div style="position:absolute;left:0;right:0;bottom:0;background:#fff;padding:12px 20px 30px;border-top:1px solid #F5F2E9">
    <div style="height:48px;border-radius:12px;background:linear-gradient(60deg,#9BF0FF,#FCFF59);display:flex;align-items:center;justify-content:center" class="ctaText">Protect your streak with Premium</div>
    <div class="tagLink" style="text-align:center;color:#244159;margin-top:8px">Got it</div>
  </div>
</div>"""


def camera(ready):
    # Aim outline: the app's box is 2*84/220 of the seat width wide and
    # 2*100/262 of its height; the seat is 90% of the screen width.
    seat_w = 390 * 0.9
    seat_h = seat_w * 262 / 220
    w = 2 * 84 * seat_w / 220
    h = 2 * 100 * seat_h / 262
    cx, cy = 195, 350
    def ellipse(inset, attrs):
        return f'<ellipse cx="{cx}" cy="{cy}" rx="{w / 2 - inset}" ry="{h / 2 - inset}" fill="none" {attrs}/>'
    if ready:
        outline = (ellipse(4, 'stroke="#A3FFBF" stroke-width="4" opacity="0.6" filter="url(#glow)"') +
                   ellipse(4, 'stroke="#A3FFBF" stroke-width="2"'))
        chip_text, chip_style = 'Ready', 'border:1px solid #A3FFBF;color:#A3FFBF;'
        ring = ('<div style="position:absolute;inset:0;border-radius:49px;padding:3px;background:linear-gradient(135deg,#9BF0FF,#A3FFBF);'
                '-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;"></div>'
                '<div style="position:absolute;inset:0;border-radius:49px;box-shadow:0 0 24px 4px rgba(163,255,191,0.8)"></div>')
        stool_w, stool_x, stool_y, bowl_scale = 176, 107, 310, 0.9
    else:
        outline = (ellipse(0, 'stroke="rgba(255,255,255,0.85)" stroke-width="1.5" stroke-dasharray="8 8"') +
                   ellipse(8, 'stroke="rgba(255,255,255,0.6)" stroke-width="1" stroke-dasharray="2 6" stroke-dashoffset="5"'))
        chip_text, chip_style = 'Move closer', 'color:rgba(255,255,255,0.9);'
        ring = '<div style="position:absolute;inset:0;border-radius:49px;border:3px solid rgba(255,255,255,0.85)"></div>'
        stool_w, stool_x, stool_y, bowl_scale = 92, 149, 329, 0.56
    bw, bh = 330 * bowl_scale, 400 * bowl_scale
    bowl = f"""<div style="position:absolute;left:{195 - bw / 2 - 26 * bowl_scale}px;top:{cy - bh / 2 - 30 * bowl_scale}px;width:{bw + 52 * bowl_scale}px;height:{bh + 60 * bowl_scale}px;border-radius:50%;background:#FFFFFF;border:3px solid #141414"></div>
<div style="position:absolute;left:{195 - bw / 2}px;top:{cy - bh / 2}px;width:{bw}px;height:{bh}px;border-radius:50%;background:radial-gradient(ellipse at 50% 50%,#CBE4EE 0%,#CBE4EE 52%,#EEF3F4 53%,#EEF3F4 100%);border:3px solid #141414"></div>"""
    return f"""<div class="phone" style="height:770px;background:#DDE8D5;border-bottom-left-radius:0;border-bottom-right-radius:0;border-bottom:none">
  {bowl}
  <svg width="{stool_w}" height="{stool_w * 0.46}" viewBox="0 0 210 96" style="position:absolute;left:{stool_x}px;top:{stool_y}px"><path d="M14 22c-9 2-10 17 1 24 24 16 62 30 104 36 30 4 62 4 76-6 12-9 8-27-8-31-22-5-50 2-82-3C76 37 44 16 14 22Z" fill="#6F5848" stroke="#141414" stroke-width="3" stroke-linejoin="round"/></svg>
  <div style="position:absolute;inset:0;background:rgba(18,18,18,0.45)"></div>
  <svg width="390" height="844" style="position:absolute;inset:0"><defs><filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter></defs>{outline}</svg>
  <div style="position:absolute;top:0;left:0;right:0">{status_bar('#FFFFFF')}</div>
  <div style="position:absolute;top:70px;right:16px;width:44px;height:44px;border-radius:22px;background:rgba(18,18,18,0.55);display:flex;align-items:center;justify-content:center">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.900c.6.500 1 1.200 1 2.100h5c0-.9.400-1.600 1-2.100A6 6 0 0 0 12 3Z"/></svg></div>
  <div style="position:absolute;left:0;right:0;bottom:126px;height:48px;display:flex;align-items:center;justify-content:center">
    <div class="disclaimer" style="min-height:32px;padding:4px 16px;border-radius:16px;background:rgba(18,18,18,0.55);display:flex;align-items:center;{chip_style}">{chip_text}</div></div>
  <div style="position:absolute;left:0;right:0;bottom:20px;display:flex;align-items:center;justify-content:center">
    <div style="flex:1;display:flex;justify-content:center"><div style="width:48px;height:48px;border-radius:12px;background:rgba(18,18,18,0.55);border:1.5px solid rgba(255,255,255,0.7)"></div></div>
    <div style="position:relative;width:98px;height:98px;display:flex;align-items:center;justify-content:center">{ring}
      <div style="width:86px;height:86px;border-radius:43px;background:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;letter-spacing:0.1px;color:#121212">Snap</div></div>
    <div style="flex:1;display:flex;justify-content:center"><div style="height:36px;padding:0 6px;border-radius:18px;background:rgba(18,18,18,0.55);display:flex;align-items:center;gap:4px;color:#fff;font-weight:600;font-size:12px">
      <span style="width:28px;height:28px;border-radius:14px;background:rgba(255,255,255,0.22);display:flex;align-items:center;justify-content:center">1x</span><span style="width:24px;text-align:center;opacity:0.8">2</span></div></div>
  </div>
</div>"""


FILES = {
    'streaks-dashboard': (page(dashboard(LIGHT, False, 'a'), 422, 502), 502),
    'streaks-how-it-works': (page(how_it_works(), 422, 876), 876),
    'dark-mode-off': (page(dashboard(LIGHT, False, 'b'), 422, 502), 502),
    'dark-mode-on': (page(dashboard(DARK, True, 'c'), 422, 502), 502),
    'camera-aiming': (page(camera(False), 422, 802), 802),
    'camera-ready': (page(camera(True), 422, 802), 802),
}
os.makedirs(OUT, exist_ok=True)
for name, (html, height) in FILES.items():
    open(os.path.join(OUT, name + '.html'), 'w').write(html)
    print(name, height)
