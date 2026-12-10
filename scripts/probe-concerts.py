import urllib.request as u, json, urllib.error, re
BASE="https://spontanno.space/mcp"
origin="https://selfcrucified.github.io"
session=None
protocol="2025-03-26"
def call(method,params=None,id=1):
    global session,protocol
    body={"jsonrpc":"2.0","method":method}
    if params is not None:body["params"]=params
    if id is not None:body["id"]=id
    headers={"Content-Type":"application/json","Accept":"application/json, text/event-stream","Origin":origin,"MCP-Protocol-Version":protocol,"User-Agent":"HMPG/1.0"}
    if session:headers["Mcp-Session-Id"]=session
    with u.urlopen(u.Request(BASE,data=json.dumps(body).encode(),headers=headers),timeout=25) as r:
        print("HTTP",method,r.status,"CORS",r.headers.get("Access-Control-Allow-Origin"),"SESSION",bool(r.headers.get("Mcp-Session-Id")))
        session=r.headers.get("Mcp-Session-Id",session)
        text=r.read(3_000_000).decode()
        if not text:return {}
        try:d=json.loads(text)
        except ValueError:
            d=next((json.loads(l[6:]) for l in text.splitlines() if l.startswith("data: ") and '"id"' in l),{})
        if "error" in d:print("RPC ERROR",d["error"])
        return d.get("result",{})
try:
    with u.urlopen(u.Request(BASE,method="OPTIONS",headers={"Origin":origin,"Access-Control-Request-Method":"POST","Access-Control-Request-Headers":"content-type,mcp-protocol-version,mcp-session-id"}),timeout=10) as r:
        print("PREFLIGHT",r.status,dict(r.headers))
except Exception as e:print("PREFLIGHT FAIL",repr(e))
try:
    init=call("initialize",{"protocolVersion":protocol,"capabilities":{},"clientInfo":{"name":"HMPG","version":"1.0"}})
    protocol=init.get("protocolVersion",protocol)
    print("INIT",json.dumps(init,ensure_ascii=False)[:2000])
    call("notifications/initialized",{},None)
    tools=call("tools/list").get("tools",[])
    print("SCHEMAS",json.dumps([t for t in tools if t["name"] in ("list_cities","search_events")],ensure_ascii=False)[:15000])
    for city in ["Выборг","Гатчина","Всеволожск","Сосновый Бор","Мурино","Кудрово","Тихвин","Кингисепп","Луга","Приозерск","Тосно","Кириши","Ленинградская область"]:
        try:
            d=call("tools/call",{"name":"list_cities","arguments":{"query":city}}).get("structuredContent",{})
            print("CITY",city,json.dumps(d,ensure_ascii=False)[:1200])
        except Exception as e:print("CITY ERROR",city,repr(e))
    for q in ["black metal","блэк-метал","пост-блэк"]:
        d=call("tools/call",{"name":"search_events","arguments":{"city":"spb","query":q,"categories":["music","festival"],"limit":20,"date_from":"2026-12-10","date_to":"2027-03-10"}}).get("structuredContent",{})
        print("BLACK",q,"total",d.get("total"),json.dumps([{"title":e.get("title"),"teaser":e.get("teaser"),"city":e.get("city")} for e in d.get("events",[]) if re.search(r"black[\s-]*(?:metal|hop)|бл[эе]к|dsbm|grima|nocturnal",str(e.get("title"))+" "+str(e.get("teaser")),re.I)],ensure_ascii=False)[:7000])
except Exception as e: print("ERROR",repr(e));raise
