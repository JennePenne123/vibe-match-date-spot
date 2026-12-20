"""End-to-end test for the date link (creator side) with all Supabase calls stubbed.

Home > Zu zweit > category -> pick mood -> link created -> share screen ->
Home status card -> guest answered -> three shared suggestions computed and saved.

Run with:  python3 e2e/date_link_e2e.py
"""
import asyncio, json, time
from pathlib import Path
from playwright.async_api import async_playwright, expect

SCREENSHOTS = Path("/tmp/browser/date-link-e2e/screenshots")
SCREENSHOTS.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=15_000)
BASE = "http://localhost:8080"
REF = "dfjwubatslzblagthbdw"
UID = "11111111-1111-1111-1111-111111111111"
TOKEN = "stubtoken00000000000000000000001"
PREFS = {"user_id": UID, "preferred_cuisines": ["french"], "preferred_vibes": [], "preferred_venue_types": [],
         "dietary_restrictions": [], "preferred_price_range": [], "excluded_cuisines": [], "home_address": "Hamburg",
         "home_latitude": 53.5503, "home_longitude": 9.9937, "lifestyle_data": {}}
STATE = {"created": None, "guest": False, "results": None, "patches": []}

def venue(i, name, cuisine, tags):
    return {"id": f"v{i}", "name": name, "address": f"Teststraße {i}, 20095 Hamburg", "latitude": 53.55 + i * 0.001,
            "longitude": 9.99 + i * 0.001, "cuisine_type": cuisine, "price_range": "$$", "rating": 4.5, "tags": tags,
            "is_active": True, "photos": [], "image_url": None, "description": f"{cuisine} restaurant", "source": "osm"}
VENUES = [venue(1, "Trattoria Roma", "Italian", ["restaurant", "romantic"]), venue(2, "Bangkok Garden", "Thai", ["restaurant", "romantic"]),
          venue(3, "Chez Pierre", "French", ["restaurant"]), venue(4, "Seoul Kitchen", "Korean", ["restaurant", "casual"]),
          venue(5, "Thai Orchid", "Thai", ["restaurant", "casual"]), venue(6, "Pasta Bar", "Italian", ["restaurant"])]

def session():
    user = {"id": UID, "aud": "authenticated", "role": "authenticated", "email": "e2e@example.test",
            "user_metadata": {"name": "Lenny Test"}, "app_metadata": {"provider": "email"}, "created_at": "2026-01-01T00:00:00Z"}
    return {"access_token": "e2e-access-token", "refresh_token": "e2e-refresh-token", "token_type": "bearer",
            "expires_in": 3600, "expires_at": int(time.time()) + 3600, "user": user}

def link_view():
    return {"token": TOKEN, "creator_name": "Lenny", "category": "food", "area_label": None,
            "guest_name": "Mia" if STATE["guest"] else None, "guest_submitted": STATE["guest"], "results": STATE["results"],
            "expires_at": "2026-12-22T12:00:00Z", "expired": False, "is_creator": True,
            "creator_mood": (STATE["created"] or {}).get("creator_mood"),
            "guest_mood": {"cuisines": ["thai", "korean"], "vibes": ["romantic"], "venueTypes": []} if STATE["guest"] else None,
            "latitude": 53.5503, "longitude": 9.9937}

async def handler(route):
    req = route.request; url = req.url
    async def js(payload, status=200):
        await route.fulfill(status=status, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps(payload))
    if req.method == "OPTIONS":
        return await route.fulfill(status=204, headers={"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"})
    want_obj = "pgrst.object" in (req.headers.get("accept") or "")
    if "/auth/v1/user" in url: return await js(session()["user"])
    if "/auth/v1/token" in url: return await js(session())
    if "/rest/v1/rpc/get_date_link" in url: return await js(link_view())
    if "/rest/v1/date_links" in url:
        if req.method == "POST":
            STATE["created"] = json.loads(req.post_data); return await js({"token": TOKEN}, 201)
        if req.method == "PATCH":
            body = json.loads(req.post_data); STATE["patches"].append(body); STATE["results"] = body.get("results"); return await js([])
        row = {"token": TOKEN, "guest_name": None, "guest_submitted_at": None, "results": None} if STATE["created"] else None
        if want_obj: return await js(row) if row else await js({"code": "PGRST116", "message": "0 rows"}, 406)
        return await js([row] if row else [])
    if "/rest/v1/user_preferences" in url: return await js(PREFS if want_obj else [PREFS])
    if "/rest/v1/venues" in url: return await js(VENUES)
    if "/functions/v1/" in url: return await js({})
    if want_obj: return await js({"code": "PGRST116", "message": "0 rows"}, 406)
    await js([])

async def main():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": 402, "height": 1400}, locale="de-DE")
        await context.route(f"https://{REF}.supabase.co/**", handler)
        for host in ("https://nominatim.openstreetmap.org/**", "https://*.openstreetmap.ru/**", "https://overpass*/**", "https://*.kumi.systems/**", "https://overpass.private.coffee/**"):
            await context.route(host, lambda r: r.fulfill(status=200, content_type="application/json", body='{"elements":[]}'))
        page = await context.new_page()
        page.on("pageerror", lambda e: print("PAGEERROR:", e)); page.on("console", lambda m: any(k in m.text for k in ("COLLAB","NARROW","SITUATIONAL","venues","Venues","FILTER")) and print("LOG:", m.text[:260]))
        try:
            await page.goto(BASE, wait_until="domcontentloaded")
            await page.evaluate("(s) => { localStorage.clear(); localStorage.setItem(s.key, s.session); localStorage.setItem('i18nextLng','de'); localStorage.setItem('hioutz-cookie-consent','{}'); }",
                                {"key": f"sb-{REF}-auth-token", "session": json.dumps(session())})
            await page.goto(BASE + "/home", wait_until="domcontentloaded")
            duo = page.get_by_role("radio", name="Zu zweit")
            await expect(duo).to_be_visible()
            consent = page.get_by_role("button", name="Nur notwendige")
            try:
                await expect(consent.first).to_be_visible(timeout=3000); await consent.first.click()
            except AssertionError:
                pass
            await duo.click()
            await page.get_by_role("button", name="Essen & Trinken").click()
            await expect(page.get_by_role("heading", name="Date-Link erstellen")).to_be_visible()
            print("check 1 ok: Home > Zu zweit > Essen & Trinken opens the link page")
            await page.get_by_role("button", name="Italienisch", exact=True).click()
            await page.get_by_role("button", name="Thailändisch", exact=True).click()
            await page.get_by_role("button", name="Romantisch").click()
            await page.screenshot(path=str(SCREENSHOTS / "1_create.png"))
            await page.get_by_role("button", name="Link erstellen", exact=True).click()
            await expect(page.get_by_role("heading", name="Schick den Link an dein Date")).to_be_visible()
            await expect(page.get_by_test_id("date-link-url")).to_have_text(f"{BASE}/d/{TOKEN}")
            await expect(page.get_by_role("button", name="Teilen", exact=True)).to_be_visible()
            await expect(page.get_by_role("button", name="Link kopieren", exact=True)).to_have_count(0)
            await expect(page.get_by_role("link", name="WhatsApp", exact=True)).to_be_visible()
            assert STATE["created"]["creator_mood"] == {"cuisines": ["italian", "thai"], "vibes": ["romantic"], "venueTypes": []}, STATE["created"]
            assert STATE["created"]["category"] == "food" and STATE["created"]["creator_id"] == UID
            await page.screenshot(path=str(SCREENSHOTS / "2_share.png"))
            print("check 2 ok: link created with the chosen mood, share screen shown")

            await page.goto(BASE + "/home", wait_until="domcontentloaded")
            await expect(page.get_by_text("Dein Date-Link wartet auf Antwort")).to_be_visible()
            print("check 3 ok: Home shows the waiting link")

            STATE["guest"] = True
            await page.goto(f"{BASE}/d/{TOKEN}", wait_until="domcontentloaded")
            await expect(page.get_by_role("heading", name="Eure drei Vorschläge")).to_be_visible(timeout=45_000)
            await expect(page.get_by_text("Thailändisch · Romantisch")).to_be_visible()
            await expect(page.get_by_role("listitem").filter(has=page.get_by_role("link", name="Details"))).to_have_count(len(STATE["results"]))
            assert 1 <= len(STATE["results"]) <= 3, STATE["results"]
            print("check 4 ok: results computed and saved:", [(r["name"], r.get("score")) for r in STATE["results"]])
            await page.screenshot(path=str(SCREENSHOTS / "3_results.png"))
        except Exception:
            print("FAILED at", page.url)
            print("STATE", json.dumps(STATE)[:800])
            print(await page.locator("body").aria_snapshot())
            await page.screenshot(path=str(SCREENSHOTS / "failure.png"))
            raise
        await browser.close()

asyncio.run(main())
