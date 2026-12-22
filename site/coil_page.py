# Coil landing page. exec'd from build.py, so head/nav/foot/end are in scope.
# The game itself lives in coil/play/index.html, built by coilsrc/make_play.py.
import os
os.makedirs('coil',exist_ok=True)
p='../'
MODES=[('Classic','Walls kill and the speed climbs.'),('Zen','No crashing. Rake the whole garden.'),('Portals','Eat one, come out of the other.'),
 ('Shed','Drop your tail as a wall to escape.'),('Hunted','A rival snake is after your food.'),('Mayhem','Ice, blackouts and worse, every five bites.')]
rl=''.join(f'<div class="row" style="align-items:flex-start"><span class="n">{i+1:02d}</span><span class="tx"><b style="display:block">{n}</b><span style="font-weight:500;font-size:16px;line-height:1.6;color:#4a4a47;display:block;margin-top:4px">{d}</span></span></div>' for i,(n,d) in enumerate(MODES))
SHOTS=[('neon','Neon','Synthwave on a brick wall.'),('garden','Zen Garden','Bamboo, sand and soft bells.'),('space','Deep Space','A comet that eats stars.'),
 ('koi','Koi Pond','Plucked strings and water drops.'),('train','Toy Train','Wooden cars and a whistle.'),('haunted','Haunted','A music box in the dark.')]
sh=''.join(f'<figure class="shot" style="background:var(--{"yellow" if i%2 else "orange"})"><img src="img/{f}.jpg" width="390" height="800" loading="lazy" alt="Coil in the {t} world"><figcaption><b class="d">{t}</b><span>{d}</span></figcaption></figure>' for i,(f,t,d) in enumerate(SHOTS))
h=head('Coil · fantasyapp.io','Snake, set to music. Six worlds, six modes and a new board every day. Free in your browser.',p)
h+=nav(p)
h+=f'''<section class="panel hero" style="min-height:560px;padding-bottom:56px"><div class="strip topo" style="width:200px" aria-hidden="true"></div>
<div class="eb" style="color:var(--mute)"><a class="o" href="{p}">All games</a> / Arcade / Coil</div>
<h1 class="d" style="font-size:clamp(90px,19vw,250px);margin-top:22px">Coil<span class="o">.</span></h1>
<p style="margin:26px 0 0;max-width:400px;font-size:18px;line-height:1.6;color:var(--mute);font-weight:500;position:relative;z-index:1">Snake, set to music. Every bite plays the next note.</p>
<div style="margin-top:30px;position:relative;z-index:3"><a class="btn" href="play/">▶ Play now</a></div>
<img class="hide-s" src="img/neon.jpg" width="390" height="800" alt="" style="position:absolute;right:110px;top:46px;width:auto;height:470px;border-radius:26px;border:8px solid #0b0710;transform:rotate(5deg);z-index:2;box-shadow:0 30px 50px rgba(0,0,0,.45)"></section>
<div class="sec-h"><h2 class="d">Six worlds<span class="o">.</span></h2><p>Each has its own snake and its own soundtrack.</p></div>
<section class="shots">{sh}</section>
<div class="sec-h"><h2 class="d">Six modes<span class="o">.</span></h2><p>Plus a Daily Run: one board a day, the same for everyone.</p></div>
<section style="padding:0 14px"><div class="rows">{rl}</div></section>
<div class="sec-h" style="padding-bottom:0"><h2 class="d" style="font-size:clamp(48px,6vw,72px)">Other projects</h2></div>
<section class="more"><a class="d" style="background:#0b2340;color:#fff" href="{p}broadside/">Broadside</a><a class="d" style="background:#1f4fd8;color:#fff" href="{p}drop-four/">Drop Four</a><a class="d" style="background:var(--card);border:2px solid var(--ink)" href="{p}#games">All games →</a></section>'''
h+=foot(p)+end()
open('coil/index.html','w').write(h)
