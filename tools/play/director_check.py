"""End-to-end check of the built game. Run with Python Playwright and Chromium.

Example: python tools/play/director_check.py
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


# Use the game's normal runner for the tutorial. Route the three optional
# detours deliberately, leaving the original bot to handle immediate danger.
ADVANCE = """target => {
  const a=window.__app, g=a.game;
  for(let i=0;i<7000 && g.state==='play' && g.clip.name!==target;i++) {
    const c=g.clip, pl=g.player, s=c.s;
    if(c.name==='table' && ((s>24 && s<33)||(s>51 && s<60)) && !pl.air && pl.lane<1) pl.input('right');
    if(c.name==='uproar' && s>288 && s<310 && pl.lane<1) pl.input('right');
    if(c.name==='climb' && s>81 && s<83 && !c.spring) g.onInput('up');
    if(c.name==='climb2' && s>231 && s<257 && pl.lane>-1) pl.input('left');
    a.bot();
    g.update(1/30);
  }
  return {name:g.clip.name, state:g.state, hits:g.hits, mask:g.mask, cheese:g.cheese,
    seed:g.seed, clock:g.playTime, save:g.book.save, best:g.book.best,
    path:[g.chaosPick,g.diningPick,...g.clips.slice(5).flatMap(c=>
      (c.hazards||[]).map(h=>[h.id||h.type,h.sHit,h.aim==='player'?null:h.lanes,!!h.off]))]};
}"""


def check(browser, url):
    page = browser.new_page(viewport={"width": 360, "height": 780},
                            is_mobile=True, has_touch=True, locale="he-IL")
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.set_default_timeout(120000)
    page.goto(url + '/index.html?shot=1&q=low&pr=.52&samples=0')
    page.wait_for_function('window.__ready')
    page.evaluate("window.__app.params.set('seed','21');window.__app.game.startRun(false);true")
    before = page.evaluate(ADVANCE, 'lap')
    assert before["name"] == 'lap' and before["mask"] == 1, before
    # Reload without the seed query parameter so only saved state can reconstruct the route.
    page.reload()
    page.wait_for_function('window.__ready')
    page.locator('.title .choice').first.tap()
    after = page.evaluate(ADVANCE, 'lap')
    assert before == after, [k for k in before if before[k] != after[k]]
    end = page.evaluate(ADVANCE, 'results')
    assert end["state"] == 'results' and end["hits"] == 0 and end["mask"] == 7, end
    assert end["save"] is None and end["best"] == end["clock"]
    page.evaluate("window.__app.game.startRun(false,{practice:{from:'uproar',name:'uproar'}});true")
    practice = page.evaluate(ADVANCE, 'results')
    assert practice['best'] == end['best'] and practice['save'] is None
    assert not errors, errors
    print('Passed: reload and resume, three cheeses, no hits, unranked practice')


if __name__ == "__main__":
    docs = Path(__file__).resolve().parents[2] / "docs"
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(docs))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as pw:
            chromium = pw.chromium.launch(executable_path=which("chromium"),
                args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            try:
                check(chromium, f'http://127.0.0.1:{server.server_port}')
            finally:
                chromium.close()
                server.shutdown()
