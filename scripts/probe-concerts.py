import urllib.request as u, urllib.robotparser as rp, time, json, re
from bs4 import BeautifulSoup
BASE="https://concertinfo.ru"
AGENT="HMPG-Afisha/1.0 (https://github.com/selfcrucified/hmpg; public event metadata)"
def read(path):
    with u.urlopen(u.Request(BASE+path,headers={"User-Agent":AGENT,"Accept":"text/html, text/plain"}),timeout=15) as r:
        print("HTTP",r.status,r.url)
        return r.read(3_000_000).decode("utf-8","replace")
robot=rp.RobotFileParser()
try:
    robots=read("/robots.txt")
    robot.parse(robots.splitlines())
    print("ROBOTS",robots[:2500])
except Exception as e:
    print("ROBOTS unavailable",repr(e))
    raise SystemExit(0)
for path in ["/genre","/genre/9","/filter","/agree"]:
    if not robot.can_fetch(AGENT,path):
        print("DENIED",path)
        continue
    try:
        time.sleep(2)
        soup=BeautifulSoup(read(path),"html.parser")
        print("PAGE",path,"title",soup.title.get_text(strip=True) if soup.title else "")
        if path=="/agree":
            print("TERMS",soup.get_text(" ",strip=True)[:3500]);continue
        print("LINKS",[(a.get("href"),a.get_text(" ",strip=True)[:80]) for a in soup.select('a[href*="/genre/"]')][:80])
        print("SELECTS",[(s.get("name"),[(o.get("value"),o.get_text(" ",strip=True)) for o in s.select("option")][:100]) for s in soup.select("select")])
        print("JSONLD",[(s.get_text()[:500]) for s in soup.select('script[type="application/ld+json"]')][:2])
        matches=[a for a in soup.select("a[href]") if re.search(r"/(?:gig|event|concert)/\d+",a.get("href",""))]
        print("EVENT_ANCHORS",[(a.get("href"),a.get_text(" ",strip=True)[:180]) for a in matches[:6]])
        if matches:
            a=matches[0]
            print("EVENT_CARD",str(a.parent.parent)[:5000])
        print("DATE_FIELDS",[(e.name,e.attrs,e.get_text(" ",strip=True)[:100]) for e in soup.select("time,[datetime],[data-date],[data-city],[data-genre]")[:8]])
    except Exception as e:
        print("PROBE ERROR",repr(e))
