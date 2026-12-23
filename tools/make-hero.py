# Draws assets/heartbeat.gif: the ECG line running, with her heart logo.
from PIL import Image, ImageDraw
from math import sin, pi

W, H = 900, 240
TEAL, PINK, APRICOT = (0, 80, 87), (255, 158, 203), (255, 180, 137)
BASE = 150

def beat(b):
    if 40 <= b < 70:  return - 8 * sin(pi * (b - 40) / 30)
    if 80 <= b < 90:  return 12 * (b - 80) / 10
    if 90 <= b < 100: return 12 - 90 * (b - 90) / 10
    if 100 <= b < 110: return -78 + 80 * (b - 100) / 10
    if 110 <= b < 120: return 2 - 2 * (b - 110) / 10
    if 140 <= b < 190: return -14 * sin(pi * (b - 140) / 50)
    return 0

def y_at(x): return BASE + beat(x % 260)

logo = Image.open('public/img/heart-logo-light.png').convert('RGBA')
logo.thumbnail((150, 150))

frames = []
STEPS, HOLD = 34, 8
for i in range(STEPS + HOLD):
    p = min(1, i / (STEPS - 1)) if i < STEPS else 1
    im = Image.new('RGB', (W, H), TEAL)
    d = ImageDraw.Draw(im)
    end = int(W * p)
    pts = [(x, y_at(x)) for x in range(0, max(2, end), 3)]
    if len(pts) > 1:
        d.line(pts, fill=PINK, width=7, joint='curve')
    if i < STEPS and len(pts) > 1:
        x, y = pts[-1]
        d.ellipse([x - 11, y - 11, x + 11, y + 11], fill=APRICOT)
    im.paste(logo, (W - logo.width - 44, (H - logo.height) // 2), logo)
    frames.append(im)

frames[0].save('assets/heartbeat.gif', save_all=True, append_images=frames[1:], duration=70, loop=0, optimize=True)
print('assets/heartbeat.gif', W, 'x', H, len(frames), 'frames')
