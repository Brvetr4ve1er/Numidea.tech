"""Bundle the private board and offline game. Run from the repository root."""
from pathlib import Path
from base64 import b64encode
import sys
src=Path('hub/case48')
editor=Path(__file__).parent
out=Path(sys.argv[1] if len(sys.argv)>1 else '.tmp/case48')
out.mkdir(parents=True,exist_ok=True)
for board,name in [(False,'Missing-48000-DA-V5'),(True,'Case-417-Moodboard-V5')]:
    css=(src/'case.css').read_text()
    js=(src/'case.js').read_text()
    if board:
        css+='\n'+(editor/'board.css').read_text()
        js=(editor/'board.js').read_text()+'\n'+js
    html=(src/'index.html').read_text().replace('<link rel="stylesheet" href="case.css">','<style>'+css+'</style>').replace('<script defer src="case.js"></script>','').replace('</body>','<script>'+js+'</script></body>')
    for asset in ('bordj.webp','duo.webp','call.webp','cast.webp','cuts.webp'):
        raw='data:image/webp;base64,'+b64encode((src/asset).read_bytes()).decode()
        html=html.replace('url('+asset+')','url('+raw+')').replace('href="'+asset+'"','href="'+raw+'"')
    (out/(name+'.html')).write_text(html)
if '--case-only' in sys.argv: sys.exit(0)
art='data:image/webp;base64,'+b64encode((editor/'worlds.webp').read_bytes()).decode()
css=(src/'case.css').read_text().replace('url(bordj.webp)','none').replace('url(duo.webp)','none').replace('url(call.webp)','none').replace('url(cast.webp)','none').replace('url(cuts.webp)','none')
css+='.world{aspect-ratio:1.51;background-size:301% 301%;background-image:url('+art+');margin:0 0 16px}h3{margin-top:18px}article{border-top:1px solid #bca68c;padding-top:12px}nav{margin-top:12px}main{max-width:1120px}'
(out/'Lanterne-02-10.html').write_text('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Numedia / Preproduction</title><style>'+css+'</style><main></main><script>'+(editor/'worlds.js').read_text()+'</script></html>')
