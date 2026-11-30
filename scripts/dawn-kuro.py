#!/usr/bin/env python3
# Kūro for the home dawn scene: cuts the canon sitting cut (owner originals, k-walk-10) into body, head and two ears
# so assets/dawn/dawn.js can turn an ear and tilt the head (authored poses). Run from the repo root: python3 scripts/dawn-kuro.py
from PIL import Image, ImageDraw, ImageFilter
import json
SRC='/mnt/project-files/characters/originals/cuts/kuro-walk/k-walk-10-sit-tail-wrapped.png'
im=Image.open(SRC).convert('RGBA')
W,H=im.size
def mask(poly, feather=1.2):
    m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon(poly,fill=255)
    return m.filter(ImageFilter.GaussianBlur(feather))
def take(m):
    out=Image.new('RGBA',(W,H),(0,0,0,0)); a=Image.composite(im,out,m); 
    # alpha multiply
    r,g,b,al=a.split(); al=Image.fromarray(__import__('numpy').minimum(__import__('numpy').array(al),__import__('numpy').array(m)).astype('uint8'))
    return Image.merge('RGBA',(r,g,b,al))
def erase(img,m):
    import numpy as np
    a=np.array(img); a[...,3]=(a[...,3]*(1-np.array(m)/255)).astype('uint8'); return Image.fromarray(a)
earR=[(304,106),(328,60),(350,44),(372,48),(368,120)]
earL=[(214,142),(220,56),(244,50),(288,104),(280,128),(250,140)]
head=[(190,168),(232,190),(300,222),(372,214),(392,0),(190,0)]
mR,mL=mask(earR),mask(earL)
earRimg=take(mR); earLimg=take(mL)
headm=mask(head,2)
import numpy as np
hm=np.minimum(np.array(headm),255-np.maximum(np.array(mR),np.array(mL))).astype('uint8')
headimg=take(Image.fromarray(hm))
# body: erase head above a softer line (keep neck overlap)
bodycut=mask([(190,150),(240,172),(300,196),(372,190),(392,0),(190,0)],3)
body=erase(im,bodycut)
# ears keep slightly overlapping base so rotation hides seams: also dilate ear base
out={}
for name,img in [('body',body),('head',headimg),('earR',earRimg),('earL',earLimg)]:
    bb=img.getbbox(); c=img.crop(bb); out[name]=bb
    c.save(f'/tmp/claude-0/kparts_{name}.png')
json.dump(out,open('/tmp/claude-0/kparts.json','w'))
print(out)

# pack the four layers into one strip for assets/dawn/kuro.webp; print the rects dawn.js uses
parts=['body','head','earR','earL']
imgs=[Image.open(f'/tmp/claude-0/kparts_{p}.png') for p in parts]
pad=4; Wt=sum(i.width for i in imgs)+pad*(len(imgs)+1); Ht=max(i.height for i in imgs)+pad*2
atlas=Image.new('RGBA',(Wt,Ht),(0,0,0,0)); x=pad; rects={}
for p,i in zip(parts,imgs):
    atlas.alpha_composite(i,(x,pad)); bb=out[p]; rects[p]=[x,pad,i.width,i.height,bb[0],bb[1]]; x+=i.width+pad
atlas.save('assets/dawn/kuro.webp','WEBP',quality=88,method=6)
print(json.dumps(rects))
