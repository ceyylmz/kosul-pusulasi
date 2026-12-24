"""Xvfb ekranına gerçek tuş ve fare olayı yollar (XTEST). Kullanım: xkey.py key alt shift k | click X Y"""
import sys, time
from Xlib import X, XK, display
from Xlib.ext import xtest
d = display.Display()
if sys.argv[1] == 'key':
    names = {'alt': 'Alt_L', 'shift': 'Shift_L', 'ctrl': 'Control_L'}
    codes = [d.keysym_to_keycode(XK.string_to_keysym(names.get(k, k))) for k in sys.argv[2:]]
    for c in codes: xtest.fake_input(d, X.KeyPress, c); d.sync(); time.sleep(.03)
    for c in reversed(codes): xtest.fake_input(d, X.KeyRelease, c); d.sync()
else:
    x, y = int(sys.argv[2]), int(sys.argv[3])
    at = d.screen().root.query_pointer()
    for i in range(1, 26):  # izlenebilir, yumuşak hareket
        t = i / 25; t = t * t * (3 - 2 * t)
        xtest.fake_input(d, X.MotionNotify, x=round(at.root_x + (x - at.root_x) * t), y=round(at.root_y + (y - at.root_y) * t)); d.sync(); time.sleep(.016)
    time.sleep(.12)
    if sys.argv[1] == 'click':
        xtest.fake_input(d, X.ButtonPress, 1); d.sync(); xtest.fake_input(d, X.ButtonRelease, 1); d.sync()
